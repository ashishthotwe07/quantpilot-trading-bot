# QuantPilot + Zerodha Kite Connect

## What is implemented
- Kite Connect login redirect and request-token exchange.
- Encrypted, HTTP-only browser session cookie for the daily Kite access token.
- Server-side profile, quote, holdings, positions and order-book reads.
- A separate Node.js order executor intended for a VPS with a registered static outbound IP.
- Live orders are disabled by default and require an explicit per-order confirmation, an allowlisted NSE symbol, a limit price, whole-share quantity, a maximum order value, a daily order count cap and a daily-loss gate.

## Required Zerodha setup
1. Create a Kite Connect app in the Zerodha developer console.
2. Set its Redirect URL to `https://YOUR_VERCEL_DOMAIN/api/kite/callback`.
3. Add the API key and API secret to Vercel server-only environment variables.
4. Use a paid Kite Connect plan if you need live WebSocket streaming or historical candles. Zerodha's free Personal API does not include those data feeds.
5. Register the executor VPS static outbound IP in the Kite developer console before attempting API order placement.

## Vercel environment variables
- `KITE_API_KEY`
- `KITE_API_SECRET`
- `APP_ENCRYPTION_KEY`: generate with `openssl rand -hex 32`
- `EXECUTION_SERVICE_URL`: HTTPS URL of the executor VPS
- `EXECUTION_SERVICE_SECRET`: long random shared secret
- `LIVE_TRADING_ENABLED`: keep `false` until the VPS IP is registered, risk limits are reviewed and end-to-end tests pass

Never use NEXT_PUBLIC_ for secrets. Never commit real credentials.

## Executor VPS
1. Copy `executor/server.mjs` and `executor/.env.example` to a Node.js 20+ VPS.
2. Configure the environment variables in the VPS process manager (not in Git).
3. Restrict inbound traffic to the Vercel app's known egress path if possible, enforce HTTPS, and use a reverse proxy with TLS.
4. Register the VPS static outbound IP with Zerodha.
5. Keep `LIVE_TRADING_ENABLED=false` until the account, order flow, duplicate handling, risk limits and broker-side order statuses have been tested.

Run the strategy unit tests with `npm run test:strategy`.

Run locally:
```bash
node executor/server.mjs
```

## Important limitations
- The executor is configured for NSE intraday MIS limit orders, but live routing remains disabled by default. The ORB + VWAP module evaluates completed candles and returns BUY/SELL/WAIT signals only; it does not place orders. No strategy edge or profitability has been established.
- The initial ORB + VWAP evaluator is a signal-only component, not an autonomous trading system. Historical backtesting, market-hours scheduling, persistent audit storage, streaming, alerts, position sizing, stop management and broker reconciliation are still required before autonomous execution.
- Zerodha access tokens are trading-day scoped; reconnect through Kite each trading day.
- A submitted order is not necessarily filled. Verify the final status in the Zerodha order book.
- The in-memory idempotency cache resets when the executor restarts. Use persistent storage before production automation.
- Do not expose the executor directly to the public internet without TLS and network-level restrictions.
