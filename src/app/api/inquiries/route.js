import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import fs from "fs";
import path from "path";
import { isAuthorized } from "@/utils/adminAuth";
import { INQUIRY_FALLBACK, callDesk, deskConfigured, parseInquiry } from "@/utils/inquiries.mjs";

export const runtime = "nodejs";

// Enquiries live in Yenoh Desk (desk.yenoh.in), which also emails grow@yenoh.in.
// A local JSON file is used only in development when Desk isn't configured.
const STATUSES = ["new", "contacted", "in_discussion", "closed"];
const ID_PATTERN = /^inq_[a-zA-Z0-9_-]+$/;
const localFile = () => !deskConfigured() && process.env.NODE_ENV !== "production";
const DEV_FILE = path.join(process.cwd(), "data", "inquiries.json");

function readLocal() {
  try {
    return JSON.parse(fs.readFileSync(DEV_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocal(data) {
  fs.mkdirSync(path.dirname(DEV_FILE), { recursive: true });
  fs.writeFileSync(DEV_FILE, JSON.stringify(data, null, 2), "utf-8");
}

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const notConfigured = () => json({ success: false, error: "Yenoh Desk isn't connected (DESK_API_URL / ENQUIRY_API_SECRET)." }, 503);
const deskFailed = () => json({ success: false, error: "Couldn't reach Yenoh Desk." }, 502);

// "Source page" column: the yenoh.in path the form was sent from (e.g. /contact?utm_source=instagram).
function sourcePage(referer) {
  try {
    const url = new URL(referer);
    return (url.pathname + url.search).slice(0, 200);
  } catch {
    return "";
  }
}

async function admin() {
  return isAuthorized(await cookies());
}

// GET /api/inquiries - list enquiries from Desk (admin only)
export async function GET() {
  if (!(await admin())) return json({ success: false, error: "Unauthorized." }, 401);
  if (localFile()) return json({ success: true, inquiries: readLocal() });
  if (!deskConfigured()) return notConfigured();
  const result = await callDesk("list");
  if (!result.ok) {
    console.error("Enquiry list from Desk failed", result.reason);
    return deskFailed();
  }
  return json({ success: true, inquiries: result.data.inquiries || [] });
}

// POST /api/inquiries - public contact form submission
export async function POST(request) {
  let body;
  try {
    const payload = await request.text();
    if (payload.length > 16000) return json({ success: false, error: "Your enquiry is too long." }, 413);
    body = JSON.parse(payload);
  } catch {
    return json({ success: false, error: "Please fill in the enquiry form." }, 400);
  }
  // Honeypot field: bots fill it, people don't.
  if (typeof body?.website === "string" && body.website.trim()) return json({ success: true, id: "inq_ok" }, 201);

  const { error, value: inquiry } = parseInquiry(body);
  if (error) return json({ success: false, error }, 400);
  inquiry.sourcePage = sourcePage(request.headers.get("referer"));

  if (localFile()) {
    writeLocal([inquiry, ...readLocal()]);
    return json({ success: true, id: inquiry.id }, 201);
  }

  const result = await callDesk("add", { inquiry });
  if (!result.ok) {
    console.error("Enquiry not saved in Desk", result.reason);
    return json({ success: false, error: INQUIRY_FALLBACK }, 503);
  }
  return json({ success: true, id: inquiry.id }, 201);
}

// PATCH /api/inquiries - change an enquiry's status in Desk (admin only)
export async function PATCH(request) {
  if (!(await admin())) return json({ success: false, error: "Unauthorized." }, 401);
  const { id, status } = await request.json().catch(() => ({}));
  if (typeof id !== "string" || !ID_PATTERN.test(id)) return json({ success: false, error: "Inquiry ID is required." }, 400);
  if (!STATUSES.includes(status)) return json({ success: false, error: "Invalid status." }, 400);

  if (localFile()) {
    const all = readLocal();
    const item = all.find((i) => i.id === id);
    if (!item) return json({ success: false, error: "Inquiry not found." }, 404);
    Object.assign(item, { status, updatedAt: new Date().toISOString() });
    writeLocal(all);
    return json({ success: true, inquiry: item });
  }
  if (!deskConfigured()) return notConfigured();
  const result = await callDesk("update", { id, status });
  if (result.reason === "desk_not_found") return json({ success: false, error: "Inquiry not found." }, 404);
  if (!result.ok) return deskFailed();
  return json({ success: true, inquiry: result.data.inquiry });
}

// DELETE /api/inquiries?id=... - remove an enquiry from Desk (admin only)
export async function DELETE(request) {
  if (!(await admin())) return json({ success: false, error: "Unauthorized." }, 401);
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !ID_PATTERN.test(id)) return json({ success: false, error: "Inquiry ID is required." }, 400);

  if (localFile()) {
    writeLocal(readLocal().filter((i) => i.id !== id));
    return json({ success: true, message: "Inquiry removed." });
  }
  if (!deskConfigured()) return notConfigured();
  const result = await callDesk("delete", { id });
  if (result.reason === "desk_not_found") return json({ success: false, error: "Inquiry not found." }, 404);
  if (!result.ok) return deskFailed();
  return json({ success: true, message: "Inquiry removed." });
}
