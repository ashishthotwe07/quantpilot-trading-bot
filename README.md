# QuantPilot — Zerodha Kite Connect

QuantPilot is a Next.js trading terminal for Indian equities using the official Zerodha Kite Connect API.

## Current capabilities
- Official Kite login and daily access-token exchange.
- Encrypted HTTP-only session cookie.
- Live quote, holdings, positions and order-book reads from the authenticated Zerodha account.
- Guarded manual NSE cash-equity limit-order routing through a separate static-IP executor.
- Live order routing is disabled by default.

## Setup
Read [ZERODHA_SETUP.md](./ZERODHA_SETUP.md) before configuring credentials or deploying the order executor.

## Safety
This repository does not contain a profitable strategy or an armed autonomous trading system. Do not set live execution to true until you have registered a static IP with Zerodha, deployed and secured the executor, configured risk limits, and completed end-to-end tests. API order acceptance is not a fill confirmation.

Never commit API keys, API secrets, access tokens or passwords.
