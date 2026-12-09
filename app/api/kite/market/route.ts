import { NextRequest, NextResponse } from "next/server";
import { getKiteSession, kiteHeaders } from "@/lib/kite-session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const token = await getKiteSession();
  if (!token) return NextResponse.json({ error: "Connect your Zerodha account first." }, { status: 401 });
  const symbols = request.nextUrl.searchParams.getAll("i").slice(0, 20);
  if (!symbols.length || symbols.some(s => !/^(NSE|BSE):[A-Z0-9&._-]{1,30}$/.test(s))) {
    return NextResponse.json({ error: "Provide instruments such as NSE:INFY." }, { status: 400 });
  }
  const url = new URL("https://api.kite.trade/quote");
  symbols.forEach(s => url.searchParams.append("i", s));
  const response = await fetch(url, { headers: kiteHeaders(token), cache: "no-store" });
  const payload = await response.json();
  return NextResponse.json(payload, { status: response.status });
}
