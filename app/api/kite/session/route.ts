import { NextResponse } from "next/server";
import { clearKiteSession, getKiteSession, kiteHeaders } from "@/lib/kite-session";

export const runtime = "nodejs";

export async function GET() {
  const token = await getKiteSession();
  if (!token) return NextResponse.json({ connected: false });
  const response = await fetch("https://api.kite.trade/user/profile", { headers: kiteHeaders(token), cache: "no-store" });
  const payload = await response.json();
  if (!response.ok || payload.status !== "success") {
    await clearKiteSession();
    return NextResponse.json({ connected: false, error: "Kite session expired. Connect again." }, { status: 401 });
  }
  return NextResponse.json({ connected: true, profile: payload.data });
}

export async function DELETE() {
  const token = await getKiteSession();
  if (token) {
    await fetch("https://api.kite.trade/session/token", { method: "DELETE", headers: kiteHeaders(token), cache: "no-store" }).catch(() => undefined);
  }
  await clearKiteSession();
  return NextResponse.json({ connected: false });
}
