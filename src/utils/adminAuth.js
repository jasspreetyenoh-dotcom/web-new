import crypto from "crypto";

// The repository is public, so production must set its own ADMIN_PASSCODE and AUTH_SECRET.
// Without them the admin page stays locked in production instead of using a known default.
const IS_PROD = process.env.NODE_ENV === "production";
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || (IS_PROD ? "" : "yenoh2026");
const AUTH_SECRET = process.env.AUTH_SECRET || (IS_PROD ? "" : "yenoh-studio-super-secret-key-2026-auth");
const ADMIN_READY = ADMIN_PASSCODE.length >= 8 && AUTH_SECRET.length >= 16;
export const ADMIN_COOKIE_NAME = "yenoh_admin_session";

// In-memory rate limiting map for brute-force protection
const failedAttempts = new Map();

export function checkRateLimit(ip = "client") {
  const now = Date.now();
  const record = failedAttempts.get(ip);

  if (record) {
    // If more than 5 attempts within 5 minutes, block for 5 minutes
    if (record.count >= 5 && now - record.lastAttempt < 5 * 60 * 1000) {
      const waitMinutes = Math.ceil((5 * 60 * 1000 - (now - record.lastAttempt)) / 60000);
      return { allowed: false, waitMinutes };
    }
    // Reset if window has passed
    if (now - record.lastAttempt >= 5 * 60 * 1000) {
      failedAttempts.delete(ip);
    }
  }

  return { allowed: true };
}

export function recordFailedAttempt(ip = "client") {
  const now = Date.now();
  const record = failedAttempts.get(ip) || { count: 0, lastAttempt: now };
  record.count += 1;
  record.lastAttempt = now;
  failedAttempts.set(ip, record);
}

export function clearFailedAttempts(ip = "client") {
  failedAttempts.delete(ip);
}

// Generate secure HMAC-signed token: payload.signature
export function generateSignedToken() {
  const timestamp = Date.now();
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = `${timestamp}:${nonce}`;
  const signature = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(`${payload}:${ADMIN_PASSCODE}`)
    .digest("hex");

  return `${payload}.${signature}`;
}

// Validate token format, signature, and expiration (valid for 7 days)
export function verifySignedToken(token) {
  if (!ADMIN_READY) return false;
  if (!token || typeof token !== "string") return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payload, signature] = parts;
  const [timestampStr] = payload.split(":");
  const timestamp = parseInt(timestampStr, 10);

  if (isNaN(timestamp)) return false;

  // Check 7-day expiration
  const sevenDays = 7 * 24 * 60 * 60 * 1000;
  if (Date.now() - timestamp > sevenDays) {
    return false;
  }

  // Re-compute HMAC and compare using timing-safe buffer comparison
  const expectedSignature = crypto
    .createHmac("sha256", AUTH_SECRET)
    .update(`${payload}:${ADMIN_PASSCODE}`)
    .digest("hex");

  try {
    const a = Buffer.from(signature, "hex");
    const b = Buffer.from(expectedSignature, "hex");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch (err) {
    return false;
  }
}

// Check admin authentication from Next.js cookie store or request
export function isAuthorized(cookieStore) {
  const sessionCookie = cookieStore.get(ADMIN_COOKIE_NAME);
  if (!sessionCookie || !sessionCookie.value) return false;

  return verifySignedToken(sessionCookie.value);
}

export function validatePasscode(input) {
  if (!ADMIN_READY) return false;
  if (!input || typeof input !== "string") return false;

  // Constant-time string comparison to prevent timing attacks
  const a = Buffer.from(input.trim());
  const b = Buffer.from(ADMIN_PASSCODE);
  if (a.length !== b.length) return false;

  return crypto.timingSafeEqual(a, b);
}
