import { randomUUID } from "node:crypto";

export const INQUIRY_EMAIL = "grow@yenoh.in";
const DEFAULT_RECIPIENTS = ["grow@yenoh.in", "workasjaspreet@gmail.com"];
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

// ENQUIRY_EMAILS is a comma-separated list of addresses that receive every enquiry.
export function enquiryRecipients(env = process.env) {
  const list = (env.ENQUIRY_EMAILS || "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter((value) => EMAIL_PATTERN.test(value));
  return list.length ? [...new Set(list)] : DEFAULT_RECIPIENTS;
}

export function sheetConfigured(env = process.env) {
  return /^https:\/\/script\.google\.com\//.test(env.ENQUIRY_SHEET_WEBHOOK_URL?.trim() || "") && Boolean(env.ENQUIRY_SHEET_SECRET?.trim());
}

// Talks to the Google Apps Script web app bound to the enquiries Google Sheet.
// Actions: add (also emails the recipients when emailFromSheet is true), list, update, delete.
export async function callSheet(action, payload = {}, { env = process.env, send = fetch } = {}) {
  if (!sheetConfigured(env)) return { ok: false, reason: "not_configured" };
  try {
    const response = await send(env.ENQUIRY_SHEET_WEBHOOK_URL.trim(), {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ secret: env.ENQUIRY_SHEET_SECRET.trim(), action, ...payload }),
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    const data = response.ok ? await response.json().catch(() => null) : null;
    return data?.ok ? { ok: true, data } : { ok: false, reason: "sheet_" + (data?.error || response.status) };
  } catch {
    return { ok: false, reason: "sheet_unreachable" };
  }
}

// Yenoh Desk keeps the team's sales leads. LEADS_SECRET must match the one set on the Desk project.
export function deskConfigured(env = process.env) {
  return Boolean(env.LEADS_SECRET?.trim());
}

// Adds a client enquiry to the Leads page in Desk. Job applications are not sales leads, so they stay here.
export async function sendInquiryToDesk(inquiry, { env = process.env, send = fetch } = {}) {
  if (!deskConfigured(env)) return { ok: false, reason: "not_configured" };
  if (inquiry.projectTypes.includes("Join as Creative")) return { ok: false, reason: "not_a_lead" };
  const desk = (env.DESK_URL?.trim() || "https://desk.yenoh.in").replace(/\/+$/, "");
  try {
    const response = await send(desk + "/api/leads", {
      method: "POST",
      headers: { Authorization: "Bearer " + env.LEADS_SECRET.trim(), "Content-Type": "application/json" },
      body: JSON.stringify({ inquiry }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    const data = response.ok ? await response.json().catch(() => null) : null;
    return data?.ok ? { ok: true } : { ok: false, reason: "desk_" + response.status };
  } catch {
    return { ok: false, reason: "desk_unreachable" };
  }
}

// After an application is saved, Desk sends the person a thank-you email (if that is switched on in Desk).
// Only the reference and the address are passed on. A failure here never affects the application.
export async function askDeskToThankApplicant(inquiry, { env = process.env, send = fetch } = {}) {
  if (!deskConfigured(env) || !inquiry.projectTypes.includes("Join as Creative")) return { ok: false, reason: "not_needed" };
  const desk = (env.DESK_URL?.trim() || "https://desk.yenoh.in").replace(/\/+$/, "");
  try {
    const response = await send(desk + "/api/applications", {
      method: "POST",
      headers: { Authorization: "Bearer " + env.LEADS_SECRET.trim(), "Content-Type": "application/json" },
      body: JSON.stringify({ id: inquiry.id, email: inquiry.email }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    return response.ok ? { ok: true } : { ok: false, reason: "desk_" + response.status };
  } catch {
    return { ok: false, reason: "desk_unreachable" };
  }
}

export function inquiryMode(env) {
  // A production local file is only supported on a host with an explicitly mounted volume.
  if (env.VERCEL === "1") return "email";
  if (env.YENOH_INQUIRY_MODE === "file" && env.YENOH_INQUIRY_DATA_DIR) return "file";
  if (env.YENOH_INQUIRY_MODE === "email" || env.NODE_ENV === "production") return "email";
  return "file";
}

export async function sendInquiryEmail(inquiry, { env = process.env, send = fetch } = {}) {
  if (!env.RESEND_API_KEY?.trim()) return { ok: false, reason: "not_configured" };
  const text = [
    "New enquiry from the YENOH website",
    "Reference: " + inquiry.id,
    "Name: " + inquiry.name,
    "Email: " + inquiry.email,
    "Company: " + (inquiry.company || "—"),
    "Phone: " + (inquiry.phone || "—"),
    "Project types: " + (inquiry.projectTypes.join(", ") || "—"),
    "Budget: " + (inquiry.budget || "—"),
    "",
    inquiry.message,
  ].join("\n");
  try {
    const response = await send("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.RESEND_API_KEY.trim(),
        "Content-Type": "application/json",
        "Idempotency-Key": inquiry.id,
      },
      body: JSON.stringify({
        from: env.YENOH_INQUIRY_FROM?.trim() || "YENOH Website <grow@yenoh.in>",
        to: enquiryRecipients(env),
        reply_to: inquiry.email,
        subject: inquiry.projectTypes.includes("Join as Creative")
          ? "New Join as Creative application: " + inquiry.name
          : "New YENOH website enquiry",
        text,
      }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    const receipt = response.ok ? await response.json() : null;
    return receipt?.id
      ? { ok: true }
      : { ok: false, reason: "provider_" + response.status };
  } catch {
    return { ok: false, reason: "provider_unreachable" };
  }
}
