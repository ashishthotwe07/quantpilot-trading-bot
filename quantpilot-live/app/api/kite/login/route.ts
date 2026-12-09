import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const apiKey = process.env.KITE_API_KEY;
  if (!apiKey || !process.env.KITE_API_SECRET || !process.env.APP_ENCRYPTION_KEY) {
    return NextResponse.json({ error: "Kite API key, API secret and app encryption key must be configured server-side." }, { status: 503 });
  }
  const state = randomBytes(24).toString("hex");
  const response = NextResponse.redirect(`https://kite.zerodha.com/connect/login?v=3&api_key=${encodeURIComponent(apiKey)}`);
  response.cookies.set("qp_kite_oauth_state", state, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", maxAge: 600,
  });
  // State is stored in a signed-by-browser, HTTP-only cookie; callback verifies it.
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}