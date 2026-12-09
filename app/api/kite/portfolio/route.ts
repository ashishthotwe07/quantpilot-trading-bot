import { NextResponse } from "next/server";
import { getKiteSession, kiteHeaders } from "@/lib/kite-session";

export const runtime = "nodejs";

export async function GET() {
  const token = await getKiteSession();
  if (!token) return NextResponse.json({ error: "Connect your Zerodha account first." }, { status: 401 });
  const headers = kiteHeaders(token);
  const [holdings, positions, orders] = await Promise.all([
    fetch("https://api.kite.trade/portfolio/holdings", { headers, cache: "no-store" }),
    fetch("https://api.kite.trade/portfolio/positions", { headers, cache: "no-store" }),
    fetch("https://api.kite.trade/orders", { headers, cache: "no-store" }),
  ]);
  const [h, p, o] = await Promise.all([holdings.json(), positions.json(), orders.json()]);
  if (!holdings.ok || !positions.ok || !orders.ok) {
    return NextResponse.json({ error: "Unable to fetch your complete portfolio. Reconnect Kite if your session expired.", details: { holdings: h, positions: p, orders: o } }, { status: 502 });
  }
  return NextResponse.json({ holdings: h.data, positions: p.data, orders: o.data });
}
