import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const apiKey = process.env.KITE_API_KEY;
  const accessToken = process.env.KITE_ACCESS_TOKEN;
  if (!apiKey || !accessToken) {
    return NextResponse.json({ error: "Zerodha Kite credentials are not configured.", data: [] }, { status: 503 });
  }

  const symbols = request.nextUrl.searchParams.getAll("symbol");
  if (!symbols.length || symbols.length > 20 || symbols.some((s) => !/^[A-Z0-9&._-]{1,30}$/.test(s))) {
    return NextResponse.json({ error: "Provide 1–20 valid NSE symbols using repeated symbol parameters." }, { status: 400 });
  }

  const query = new URLSearchParams();
  for (const symbol of symbols) query.append("i", `NSE:${symbol}`);

  try {
    const response = await fetch(`https://api.kite.trade/quote?${query.toString()}`, {
      headers: {
        "X-Kite-Version": "3",
        Authorization: `token ${apiKey}:${accessToken}`,
      },
      cache: "no-store",
    });
    const payload = await response.json();
    if (!response.ok || payload.status !== "success") {
      return NextResponse.json({ error: payload.message || "Kite quote request failed.", data: [] }, { status: response.status });
    }
    const data = Object.entries(payload.data || {}).map(([instrument, quote]: [string, any]) => ({
      instrument,
      lastPrice: quote.last_price,
      open: quote.ohlc?.open,
      high: quote.ohlc?.high,
      low: quote.ohlc?.low,
      previousClose: quote.ohlc?.close,
      volume: quote.volume,
      averagePrice: quote.average_price,
      change: quote.ohlc?.close ? Number(((quote.last_price - quote.ohlc.close) / quote.ohlc.close * 100).toFixed(2)) : null,
      timestamp: quote.timestamp || quote.last_trade_time || null,
    }));
    return NextResponse.json({ source: "ZERODHA_KITE", fetchedAt: new Date().toISOString(), data });
  } catch {
    return NextResponse.json({ error: "Unable to reach Zerodha Kite quote API.", data: [] }, { status: 502 });
  }
}