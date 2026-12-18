import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import fs from "fs";
import path from "path";
import { isAuthorized } from "@/utils/adminAuth";
import { INQUIRY_FALLBACK, callSheet, enquiryRecipients, inquiryMode, parseInquiry, sendInquiryEmail, sheetConfigured } from "@/utils/inquiries.mjs";

export const runtime = "nodejs";

const DATA_DIR = process.env.YENOH_INQUIRY_DATA_DIR || path.join(process.cwd(), "data");
const INQUIRIES_FILE = path.join(DATA_DIR, "inquiries.json");

function ensureDirectoryExists() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readInquiries() {
  ensureDirectoryExists();
  if (!fs.existsSync(INQUIRIES_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(INQUIRIES_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading inquiries:", err);
    return [];
  }
}

function writeInquiries(data) {
  ensureDirectoryExists();
  fs.writeFileSync(INQUIRIES_FILE, JSON.stringify(data, null, 2), "utf-8");
}

// GET /api/inquiries - Retrieve all inquiries (Admin Only)
export async function GET() {
  try {
    const cookieStore = await cookies();
    if (!isAuthorized(cookieStore)) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    if (sheetConfigured()) {
      const result = await callSheet("list");
      if (!result.ok) {
        console.error("Enquiry sheet unavailable:", result.reason);
        return NextResponse.json({ success: false, error: "Couldn't load enquiries from the Google Sheet." }, { status: 502 });
      }
      return NextResponse.json({ success: true, inquiries: result.data.inquiries || [] });
    }
    const inquiries = readInquiries();
    return NextResponse.json({ success: true, inquiries });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to retrieve inquiries" },
      { status: 500 }
    );
  }
}

// POST /api/inquiries - Submit a new client inquiry (Public)
export async function POST(request) {
  let body;
  try {
    const payload = await request.text();
    if (payload.length > 16000) {
      return NextResponse.json({ success: false, error: "Your enquiry is too long." }, { status: 413 });
    }
    body = JSON.parse(payload);
  } catch {
    return NextResponse.json({ success: false, error: "Please fill in the enquiry form." }, { status: 400 });
  }
  if (typeof body?.website === "string" && body.website.trim()) {
    return NextResponse.json({ success: true }, { status: 201 });
  }
  const { error, value: inquiry } = parseInquiry(body);
  if (error) return NextResponse.json({ success: false, error }, { status: 400 });
  const resendReady = Boolean(process.env.RESEND_API_KEY?.trim());
  if (sheetConfigured()) {
    // The Google Sheet stores the enquiry (the admin page reads it) and, unless Resend is set up, emails it.
    const [sheet, email] = await Promise.all([
      callSheet("add", { inquiry, recipients: enquiryRecipients(), sendEmail: !resendReady }),
      resendReady ? sendInquiryEmail(inquiry) : Promise.resolve({ ok: false, reason: "not_configured" }),
    ]);
    if (!sheet.ok) console.error("Enquiry sheet unavailable:", sheet.reason);
    if (resendReady && !email.ok) console.error("Enquiry email unavailable:", email.reason);
    if (!sheet.ok && !email.ok) {
      return NextResponse.json({ success: false, error: INQUIRY_FALLBACK }, { status: 503 });
    }
  } else if (inquiryMode(process.env) === "email") {
    const delivery = await sendInquiryEmail(inquiry);
    if (!delivery.ok) {
      console.error("Enquiry delivery unavailable:", delivery.reason);
      return NextResponse.json({ success: false, error: INQUIRY_FALLBACK }, { status: 503 });
    }
  } else {
    try {
      writeInquiries([inquiry, ...readInquiries()]);
    } catch {
      console.error("Enquiry storage unavailable.");
      return NextResponse.json({ success: false, error: INQUIRY_FALLBACK }, { status: 503 });
    }
  }
  return NextResponse.json({ success: true, id: inquiry.id }, { status: 201 });
}

// PATCH /api/inquiries - Update inquiry status (Admin Only)
export async function PATCH(request) {
  try {
    const cookieStore = await cookies();
    if (!isAuthorized(cookieStore)) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();
    const { id, status } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Inquiry ID is required." },
        { status: 400 }
      );
    }

    if (sheetConfigured()) {
      const result = await callSheet("update", { id, status });
      if (!result.ok) {
        return NextResponse.json({ success: false, error: "Couldn't update the Google Sheet." }, { status: 502 });
      }
      return NextResponse.json({ success: true, inquiry: result.data.inquiry });
    }

    const inquiries = readInquiries();
    const idx = inquiries.findIndex(item => item.id === id);

    if (idx === -1) {
      return NextResponse.json(
        { success: false, error: "Inquiry not found." },
        { status: 404 }
      );
    }

    if (status) inquiries[idx].status = status;
    inquiries[idx].updatedAt = new Date().toISOString();

    writeInquiries(inquiries);

    return NextResponse.json({ success: true, inquiry: inquiries[idx] });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to update inquiry." },
      { status: 500 }
    );
  }
}

// DELETE /api/inquiries - Delete an inquiry by id (Admin Only)
export async function DELETE(request) {
  try {
    const cookieStore = await cookies();
    if (!isAuthorized(cookieStore)) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Inquiry ID is required." },
        { status: 400 }
      );
    }

    if (sheetConfigured()) {
      const result = await callSheet("delete", { id });
      if (!result.ok) {
        return NextResponse.json({ success: false, error: "Couldn't update the Google Sheet." }, { status: 502 });
      }
      return NextResponse.json({ success: true, message: "Inquiry removed." });
    }

    const inquiries = readInquiries();
    const filtered = inquiries.filter(item => item.id !== id);
    writeInquiries(filtered);

    return NextResponse.json({ success: true, message: "Inquiry removed." });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to delete inquiry." },
      { status: 500 }
    );
  }
}
