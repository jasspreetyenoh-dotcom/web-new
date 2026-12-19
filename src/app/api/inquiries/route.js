import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import fs from "fs";
import path from "path";
import { isAuthorized } from "@/utils/adminAuth";
import { INQUIRY_FALLBACK, parseInquiry, sendInquiryEmail } from "@/utils/inquiries.mjs";
import * as blob from "@/utils/inquiryStore";

export const runtime = "nodejs";

// Enquiries are kept in private Vercel Blob storage (one file per enquiry) and emailed to
// grow@yenoh.in through Resend. A local JSON file is used only in development without Blob.
const STATUSES = ["new", "contacted", "in_discussion", "closed"];
const ID_PATTERN = /^inq_[a-zA-Z0-9_-]+$/;
const DEV_FILE = path.join(process.cwd(), "data", "inquiries.json");

const readLocal = () => {
  try {
    return JSON.parse(fs.readFileSync(DEV_FILE, "utf-8"));
  } catch {
    return [];
  }
};
const writeLocal = (data) => {
  fs.mkdirSync(path.dirname(DEV_FILE), { recursive: true });
  fs.writeFileSync(DEV_FILE, JSON.stringify(data, null, 2), "utf-8");
};
const local = {
  listInquiries: async () => readLocal(),
  addInquiry: async (inquiry) => writeLocal([inquiry, ...readLocal()]),
  changeInquiry: async (id, status) => {
    const all = readLocal();
    const item = all.find((i) => i.id === id);
    if (!item) return null;
    if (status) Object.assign(item, { status, updatedAt: new Date().toISOString() });
    writeLocal(status ? all : all.filter((i) => i.id !== id));
    return item;
  },
};

function store() {
  if (blob.hasBlobStorage()) return blob;
  return process.env.NODE_ENV === "production" ? null : local;
}

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const notConfigured = () => json({ success: false, error: "Enquiry storage isn't connected (add a Vercel Blob store to the project)." }, 503);
const failed = () => json({ success: false, error: "Couldn't reach enquiry storage." }, 502);
const admin = async () => isAuthorized(await cookies());

// The yenoh.in path the form was sent from (e.g. /contact?utm_source=instagram).
function sourcePage(referer) {
  try {
    const url = new URL(referer);
    return (url.pathname + url.search).slice(0, 200);
  } catch {
    return "";
  }
}

// GET /api/inquiries - list enquiries (admin only)
export async function GET() {
  if (!(await admin())) return json({ success: false, error: "Unauthorized." }, 401);
  const s = store();
  if (!s) return notConfigured();
  try {
    return json({ success: true, inquiries: await s.listInquiries() });
  } catch (error) {
    console.error("Enquiry list failed", error.name);
    return failed();
  }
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

  const s = store();
  const [saved, email] = await Promise.all([
    s ? s.addInquiry(inquiry).then(() => true, (e) => (console.error("Enquiry not saved", e.name), false)) : false,
    sendInquiryEmail(inquiry),
  ]);
  if (!email.ok && email.reason !== "not_configured") console.error("Enquiry email failed", email.reason);
  // Success only once the enquiry is stored or has reached the inbox.
  if (!saved && !email.ok) return json({ success: false, error: INQUIRY_FALLBACK }, 503);
  return json({ success: true, id: inquiry.id }, 201);
}

// PATCH /api/inquiries - change an enquiry's status (admin only)
export async function PATCH(request) {
  if (!(await admin())) return json({ success: false, error: "Unauthorized." }, 401);
  const { id, status } = await request.json().catch(() => ({}));
  if (typeof id !== "string" || !ID_PATTERN.test(id)) return json({ success: false, error: "Inquiry ID is required." }, 400);
  if (!STATUSES.includes(status)) return json({ success: false, error: "Invalid status." }, 400);
  const s = store();
  if (!s) return notConfigured();
  try {
    const inquiry = await s.changeInquiry(id, status);
    return inquiry ? json({ success: true, inquiry }) : json({ success: false, error: "Inquiry not found." }, 404);
  } catch (error) {
    console.error("Enquiry update failed", error.name);
    return failed();
  }
}

// DELETE /api/inquiries?id=... - remove an enquiry (admin only)
export async function DELETE(request) {
  if (!(await admin())) return json({ success: false, error: "Unauthorized." }, 401);
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !ID_PATTERN.test(id)) return json({ success: false, error: "Inquiry ID is required." }, 400);
  const s = store();
  if (!s) return notConfigured();
  try {
    const inquiry = await s.changeInquiry(id, null);
    return inquiry ? json({ success: true, message: "Inquiry removed." }) : json({ success: false, error: "Inquiry not found." }, 404);
  } catch (error) {
    console.error("Enquiry delete failed", error.name);
    return failed();
  }
}
