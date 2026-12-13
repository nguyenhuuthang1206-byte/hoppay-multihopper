// MultiHopper REST API client & validation utilities (Solana mainnet / devnet)

export const TOKENS = {
  SOL: {
    symbol: "SOL",
    name: "Solana",
    mint: "So11111111111111111111111111111111111111112",
    decimals: 9,
  },
  USDC: {
    symbol: "USDC",
    name: "USD Coin",
    mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    decimals: 6,
  },
  USDT: {
    symbol: "USDT",
    name: "Tether USD",
    mint: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
    decimals: 6,
  },
};

const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function isValidSolanaAddress(addr) {
  return typeof addr === "string" && BASE58_RE.test(addr.trim());
}

export function getBaseUrl(env) {
  const mode = String(env?.MULTIHOPPER_ENV || "mainnet").toLowerCase();
  return mode === "devnet"
    ? "https://devnet.multihopper.com"
    : "https://multihopper.com";
}

export function resolveToken(symbolOrMint) {
  if (!symbolOrMint) return TOKENS.USDC;
  const upper = String(symbolOrMint).trim().toUpperCase();
  if (TOKENS[upper]) return TOKENS[upper];
  for (const t of Object.values(TOKENS)) {
    if (t.mint === String(symbolOrMint).trim()) return t;
  }
  return null;
}

export function toRawAmount(amountStr, decimals) {
  const s = String(amountStr ?? "").trim();
  if (!/^\d+(\.\d+)?$/.test(s)) {
    throw new Error("Invalid numeric amount");
  }
  const [whole, frac = ""] = s.split(".");
  if (frac.length > decimals) {
    throw new Error(`Too many decimal places (max ${decimals})`);
  }
  const padded = (frac + "0".repeat(decimals)).slice(0, decimals);
  const raw = BigInt(whole) * 10n ** BigInt(decimals) + BigInt(padded || "0");
  if (raw <= 0n) throw new Error("Amount must be greater than zero");
  return raw.toString();
}

export function clampHops(hops, fallback = 5) {
  const n = Number.parseInt(hops ?? fallback, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(12, Math.max(2, n));
}

export function clampArrivalSeconds(sec, fallback = 180) {
  const n = Number.parseInt(sec ?? fallback, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(86400, Math.max(30, n));
}

export function parseCsvDestinations(csvText) {
  const lines = String(csvText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
  if (lines.length === 0) throw new Error("No destinations provided");
  if (lines.length > 20) throw new Error("MultiHopper supports up to 20 destinations per transfer");
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(/[,\s]+/).filter(Boolean);
    if (parts.length < 2) {
      throw new Error(`Line ${i + 1}: expected "wallet, amount"`);
    }
    const [wallet, amount] = parts;
    if (!isValidSolanaAddress(wallet)) {
      throw new Error(`Line ${i + 1}: invalid Solana wallet address`);
    }
    if (!/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
      throw new Error(`Line ${i + 1}: invalid amount`);
    }
    out.push({ recipientWallet: wallet, amountTokens: amount });
  }
  return out;
}

export function buildPreviewEstimate({ token, amountTokens, hops }) {
  const amt = Number(amountTokens);
  const feeBps = 50; // 0.50% standard tier (0.25% integrator + 0.25% protocol)
  const feeTokens = +(amt * (feeBps / 10000)).toFixed(token.decimals > 6 ? 6 : token.decimals);
  const flatLamports = hops * 6000;
  return {
    mode: "preview_no_api_key",
    tier: "standard",
    tokenSymbol: token.symbol,
    tokenMint: token.mint,
    amountTokens: String(amountTokens),
    hops,
    percentFeeBps: feeBps,
    integratorShareBps: 25,
    estimatedFeeTokens: feeTokens,
    totalFlatFeeLamports: flatLamports,
    compliance: "TRM Labs screening enabled on live routes",
    note: "Attach MULTIHOPPER_API_KEY secret to execute live routed transactions on Solana.",
  };
}

export async function callMultiHopper(env, method, path, body = null, fetchImpl = fetch) {
  const apiKey = env?.MULTIHOPPER_API_KEY;
  if (!apiKey) {
    return { ok: false, status: 503, noKey: true, error: "MULTIHOPPER_API_KEY not configured" };
  }
  const url = `${getBaseUrl(env)}${path}`;
  const headers = {
    "x-api-key": apiKey,
    Accept: "application/json",
  };
  const init = { method, headers };
  if (body !== null) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  const res = await fetchImpl(url, init);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text.slice(0, 500) };
  }
  return { ok: res.ok, status: res.status, data: json };
}
