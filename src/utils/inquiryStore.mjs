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
export function inquiryStore(env = process.env) {
  if (sheetConfigured(env)) return sheetStore((action, payload) => callSheet(action, payload, {env}));
  if (!env.VERCEL && ["development", "test"].includes(env.NODE_ENV) &&
      !env.ENQUIRY_SHEET_WEBHOOK_URL && !env.ENQUIRY_SHEET_SECRET) {
    return localStore(env.YENOH_INQUIRY_DATA_DIR || path.join(process.cwd(), "data"));
  }
  throw new Error("sheet_not_configured");
}
