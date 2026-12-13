# HopPay — Routed Solana Payroll & Private Multi-Send

Non-custodial Solana multi-hop transfer and DAO payroll app built on the **MultiHopper API** (`https://multihopper.com` / `https://devnet.multihopper.com`).

## Features
- **Single Private Send:** Route SOL, USDC, or USDT across 2–12 configurable hops and custom arrival windows with TRM Labs screening built into MultiHopper contracts.
- **Multi-Send Payroll (CSV):** Validate and route up to 20 Solana recipients in a single MultiHopper Multi-Send batch.
- **Route Tracking & Usage:** Check transfer status (`GET /api/transfers/:id`) and integration fee/volume metrics (`GET /api/usage`).
- **MCP Endpoint (`POST /mcp`):** Exposes `hoppay_estimate_route` and `hoppay_quote_multisend` for autonomous AI agents.

## Setup & Deployment
```bash
npm test
npx wrangler secret put MULTIHOPPER_API_KEY
npx wrangler deploy
```

## Ecosystem
- [DePIN Pulse Mini App](https://t.me/akepo_depin_bot/app)
- [MultiChainSwapHub](https://nguyenhuuthang1206-byte.github.io/multichain-swap-hub/)
- [Pulse x402 Gateway](https://github.com/nguyenhuuthang1206-byte/pulse-x402-gateway)
