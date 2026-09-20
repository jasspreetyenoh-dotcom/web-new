import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import fs from "fs";
import path from "path";
import { isAuthorized } from "@/utils/adminAuth";

const DATA_DIR = path.join(process.cwd(), "data");
const SERVICES_FILE = path.join(DATA_DIR, "services.json");

const DEFAULT_SERVICES = [
  { id: "web-dev", name: "Website Design & Development", category: "Digital Engineering", active: true },
  { id: "brand-id", name: "Brand Identity & Strategy", category: "Branding", active: true },
  { id: "graphic-design", name: "Graphics Designing & Visual Arts", category: "Branding", active: true },
  { id: "social-media", name: "Social Media Management", category: "Marketing", active: true },
  { id: "google-ads", name: "Google Ads & SEO Ranking", category: "Performance", active: true },
  { id: "meta-ads", name: "Meta Ads & Performance Marketing", category: "Performance", active: true },
  { id: "video-prod", name: "Video Production & Reels", category: "Content", active: true },
  { id: "web-apps", name: "Web Application & Software Systems", category: "Engineering", active: true }
];

function ensureDirectoryExists() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readServices() {
  ensureDirectoryExists();
  if (!fs.existsSync(SERVICES_FILE)) {
    fs.writeFileSync(SERVICES_FILE, JSON.stringify(DEFAULT_SERVICES, null, 2), "utf-8");
    return DEFAULT_SERVICES;
  }
  try {
    const raw = fs.readFileSync(SERVICES_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    return DEFAULT_SERVICES;
  }
}

function writeServices(data) {
  ensureDirectoryExists();
  fs.writeFileSync(SERVICES_FILE, JSON.stringify(data, null, 2), "utf-8");
}

// GET /api/services - Retrieve all services (Public)
export async function GET() {
  const services = readServices();
  return NextResponse.json({ success: true, services });
}

// POST /api/services - Add or update a service (Admin Only)
export async function POST(request) {
  try {
    const cookieStore = await cookies();
    if (!isAuthorized(cookieStore)) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();
    const { id, name, category, active } = body;

    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, error: "Service name is required." },
        { status: 400 }
      );
    }

    const services = readServices();
    const serviceId = id || name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");

    const existingIdx = services.findIndex(s => s.id === serviceId);
    if (existingIdx !== -1) {
      services[existingIdx] = {
        ...services[existingIdx],
        name: name.trim(),
        category: (category || "General").trim(),
        active: active !== undefined ? Boolean(active) : true
      };
      writeServices(services);
      return NextResponse.json({ success: true, service: services[existingIdx] });
    }

    const newService = {
      id: serviceId,
      name: name.trim(),
      category: (category || "General").trim(),
      active: true
    };

    services.push(newService);
    writeServices(services);

    return NextResponse.json({ success: true, service: newService }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to save service." },
      { status: 500 }
    );
  }
}

// DELETE /api/services - Delete a service by id (Admin Only)
export async function DELETE(request) {
  try {
    const cookieStore = await cookies();
    if (!isAuthorized(cookieStore)) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "Service ID required." }, { status: 400 });
    }

    const services = readServices();
    const filtered = services.filter(s => s.id !== id);
    writeServices(filtered);

    return NextResponse.json({ success: true, message: "Service removed." });
  } catch (error) {
    return NextResponse.json({ success: false, error: "Failed to delete service." }, { status: 500 });
  }
}
