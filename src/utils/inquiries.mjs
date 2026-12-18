import { randomUUID } from "node:crypto";

export const INQUIRY_EMAIL = "grow@yenoh.in";
const DEFAULT_RECIPIENTS = [INQUIRY_EMAIL];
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
// "list" is a GET (doGet); "add", "update" and "delete" are POSTs (doPost). Both carry the shared secret.
export async function callSheet(action, payload = {}, { env = process.env, send = fetch } = {}) {
  if (!sheetConfigured(env)) return { ok: false, reason: "not_configured" };
  const url = new URL(env.ENQUIRY_SHEET_WEBHOOK_URL.trim());
  const secret = env.ENQUIRY_SHEET_SECRET.trim();
  const request = { redirect: "follow", signal: AbortSignal.timeout(15000), cache: "no-store" };
  if (action === "list") {
    url.searchParams.set("secret", secret);
    request.method = "GET";
  } else {
    request.method = "POST";
    request.headers = { "Content-Type": "text/plain;charset=utf-8" };
    request.body = JSON.stringify({ secret, action, ...payload });
  }
  try {
    const response = await send(url.toString(), request);
    const data = response.ok ? await response.json().catch(() => null) : null;
    return data?.ok ? { ok: true, data } : { ok: false, reason: "sheet_" + (data?.error || response.status) };
  } catch {
    return { ok: false, reason: "sheet_unreachable" };
  }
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
        subject: "New YENOH website enquiry",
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
