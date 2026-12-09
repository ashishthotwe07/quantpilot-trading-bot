# QuantPilot Live v2

A clean rebuild for one personal Zerodha account. This application does not generate sample market prices or simulated account balances.

## Current implementation
- Next.js application isolated under `quantpilot-live/`.
- Server-side Kite profile verification using the real Zerodha API.
- Server-side NSE quote retrieval using Kite's quote endpoint.
- Explicit disconnected state when credentials are missing or invalid.
- Live order execution is disabled.

## Configure real broker data
1. Create/activate a Kite Connect app in Zerodha.
2. Set server environment variables from `.env.example`:
   - `KITE_API_KEY`
   - `KITE_ACCESS_TOKEN` (daily token obtained through the official Kite login flow; never commit it)
3. Restart/redeploy the app. The status endpoint validates the token against the actual Kite profile endpoint.
4. Quote data is fetched from Zerodha on request. No local/demo price fallback exists.

Never put broker secrets in `NEXT_PUBLIC_*`, source files, GitHub commits, or chat messages.

## Architecture still required before live automation
This is a fresh real-data foundation, not yet a complete trading bot. Next implementation phases:
- OAuth request-token login and secure daily session handling.
- Instrument master download and token mapping.
- WebSocket market feed and reconnect/heartbeat handling.
- Persistent PostgreSQL trade/order/audit state.
- Historical candle ingestion and realistic backtesting with brokerage, taxes, slippage and rejected/partial orders.
- Long-running strategy worker, idempotent order state machine and broker reconciliation.
- MIS order validation, protective exits, daily loss/quantity caps, market-hours controls and kill switch.
- Verify current retail-algo hosting/static-IP requirements with Zerodha before live order routing.

Do not enable live execution until all of the above are implemented, tested and approved for the account's applicable broker setup.
