import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import fs from "fs";
import path from "path";
import { ALL_PROJECTS } from "@/data/projects";
import { isAuthorized } from "@/utils/adminAuth";

const DATA_DIR = path.join(process.cwd(), "data");
const PROJECTS_FILE = path.join(DATA_DIR, "projects.json");

function ensureDirectoryExists() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readProjects() {
  ensureDirectoryExists();
  if (!fs.existsSync(PROJECTS_FILE)) {
    // Seed with existing ALL_PROJECTS if file doesn't exist yet
    fs.writeFileSync(PROJECTS_FILE, JSON.stringify(ALL_PROJECTS, null, 2), "utf-8");
    return ALL_PROJECTS;
  }
  try {
    const raw = fs.readFileSync(PROJECTS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading projects:", err);
    return ALL_PROJECTS;
  }
}

function writeProjects(data) {
  ensureDirectoryExists();
  fs.writeFileSync(PROJECTS_FILE, JSON.stringify(data, null, 2), "utf-8");
}

// GET /api/projects - Retrieve all client projects (Public for portfolio)
export async function GET() {
  try {
    const projects = readProjects();
    return NextResponse.json({ success: true, projects });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to retrieve projects." },
      { status: 500 }
    );
  }
}

// POST /api/projects - Add a new project or update an existing one (Admin Only)
export async function POST(request) {
  try {
    const cookieStore = await cookies();
    if (!isAuthorized(cookieStore)) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();
    const { 
      id, 
      name, 
      category, 
      industry, 
      summary, 
      services, 
      color, 
      logo, 
      isHomegrown, 
      results 
    } = body;

    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, error: "Project name is required." },
        { status: 400 }
      );
    }

    const projects = readProjects();
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

    if (id) {
      // Update existing project
      const idx = projects.findIndex(p => p.id === id);
      if (idx !== -1) {
        projects[idx] = {
          ...projects[idx],
          name: name.trim(),
          category: (category || "").trim(),
          industry: (industry || "").trim(),
          summary: (summary || "").trim(),
          services: Array.isArray(services) ? services : (typeof services === "string" ? services.split(",").map(s => s.trim()).filter(Boolean) : []),
          color: (color || "#F6C000").trim(),
          logo: (logo || projects[idx].logo || "").trim(),
          isHomegrown: Boolean(isHomegrown),
          results: Array.isArray(results) ? results : (projects[idx].results || []),
          updatedAt: new Date().toISOString()
        };
        writeProjects(projects);
        return NextResponse.json({ success: true, project: projects[idx], message: "Project updated successfully." });
      }
    }

    // Create new project
    const newId = id || slug || `project-${Date.now()}`;
    const newProject = {
      id: newId,
      name: name.trim(),
      slug: slug,
      category: (category || "Brand Identity").trim(),
      industry: (industry || "General").trim(),
      summary: (summary || "").trim(),
      services: Array.isArray(services) ? services : (typeof services === "string" ? services.split(",").map(s => s.trim()).filter(Boolean) : []),
      color: (color || "#F6C000").trim(),
      logo: (logo || "").trim(),
      isHomegrown: Boolean(isHomegrown),
      results: Array.isArray(results) ? results : [],
      gallery: [],
      createdAt: new Date().toISOString()
    };

    const updated = [newProject, ...projects];
    writeProjects(updated);

    return NextResponse.json({ 
      success: true, 
      project: newProject, 
      message: "Project created successfully." 
    }, { status: 201 });
  } catch (error) {
    console.error("Error saving project:", error);
    return NextResponse.json(
      { success: false, error: "Failed to save project." },
      { status: 500 }
    );
  }
}

// DELETE /api/projects - Remove a project by id (Admin Only)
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
        { success: false, error: "Project ID is required." },
        { status: 400 }
      );
    }

    const projects = readProjects();
    const filtered = projects.filter(p => p.id !== id);

    if (filtered.length === projects.length) {
      return NextResponse.json(
        { success: false, error: "Project not found." },
        { status: 404 }
      );
    }

    writeProjects(filtered);
    return NextResponse.json({ success: true, message: "Project deleted successfully." });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to delete project." },
      { status: 500 }
    );
  }
}
