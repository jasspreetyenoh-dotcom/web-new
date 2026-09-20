import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import fs from "fs";
import path from "path";
import { isAuthorized } from "@/utils/adminAuth";

const DATA_DIR = path.join(process.cwd(), "data");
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
  try {
    const body = await request.json();
    const { name, email, company, phone, projectTypes, budget, message } = body;

    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, error: "Your name is required." },
        { status: 400 }
      );
    }

    if (!email || !email.trim()) {
      return NextResponse.json(
        { success: false, error: "A valid email address is required." },
        { status: 400 }
      );
    }

    const newInquiry = {
      id: `inq_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      company: (company || "").trim(),
      phone: (phone || "").trim(),
      projectTypes: Array.isArray(projectTypes) ? projectTypes : [],
      budget: (budget || "").trim(),
      message: (message || "").trim(),
      status: "new", // "new" | "contacted" | "in_discussion" | "closed"
      createdAt: new Date().toISOString()
    };

    const existing = readInquiries();
    const updated = [newInquiry, ...existing];
    writeInquiries(updated);

    return NextResponse.json(
      { 
        success: true, 
        id: newInquiry.id, 
        message: "Your inquiry has been successfully received. We'll be in touch within 24 hours!" 
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error saving inquiry:", error);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred while saving your inquiry." },
      { status: 500 }
    );
  }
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
