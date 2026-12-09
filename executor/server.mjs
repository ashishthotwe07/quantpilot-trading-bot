import http from "node:http";
import { createHash, timingSafeEqual } from "node:crypto";

const PORT = Number(process.env.PORT || 8787);
const API_KEY = process.env.KITE_API_KEY;
const EXECUTOR_SECRET = process.env.EXECUTION_SERVICE_SECRET;
const MAX_ORDER_VALUE = Number(process.env.MAX_ORDER_VALUE_INR || 10000);
const MAX_ORDERS_PER_DAY = Number(process.env.MAX_ORDERS_PER_DAY || 3);
const ALLOWED_SYMBOLS = new Set((process.env.ALLOWED_SYMBOLS || "").split(",").map(x => x.trim().toUpperCase()).filter(Boolean));
const seen = new Map();

function json(res, status, data) {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(data));
}
function safeEqual(a, b) {
  const x = Buffer.from(a || ""), y = Buffer.from(b || "");
  return x.length === y.length && timingSafeEqual(x, y);
}
async function kite(path, token, options = {}) {
  const response = await fetch("https://api.kite.trade" + path, {
    ...options,
    headers: { "X-Kite-Version": "3", Authorization: `token ${API_KEY}:${token}`, ...(options.headers || {}) },
  });
  const data = await response.json();
  if (!response.ok || data.status !== "success") throw new Error(data.message || "Kite API request failed.");
  return data.data;
}
const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") return json(res, 200, { ok: true, service: "quantpilot-executor", liveOrdersEnabled: process.env.LIVE_TRADING_ENABLED === "true", staticIpMustBeRegistered: true });
  if (req.method !== "POST" || req.url !== "/orders") return json(res, 404, { error: "Not found" });
  if (!EXECUTOR_SECRET || !safeEqual(req.headers["x-executor-secret"], EXECUTOR_SECRET)) return json(res, 401, { error: "Unauthorized" });
  if (process.env.LIVE_TRADING_ENABLED !== "true") return json(res, 403, { error: "Live execution is disabled on the executor." });

  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 16384) return json(res, 413, { error: "Request too large." });
  }
  let body;
  try { body = JSON.parse(raw); } catch { return json(res, 400, { error: "Invalid JSON." }); }

  const { accessToken, symbol, side, quantity, price, confirmLive, idempotencyKey } = body || {};
  const qty = Number(quantity), limitPrice = Number(price);
  if (!accessToken || !confirmLive || !idempotencyKey || !/^[A-Z0-9_-]{8,80}$/.test(idempotencyKey)) return json(res, 400, { error: "Missing session, confirmation or idempotency key." });
  if (!API_KEY) return json(res, 503, { error: "KITE_API_KEY is not configured on executor." });
  if (!["BUY", "SELL"].includes(side) || !/^[A-Z0-9&._-]{1,30}$/.test(symbol || "") || !Number.isInteger(qty) || qty < 1 || !Number.isFinite(limitPrice) || limitPrice <= 0) return json(res, 400, { error: "Use a valid NSE equity symbol, whole-share quantity and positive limit price." });
  if (!ALLOWED_SYMBOLS.has(symbol)) return json(res, 403, { error: "This symbol is not in the executor allowlist." });
  if (qty * limitPrice > MAX_ORDER_VALUE) return json(res, 403, { error: `Order value exceeds configured cap of ₹${MAX_ORDER_VALUE}.` });

  const prior = seen.get(idempotencyKey);
  if (prior) return json(res, 200, { ...prior, duplicate: true });
  try {
    const orders = await kite("/orders", accessToken);
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const todaysOrders = orders.filter(o => String(o.order_timestamp || o.exchange_timestamp || "").startsWith(today));
    if (todaysOrders.length >= MAX_ORDERS_PER_DAY) return json(res, 403, { error: "Daily order limit reached." });

    const positions = await kite("/portfolio/positions", accessToken);
    const dayPnl = (positions.day || []).reduce((sum, p) => sum + Number(p.pnl || 0), 0);
    const maxDailyLoss = Number(process.env.MAX_DAILY_LOSS_INR || 1000);
    if (dayPnl <= -Math.abs(maxDailyLoss)) return json(res, 403, { error: "Daily loss limit reached. New orders are blocked." });

    const form = new URLSearchParams({
      exchange: "NSE", tradingsymbol: symbol, transaction_type: side,
      quantity: String(qty), product: "MIS", order_type: "LIMIT",
      price: String(limitPrice), validity: "DAY", disclosed_quantity: "0",
      trigger_price: "0", squareoff: "0", stoploss: "0", trailing_stoploss: "0",
      variety: "regular",
    });
    const result = await kite("/orders/regular", accessToken, {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: form,
    });
    const answer = { accepted: true, orderId: result.order_id, message: "Order submitted to Zerodha. Check order status in Kite; submission is not a fill confirmation." };
    seen.set(idempotencyKey, answer);
    return json(res, 200, answer);
  } catch (error) {
    return json(res, 502, { error: error instanceof Error ? error.message : "Order submission failed." });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  if (!EXECUTOR_SECRET) console.error("WARNING: EXECUTION_SERVICE_SECRET is not configured.");
  console.log(`QuantPilot executor listening on :${PORT}`);
});
