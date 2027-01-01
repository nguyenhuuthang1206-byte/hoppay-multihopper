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

export function fromRawAmount(raw, decimals) {
  const s = BigInt(raw).toString().padStart(decimals + 1, "0");
  const frac = s.slice(-decimals).replace(/0+$/, "");
  return s.slice(0, -decimals) + (frac ? "." + frac : "");
}

export function clampHops(hops, fallback = 3) {
  const n = Number.parseInt(hops ?? fallback, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(10, Math.max(1, n));
}

export function clampArrivalSeconds(sec, fallback = 180) {
  const n = Number.parseInt(sec ?? fallback, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(86400, Math.max(30, n));
}

function splitCsvLine(line) {
  const sep = line.includes("\t") ? "\t" : line.includes(";") ? ";" : ",";
  const cells = [];
  let cell = "";
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if (ch === sep && !quoted) {
      cells.push(cell.trim());
      cell = "";
    } else cell += ch;
  }
  cells.push(cell.trim());
  return cells.length === 1 ? line.replace(/"/g, "").trim().split(/\s+/) : cells;
}

// Accepts 250, 1250.5, "1,250.50" and $250. Anything ambiguous, such as 1.250,50, is refused.
function readAmount(cell) {
  const s = cell.replace(/^\$\s*/, "").replace(/\s*(USDC|USDT|SOL)$/i, "");
  if (/^\d+(\.\d+)?$/.test(s)) return s;
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) return s.replace(/,/g, "");
  return null;
}

// Rows need one Solana address and one amount, in any column order. A name column is fine.
export function parseCsvDestinations(csvText) {
  const rows = String(csvText || "")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((text, i) => ({ text: text.trim(), line: i + 1 }))
    .filter((r) => r.text && !r.text.startsWith("#"));
  if (rows.length > 1) {
    const first = splitCsvLine(rows[0].text);
    const isHeader = !first.some((c) => isValidSolanaAddress(c) || /\d/.test(c)) &&
      first.some((c) => /wallet|address|recipient/i.test(c));
    if (isHeader) rows.shift();
  }
  if (rows.length === 0) throw new Error("No destinations provided");
  if (rows.length > 20) {
    throw new Error(`${rows.length} rows found. One run supports up to 20 destinations, so split the list`);
  }
  const seen = new Map();
  return rows.map(({ text, line }) => {
    const cells = splitCsvLine(text);
    if (cells.length < 2) throw new Error(`Line ${line}: expected "wallet, amount"`);
    const wallets = cells.filter(isValidSolanaAddress);
    if (wallets.length === 0) throw new Error(`Line ${line}: invalid Solana wallet address`);
    if (wallets.length > 1) throw new Error(`Line ${line}: more than one wallet address`);
    const amounts = cells.filter((c) => c !== wallets[0]).map(readAmount).filter((v) => v !== null);
    if (amounts.length > 1) throw new Error(`Line ${line}: more than one number, keep only the amount`);
    if (amounts.length === 0 || Number(amounts[0]) <= 0) throw new Error(`Line ${line}: invalid amount`);
    if (seen.has(wallets[0])) {
      throw new Error(`Line ${line}: same wallet as line ${seen.get(wallets[0])}, merge the two rows`);
    }
    seen.set(wallets[0], line);
    return { recipientWallet: wallets[0], amountTokens: amounts[0] };
  });
}

// Orientation only. Mirrors the public v2 price list: 0.5%, a hop fee that starts above $50,
// about 7,000 lamports per route transaction and $0.04 per screened wallet.
// The exact total comes back when the transfer is created.
export function buildEstimate({ token, amountTokens, hops, destinations = 1, solPriceUsd = null, usdValue = null }) {
  const amt = Number(amountTokens);
  const feeBps = 50;
  const estimatedFeeTokens = +(amt * (feeBps / 10000)).toFixed(token.decimals);
  const networkFeeLamports = (hops + destinations + 3) * 7000;
  const screens = 1 + destinations;
  const screeningFeeLamports = solPriceUsd ? Math.round((screens * 0.04 * 1e9) / solPriceUsd) : null;
  const intermediateHops = destinations > 1 ? hops : hops - 1;
  const ramp = usdValue === null ? null : Math.min(1, Math.max(0, (usdValue - 50) / 450));
  const hopFeeLamports = ramp === null ? null : Math.round(ramp * 2000000 * intermediateHops);
  const known = screeningFeeLamports !== null && hopFeeLamports !== null;
  return {
    kind: "estimate",
    tokenSymbol: token.symbol,
    amountTokens: String(amountTokens),
    hops,
    destinations,
    percentFeeBps: feeBps,
    solPriceUsd,
    integratorShareBps: 25,
    estimatedFeeTokens,
    hopFeeLamports,
    networkFeeLamports,
    screens,
    screeningFeeLamports,
    estimatedSolFees: known ? (hopFeeLamports + networkFeeLamports + screeningFeeLamports) / 1e9 : null,
    note: "Estimate. The exact total is returned when you create the transfer, before you sign.",
  };
}

const RPC_URLS = ["https://solana-rpc.publicnode.com", "https://api.mainnet-beta.solana.com"];

export async function getLatestBlockhash(env, fetchImpl = fetch) {
  const devnet = String(env?.MULTIHOPPER_ENV || "mainnet").toLowerCase() === "devnet";
  for (const url of devnet ? ["https://api.devnet.solana.com"] : RPC_URLS) {
    try {
      const r = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getLatestBlockhash", params: [{ commitment: "confirmed" }] }),
      });
      const v = (await r.json())?.result?.value;
      if (v?.blockhash) return v;
    } catch {
      // try the next endpoint
    }
  }
  return null;
}

export async function callMultiHopper(env, method, path, body = null, fetchImpl = fetch, extraHeaders = {}) {
  const apiKey = env?.MULTIHOPPER_API_KEY;
  if (!apiKey) {
    return { ok: false, status: 503, noKey: true, error: "MULTIHOPPER_API_KEY not configured" };
  }
  const url = `${getBaseUrl(env)}${path}`;
  const headers = {
    "x-api-key": apiKey,
    Accept: "application/json",
    ...extraHeaders,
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
