# QuantPilot — Multi-market Trading Dashboard

A Next.js + Tailwind starter for a multi-market trading terminal. It includes a responsive dashboard, watchlist, strategy signals, simulated portfolio metrics, risk controls, and a server-side order endpoint with live-order safeguards.

## Important live-trading limitation

This ZIP is a **starter application, not a connected brokerage product**. It does not place real orders, fetch licensed real-time market data, or make reliable AI price predictions. The UI uses clearly-labelled illustrative/demo data. Live order routing is intentionally unavailable because broker APIs, account authorization, market-data entitlements, regional rules, and exchange-specific validations must be configured and tested first.

Do not set `LIVE_TRADING_ENABLED=true` until you have implemented and independently tested a broker adapter, authentication, order validation, idempotency, audit logging, risk limits, and a kill switch. Never put broker secrets in `NEXT_PUBLIC_` variables or client-side code.

## Run locally

1. Install Node.js 20 or newer.
2. Extract the ZIP and open the project folder.
3. Run:

```bash
npm install
cp .env.example .env.local
npm run dev
```

4. Open http://localhost:3000

## Current features

- Multi-asset overview: crypto, equities, forex and commodities
- Portfolio snapshot and illustrative equity curve
- Watchlist with market category filters
- Strategy signal cards (RSI, MACD, EMA)
- Bot controls (visual/demo state only)
- Risk panel: max daily loss, max position size and stop-loss defaults
- Order ticket with validation; API refuses live order routing without an implemented broker
- API route scaffold for overview and orders

## Production integration checklist

- Select broker(s) and confirm API access for each market and country.
- Add server-only credentials and OAuth/token refresh where required.
- Implement broker adapters behind a common interface.
- Use a licensed market-data provider and handle delayed/streaming data correctly.
- Build deterministic strategy evaluation and backtesting with fees, slippage and out-of-sample validation.
- Treat AI output as an advisory signal, not an execution authority.
- Add user authentication, MFA, encrypted secret storage, audit trails, rate limits, idempotency and monitoring.
- Add hard risk limits, daily loss lockout, max exposure, order-size checks and an emergency kill switch.
- Review applicable laws, exchange rules, broker terms and tax obligations.

## Suggested architecture

`UI → authenticated API → risk engine → strategy engine → broker adapter → broker`

Market data should flow into a normalized feed; strategy signals should be persisted with timestamps and the exact input data used. The risk engine must approve every order independently of the strategy engine.
