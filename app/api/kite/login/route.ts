import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  const apiKey = process.env.KITE_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Add KITE_API_KEY in Vercel environment variables first." }, { status: 503 });
  const url = new URL("https://kite.zerodha.com/connect/login");
  url.searchParams.set("v", "3");
  url.searchParams.set("api_key", apiKey);
  return NextResponse.redirect(url);
}
