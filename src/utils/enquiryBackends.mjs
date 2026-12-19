// Only imported by server routes; never send database configuration to the client.
import { callSheet, sheetConfigured } from "./inquiries.mjs";
import { readFileSync, writeFileSync, renameSync, mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";

const STATUSES = new Set(["new", "contacted", "in_discussion", "closed"]);
export const validStatus = status => STATUSES.has(status);

// Local single-process development only, never a fallback for deployed functions.
export function localStore(directory) {
  const file = path.join(directory, "inquiries.json");
  function read() {
    try {
      const rows = JSON.parse(readFileSync(file, "utf8"));
      if (!Array.isArray(rows)) throw new Error("invalid_store");
      return rows;
    } catch (e) { if (e.code === "ENOENT") return []; throw e; }
  }
  function write(rows) {
    mkdirSync(directory, { recursive: true });
    const temp = file + "." + randomUUID() + ".tmp";
    writeFileSync(temp, JSON.stringify(rows), { mode: 0o600 });
    renameSync(temp, file);
  }
  return {
    insert(row) { write([row, ...read()]); },
    list: read,
    update(id, status) {
      const rows = read(); const row = rows.find(r => r.id === id);
      if (!row) return null;
      Object.assign(row, { status, updatedAt: new Date().toISOString() }); write(rows); return row;
    },
    remove(id) {
      const rows = read(), next = rows.filter(r => r.id !== id);
      if (next.length === rows.length) return false;
      write(next); return true;
    }
  };
}

export function sheetStore(call = callSheet) {
  const run = async (action, payload) => {
    const result = await call(action, payload);
    if (result.ok && result.data?.ok === true) return result.data;
    if (result.reason === "sheet_not_found") return null;
    throw new Error("sheet_unavailable");
  };
  return {
    async insert(inquiry) {
      // Apps Script add replies ok:true only after appendRow; never couple saving to email.
      if (!await run("add", { inquiry, sendEmail: false })) throw new Error("save_unconfirmed");
    },
    async list() {
      const data = await run("list", {});
      if (!Array.isArray(data?.inquiries)) throw new Error("invalid_list");
      return data.inquiries;
    },
    async update(id, status) {
      const data = await run("update", { id, status });
      if (!data) return null;
      if (data.inquiry?.id !== id || data.inquiry?.status !== status) throw new Error("update_unconfirmed");
      return data.inquiry;
    },
    async remove(id) { return Boolean(await run("delete", { id })); }
  };
}

export const validId = id => typeof id === "string" && /^inq_[a-zA-Z0-9_-]{1,100}$/.test(id);

export function combineStores({ sheet, blob, local }) {
  const sources = [blob, sheet, local].filter(Boolean);
  if (!sources.length) throw new Error("enquiry_storage_not_configured");
  return {
    async insert(inquiry) {
      if (sheet) {
        try { await sheet.insert(inquiry); return; }
        catch { if (!blob) throw new Error("sheet_save_unavailable"); }
      }
      await (blob || local).insert(inquiry);
    },
    async list() {
      const results = await Promise.allSettled(sources.map(async store => store.list()));
      if (results.every(item => item.status === "rejected")) throw new Error("all_stores_unavailable");
      const records = new Map();
      for (const r of results) {
        if (r.status === "fulfilled")
          for (const item of r.value) if (!records.has(item.id)) records.set(item.id, item);
      }
      return { inquiries: [...records.values()].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
        partial: results.some(item => item.status === "rejected") };
    },
    async update(id, status) {
      // Match the list's preference for the Blob copy if a lost receipt yielded two copies.
      for (const store of sources) {
        const updated = await store.update(id, status);
        if (updated) return updated;
      }
      return null;
    },
    async remove(id) {
      // A lost receipt can result in the same ID on both stores. Deleting it must not reveal a hidden copy.
      const results = await Promise.allSettled(sources.map(async store => store.remove(id)));
      if (results.some(result => result.status === "rejected")) throw new Error("deletion_unconfirmed");
      return results.some(result => result.value === true);
    }
  };
}

export function enquiryStore({ env = process.env, privateBlob } = {}) {
  const sheet = sheetConfigured(env) ? sheetStore((action, payload) => callSheet(action, payload, { env })) : undefined;
  if (sheet || privateBlob) return combineStores({ sheet, blob: privateBlob });
  if (!env.VERCEL && ["development", "test"].includes(env.NODE_ENV) &&
      !env.ENQUIRY_SHEET_WEBHOOK_URL && !env.ENQUIRY_SHEET_SECRET)
    return combineStores({ local: localStore(env.YENOH_INQUIRY_DATA_DIR || path.join(process.cwd(), "data")) });
  return combineStores({});
}
