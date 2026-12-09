import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { setKiteSession } from "@/lib/kite-session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const requestToken = request.nextUrl.searchParams.get("request_token");
  const status = request.nextUrl.searchParams.get("status");
  const apiKey = process.env.KITE_API_KEY;
  const apiSecret = process.env.KITE_API_SECRET;
  const origin = request.nextUrl.origin;

  if (status !== "success" || !requestToken || !apiKey || !apiSecret) {
    return NextResponse.redirect(new URL("/?kite_error=authentication_failed", origin));
  }

  const checksum = createHash("sha256").update(apiKey + requestToken + apiSecret).digest("hex");
  const body = new URLSearchParams({ api_key: apiKey, request_token: requestToken, checksum });
  const response = await fetch("https://api.kite.trade/session/token", {
    method: "POST", headers: { "X-Kite-Version": "3", "Content-Type": "application/x-www-form-urlencoded" },
    body, cache: "no-store",
  });
  const payload = await response.json();

  if (!response.ok || payload.status !== "success" || !payload.data?.access_token) {
    return NextResponse.redirect(new URL("/?kite_error=token_exchange_failed", origin));
  }

  const result = NextResponse.redirect(new URL("/?kite_connected=1", origin));
  const encrypted = (await import("@/lib/kite-session")).sealSession(payload.data.access_token);
  result.cookies.set("qp_kite_session", encrypted, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "strict", path: "/", maxAge: 60 * 60 * 12,
  });
  return result;
}
