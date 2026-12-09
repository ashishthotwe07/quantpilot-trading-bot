import { NextResponse } from "next/server";
export async function GET() {
  return NextResponse.json({
    mode: process.env.TRADING_MODE || "paper",
    liveEnabled: process.env.LIVE_TRADING_ENABLED === "true",
    status: "demo",
    message: "Market data is illustrative until a supported provider is configured."
  });
}