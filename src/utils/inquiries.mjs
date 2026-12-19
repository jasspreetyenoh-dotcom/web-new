import { randomUUID } from "node:crypto";

export const INQUIRY_FALLBACK = "The form couldn’t send your message. Please email grow@yenoh.in directly.";

const MAX_LENGTHS = { name: 120, email: 254, company: 160, phone: 40, budget: 80, message: 5000 };
const EMAIL_PATTERN = /^[^\s@<>(),;:]+@[^\s@<>(),;:]+\.[^\s@<>(),;:]+$/u;

export function parseInquiry(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { error: "Please fill in the enquiry form." };
  }
  const fields = {};
  for (const [key, limit] of Object.entries(MAX_LENGTHS)) {
    const value = data[key] ?? "";
    if (typeof value !== "string" || value.length > limit) {
      return { error: "One of your answers is too long or invalid." };
    }
    fields[key] = value.trim();
  }
  if (!fields.name) return { error: "Your name is required." };
  if (!EMAIL_PATTERN.test(fields.email)) return { error: "A valid email address is required." };
  if (!fields.message) return { error: "Tell us a little about your project." };

  const types = data.projectTypes ?? [];
  if (!Array.isArray(types) || types.length > 7 || types.some((value) => typeof value !== "string" || value.length > 60)) {
    return { error: "Choose valid project types." };
  }
  const projectTypes = [...new Set(types.map((value) => value.trim()).filter(Boolean))];

  return {
    value: {
      id: 'inq_' + randomUUID(),
      ...fields,
      email: fields.email.toLowerCase(),
      projectTypes,
      status: "new",
      createdAt: new Date().toISOString(),
    },
  };
}

// Enquiries are stored in Yenoh Desk (desk.yenoh.in), which also emails grow@yenoh.in.
// DESK_API_URL is Desk's address; ENQUIRY_API_SECRET is the same secret set on Desk.
export function deskConfigured(env = process.env) {
  const url = env.DESK_API_URL?.trim() || "";
  return /^(https:\/\/|http:\/\/localhost[:/])/.test(url) && (env.ENQUIRY_API_SECRET?.trim() || "").length >= 24;
}

// action: "add" | "list" | "update" | "delete"
export async function callDesk(action, payload = {}, { env = process.env, send = fetch } = {}) {
  if (!deskConfigured(env)) return { ok: false, reason: "not_configured" };
  const url = new URL("/api/enquiries", env.DESK_API_URL.trim());
  const method = { add: "POST", list: "GET", update: "PATCH", delete: "DELETE" }[action];
  if (action === "delete") url.searchParams.set("id", payload.id);
  try {
    const response = await send(url.toString(), {
      method,
      headers: { Authorization: "Bearer " + env.ENQUIRY_API_SECRET.trim(), "Content-Type": "application/json" },
      body: method === "POST" || method === "PATCH" ? JSON.stringify(payload) : undefined,
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    const data = await response.json().catch(() => null);
    return data?.ok ? { ok: true, data } : { ok: false, reason: "desk_" + (data?.error || response.status) };
  } catch {
    return { ok: false, reason: "desk_unreachable" };
  }
}
