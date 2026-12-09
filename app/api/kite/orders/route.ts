import { NextRequest, NextResponse } from "next/server";
import { getKiteSession } from "@/lib/kite-session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const token = await getKiteSession();
  if (!token) return NextResponse.json({ error: "Connect your Zerodha account first." }, { status: 401 });
  if (process.env.LIVE_TRADING_ENABLED !== "true") {
    return NextResponse.json({ error: "Live order routing is disabled by default. Complete the executor and risk setup before enabling it." }, { status: 403 });
  }

  const executorUrl = process.env.EXECUTION_SERVICE_URL;
  const executorSecret = process.env.EXECUTION_SERVICE_SECRET;
  if (!executorUrl || !executorSecret) {
    return NextResponse.json({ error: "Static-IP execution service is not configured." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  if (!body || body.confirmLive !== true) return NextResponse.json({ error: "Explicit live-order confirmation is required." }, { status: 400 });

  const response = await fetch(new URL("/orders", executorUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Executor-Secret": executorSecret },
    body: JSON.stringify({ ...body, accessToken: token }),
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({ error: "Execution service returned an invalid response." }));
  return NextResponse.json(payload, { status: response.status });
}
