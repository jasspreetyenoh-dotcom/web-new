import { del, get, list, put } from "@vercel/blob";

const prefix = "yenoh/inquiries/";
export function hasBlobStorage() {
  return Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
}

function key(id) {
  if (!/^inq_[a-zA-Z0-9_-]+$/.test(id)) throw new Error("Invalid inquiry ID");
  return prefix + id + ".json";
}

async function readEntry(pathname) {
  const result = await get(pathname, { access: "private", useCache: false });
  if (!result) return null;
  return { inquiry: await new Response(result.stream).json(), etag: result.blob.etag };
}

export async function listInquiries() {
  const records = [];
  let cursor;
  do {
    const page = await list({ prefix, cursor, limit: 20 });
    const entries = await Promise.all(page.blobs.map(blob => readEntry(blob.pathname)));
    for (const entry of entries) if (entry) records.push(entry.inquiry);
    cursor = page.cursor;
  } while (cursor);
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addInquiry(inquiry) {
  await put(key(inquiry.id), JSON.stringify(inquiry), {
    access: "private", contentType: "application/json", addRandomSuffix: false,
  });
}

export async function changeInquiry(id, status) {
  const updatedAt = new Date().toISOString();
  const pathname = key(id);
  const entry = await readEntry(pathname);
  if (!entry) return null;
  if (!status) {
    await del(pathname, { ifMatch: entry.etag });
    return entry.inquiry;
  }
  const updated = { ...entry.inquiry, status, updatedAt };
  await put(pathname, JSON.stringify(updated), {
    access: "private", contentType: "application/json", ifMatch: entry.etag, addRandomSuffix: false,
  });
  return updated;
}
