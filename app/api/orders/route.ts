import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || !["BUY", "SELL"].includes(body.side) || !body.symbol || !Number.isFinite(Number(body.quantity)) || Number(body.quantity) <= 0) {
    return NextResponse.json({ error: "Invalid order payload." }, { status: 400 });
  }

  // Safety gate: this starter project does not route live orders.
  // Implement a broker adapter only after adding authentication, validation,
  // exchange-specific checks, idempotency, audit logs and explicit user consent.
  if (process.env.LIVE_TRADING_ENABLED !== "true") {
    return NextResponse.json({
      accepted: false,
      mode: "paper",
      error: "Live order routing is disabled. Configure and audit a broker adapter before enabling real-money orders."
    }, { status: 403 });
  }

  return NextResponse.json({
    accepted: false,
    error: "No broker adapter is configured. No order was sent."
  }, { status: 501 });
}