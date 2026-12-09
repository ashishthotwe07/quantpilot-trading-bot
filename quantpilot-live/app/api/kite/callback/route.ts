import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { kiteSessionCookie, sealToken } from "@/lib/kite-session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const requestToken = url.searchParams.get("request_token");
  const returnedState = url.searchParams.get("state");
  const expectedState = request.cookies.get("qp_kite_oauth_state")?.value || "";
  const apiKey = process.env.KITE_API_KEY;
  const apiSecret = process.env.KITE_API_SECRET;

  const validState = Boolean(returnedState && expectedState &&
    returnedState.length === expectedState.length &&
    timingSafeEqual(Buffer.from(returnedState), Buffer.from(expectedState)));
  if (!validState || !requestToken || !apiKey || !apiSecret || !process.env.APP_ENCRYPTION_KEY) {
    return NextResponse.json({ error: "Kite login could not be verified. Restart the login process." }, { status: 400 });
  }

  try {
    const checksum = createHash("sha256").update(apiKey + requestToken + apiSecret).digest("hex");
    const body = new URLSearchParams({ api_key: apiKey, request_token: requestToken, checksum });
    const response = await fetch("https://api.kite.trade/session/token", {
      method: "POST",
      headers: { "X-Kite-Version": "3", "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
    });
    const payload = await response.json();
    if (!response.ok || payload.status !== "success" || !payload.data?.access_token) {
      return NextResponse.json({ error: payload.message || "Zerodha rejected the login exchange." }, { status: 502 });
    }
    const result = NextResponse.redirect(new URL("/", request.url));
    result.cookies.set(kiteSessionCookie, sealToken(payload.data.access_token), {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "strict", path: "/", maxAge: 60 * 60 * 12,
    });
    result.cookies.set("qp_kite_oauth_state", "", { httpOnly: true, path: "/", maxAge: 0 });
    return result;
  } catch {
    return NextResponse.json({ error: "Could not complete secure Kite login." }, { status: 502 });
  }
}