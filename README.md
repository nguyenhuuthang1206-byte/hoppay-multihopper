# HopPay — Routed Solana Payroll & Private Multi-Send

Non-custodial Solana multi-hop transfer and DAO payroll app built on the **MultiHopper API** (`https://multihopper.com` / `https://devnet.multihopper.com`).

## Features
- **Single send:** route SOL, USDC or USDT through 1-10 hops. You sign one plain payment in Phantom; refunds go back to the paying wallet.
- **Payroll batch (CSV):** up to 20 recipients in one routed transfer, still one signature.
- **Status and usage:** follow a transfer until it is delivered, watch a batch of IDs, and read `GET /api/usage`.
- **Receipts:** CSV or JSON with the transfer ID, status and Solana signature.
- **MCP endpoint (`POST /mcp`):** `hoppay_estimate_route` and `hoppay_quote_multisend`. It never signs or moves funds.

## How a payment works
1. `POST /api/transfers` creates a MultiHopper v2 transfer and returns one address, one exact amount and a 30-minute payment window.
2. The page builds a single transaction for that amount and asks your wallet to sign it.
3. MultiHopper screens the wallets, runs the hops and pays the recipient. The page polls the status every 10 seconds.

Cost: 0.5% of the delivered amount, $0.04 per screened wallet, a small network fee, and a hop fee that starts above $50. The page shows the exact total before you sign.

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
