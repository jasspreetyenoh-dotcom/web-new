import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { 
  authConfigured,
  ADMIN_COOKIE_NAME, 
  generateSignedToken, 
  isAuthorized, 
  validatePasscode,
  checkRateLimit,
  recordFailedAttempt,
  clearFailedAttempts
} from "@/utils/adminAuth";

// GET /api/admin/auth - Check if current session is authenticated
export async function GET() {
  const cookieStore = await cookies();
  const authenticated = isAuthorized(cookieStore);

  return NextResponse.json({ authenticated });
}

// POST /api/admin/auth - Secure Login with rate limiting and signed HMAC token
export async function POST(request) {
  try {
    if (!authConfigured) return NextResponse.json({ success: false, error: "Admin login is not configured." }, { status: 503 });
    const ip = request.headers.get("x-forwarded-for") || "client_ip";
    
    // Check rate limit
    const rateCheck = checkRateLimit(ip);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Too many failed attempts. Please wait ${rateCheck.waitMinutes} minute(s) before trying again.` 
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { passcode } = body;

    if (!validatePasscode(passcode)) {
      recordFailedAttempt(ip);
      return NextResponse.json(
        { success: false, error: "Incorrect studio passcode." },
        { status: 401 }
      );
    }

    // Success: clear rate limit and issue signed HMAC session token
    clearFailedAttempts(ip);
    const signedToken = generateSignedToken();

    const cookieStore = await cookies();
    cookieStore.set(ADMIN_COOKIE_NAME, signedToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/"
    });

    return NextResponse.json({
      success: true,
      message: "Studio authentication granted."
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Authentication system error." },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/auth - Logout
export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
  return NextResponse.json({ success: true, message: "Logged out." });
}
