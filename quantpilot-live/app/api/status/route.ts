import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = Boolean(process.env.KITE_API_KEY && process.env.KITE_ACCESS_TOKEN);
  if (!configured) {
    return NextResponse.json({
      broker: "ZERODHA_KITE",
      connected: false,
      marketData: "UNAVAILABLE",
      execution: "DISABLED",
      reason: "Add KITE_API_KEY and a valid daily KITE_ACCESS_TOKEN in server environment variables.",
    });
  }

  try {
    const response = await fetch("https://api.kite.trade/user/profile", {
      headers: {
        "X-Kite-Version": "3",
        Authorization: `token ${process.env.KITE_API_KEY}:${process.env.KITE_ACCESS_TOKEN}`,
      },
      cache: "no-store",
    });
    const payload = await response.json();
    if (!response.ok || payload.status !== "success") {
      return NextResponse.json({
        broker: "ZERODHA_KITE", connected: false, marketData: "UNAVAILABLE",
        execution: "DISABLED", reason: payload.message || "Kite authentication failed.",
      });
    }
    return NextResponse.json({
      broker: "ZERODHA_KITE", connected: true,
      user: { userId: payload.data.user_id, userName: payload.data.user_name },
      marketData: "KITE_API_AVAILABLE",
      execution: process.env.LIVE_TRADING_ENABLED === "true" ? "CONFIGURED_BUT_LOCKED" : "DISABLED",
      reason: "Broker profile verified. Live orders remain disabled in this build.",
    });
  } catch {
    return NextResponse.json({
      broker: "ZERODHA_KITE", connected: false, marketData: "UNAVAILABLE",
      execution: "DISABLED", reason: "Could not reach Zerodha Kite API.",
    }, { status: 502 });
  }
}