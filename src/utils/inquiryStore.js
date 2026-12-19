import { del, get, list, put } from "@vercel/blob";
import { validId } from "./enquiryBackends.mjs";

const prefix = "yenoh/inquiries/";
export function hasBlobStorage(env = process.env) {
  return Boolean(env.BLOB_STORE_ID || env.BLOB_READ_WRITE_TOKEN);
}

export function createBlobStore(api = { del, get, list, put }) {
  function key(id) {
    if (!validId(id)) throw new Error("Invalid inquiry ID");
    return prefix + id + ".json";
  }
  async function readEntry(pathname) {
    const result = await api.get(pathname, { access: "private", useCache: false });
    if (!result) return null;
    if (!result.stream || !result.blob?.etag) throw new Error("Invalid private blob receipt");
    const inquiry = await new Response(result.stream).json();
    if (pathname !== key(inquiry?.id)) throw new Error("Mismatched private blob record");
    return { inquiry, etag: result.blob.etag };
  }
  async function writeEntry(pathname, inquiry, match) {
    const result = await api.put(pathname, JSON.stringify(inquiry), {
      access: "private", contentType: "application/json", addRandomSuffix: false,
      ...(match ? { allowOverwrite: true, ifMatch: match } : {})
    });
    if (result?.pathname !== pathname) throw new Error("Unconfirmed private blob write");
  }
  return {
    async list() {
      const records = [];
      let cursor;
      do {
        const page = await api.list({ prefix, cursor, limit: 20 });
        const entries = await Promise.all(page.blobs.filter(blob => /^yenoh\/inquiries\/inq_[a-zA-Z0-9_-]{1,100}\.json$/.test(blob.pathname))
          .map(blob => readEntry(blob.pathname)));
        for (const entry of entries) if (entry) records.push(entry.inquiry);
        cursor = page.cursor;
      } while (cursor);
      return records;
    },
    async insert(inquiry) { await writeEntry(key(inquiry.id), inquiry); },
    async update(id, status) {
      const pathname = key(id);
      const entry = await readEntry(pathname);
      if (!entry) return null;
      const updated = { ...entry.inquiry, status, updatedAt: new Date().toISOString() };
      await writeEntry(pathname, updated, entry.etag);
      return updated;
    },
    async remove(id) {
      const pathname = key(id);
      const entry = await readEntry(pathname);
      if (!entry) return false;
      await api.del(pathname, { ifMatch: entry.etag });
      return true;
    }
  };
}
