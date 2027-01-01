import {
  TOKENS,
  buildEstimate,
  callMultiHopper,
  clampArrivalSeconds,
  clampHops,
  fromRawAmount,
  getBaseUrl,
  getLatestBlockhash,
  isValidSolanaAddress,
  parseCsvDestinations,
  resolveToken,
  toRawAmount,
} from "./multihopper.js";
import { renderAppHtml } from "./ui.js";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function jsonRes(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS },
  });
}

async function readJsonBody(request, maxBytes = 65536) {
  const text = await request.text();
  if (text.length > maxBytes) {
    throw new Error("Request body exceeds 64KB limit");
  }
  if (!text.trim()) return {};
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("JSON body must be an object");
  }
  return parsed;
}

const MCP_TOOLS = [
  {
    name: "hoppay_estimate_route",
    description: "Estimate MultiHopper routed Solana transfer fees (0.5% of the amount plus SOL fees).",
    inputSchema: {
      type: "object",
      properties: {
        token: { type: "string", enum: ["SOL", "USDC", "USDT"] },
        amountTokens: { type: "string" },
        hops: { type: "integer", minimum: 1, maximum: 10 },
      },
      required: ["token", "amountTokens"],
    },
  },
  {
    name: "hoppay_quote_multisend",
    description: "Validate up to 20 Solana recipients (CSV) and quote a MultiHopper Multi-Send batch.",
    inputSchema: {
      type: "object",
      properties: {
        token: { type: "string", enum: ["SOL", "USDC", "USDT"] },
        csv: { type: "string", description: "Rows with one wallet and one amount, up to 20" },
        hops: { type: "integer", minimum: 1, maximum: 10 },
      },
      required: ["token", "csv"],
    },
  },
];

async function priceEstimate(env, token, amountTokens, hops, destinations, fetchImpl) {
  const base = { token, amountTokens, hops, destinations };
  if (!env?.MULTIHOPPER_API_KEY) return buildEstimate(base);
  // The v1 estimate has no side effects and carries the live USD value; v2 has no quote endpoint.
  const usd = async (t, amount) => {
    const r = await callMultiHopper(env, "POST", "/api/v1/transfers/estimate", {
      tokenMint: t.mint,
      amountRaw: toRawAmount(amount, t.decimals),
      tokenDecimals: t.decimals,
      hops: 3,
    }, fetchImpl);
    return Number(r.data?.usdEquivalent) || null;
  };
  const solPriceUsd = await usd(TOKENS.SOL, "1");
  const usdValue = token.symbol === "SOL"
    ? (solPriceUsd ? solPriceUsd * Number(amountTokens) : null)
    : await usd(token, amountTokens);
  return buildEstimate({ ...base, solPriceUsd, usdValue });
}

async function handleEstimate(env, body, fetchImpl) {
  const token = resolveToken(body.token || body.tokenSymbol || body.tokenMint);
  if (!token) return jsonRes({ error: "Unsupported token (use SOL, USDC, or USDT)" }, 400);
  toRawAmount(body.amountTokens, token.decimals);
  const hops = clampHops(body.hops, Number(env?.DEFAULT_HOPS || 3));
  return jsonRes(await priceEstimate(env, token, String(body.amountTokens).trim(), hops, 1, fetchImpl));
}

// MultiHopper v2: the response names one address and one exact amount; the payer signs a plain transfer.
async function createV2(env, { token, payer, amountRaw, target, hops, arrivalSeconds, referenceId }, fetchImpl) {
  const payload = {
    payer,
    refundAddress: payer,
    amount: amountRaw,
    ...target,
    hopCount: hops,
    arrivalTime: new Date(Date.now() + arrivalSeconds * 1000).toISOString(),
    referenceId,
  };
  if (token.symbol !== "SOL") payload.tokenMint = token.mint;
  if (!env?.MULTIHOPPER_API_KEY) {
    return jsonRes({ mode: "preview_no_api_key", readyToExecute: false, validatedPayload: payload });
  }
  const upstream = await callMultiHopper(env, "POST", "/api/v2/solana/transfers", payload, fetchImpl, {
    "Idempotency-Key": referenceId,
  });
  return jsonRes(upstream.data || { error: upstream.error }, upstream.status);
}

async function handleCreateTransfer(env, body, fetchImpl) {
  const token = resolveToken(body.token || body.tokenSymbol || body.tokenMint);
  if (!token) return jsonRes({ error: "Unsupported token (use SOL, USDC, or USDT)" }, 400);
  if (!isValidSolanaAddress(body.sourceOwner)) {
    return jsonRes({ error: "Valid sourceOwner Solana address is required" }, 400);
  }
  if (!isValidSolanaAddress(body.recipientWallet)) {
    return jsonRes({ error: "Valid recipientWallet Solana address is required" }, 400);
  }
  return createV2(env, {
    token,
    payer: body.sourceOwner.trim(),
    amountRaw: toRawAmount(body.amountTokens, token.decimals),
    target: { destination: body.recipientWallet.trim() },
    hops: clampHops(body.hops, Number(env?.DEFAULT_HOPS || 3)),
    arrivalSeconds: clampArrivalSeconds(body.arrivalSeconds, Number(env?.DEFAULT_ARRIVAL_SECONDS || 600)),
    referenceId: String(body.externalId || `hoppay-${crypto.randomUUID()}`).slice(0, 128),
  }, fetchImpl);
}

async function handleMultiSend(env, body, isQuoteOnly, fetchImpl) {
  const token = resolveToken(body.token || "USDC");
  if (!token) return jsonRes({ error: "Unsupported token (use SOL, USDC, or USDT)" }, 400);
  const hops = clampHops(body.hops, 3);
  let totalRaw = 0n;
  const destinations = parseCsvDestinations(body.csv).map((d) => {
    const amount = toRawAmount(d.amountTokens, token.decimals);
    totalRaw += BigInt(amount);
    return { address: d.recipientWallet, amount };
  });
  const totalTokens = fromRawAmount(totalRaw, token.decimals);

  if (isQuoteOnly) {
    return jsonRes({
      recipientCount: destinations.length,
      totalTokens,
      estimate: await priceEstimate(env, token, totalTokens, hops, destinations.length, fetchImpl),
      destinations,
    });
  }
  if (!isValidSolanaAddress(body.sourceOwner)) {
    return jsonRes({ error: "Valid sourceOwner Solana address is required" }, 400);
  }
  return createV2(env, {
    token,
    payer: body.sourceOwner.trim(),
    amountRaw: totalRaw.toString(),
    target: { destinations },
    hops,
    arrivalSeconds: clampArrivalSeconds(body.arrivalSeconds, 600),
    referenceId: String(body.externalId || `hoppay-batch-${crypto.randomUUID()}`).slice(0, 128),
  }, fetchImpl);
}

async function handleMcp(env, body, fetchImpl) {
  const id = body.id ?? null;
  if (body.method === "initialize") {
    return jsonRes({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-03-26",
        capabilities: { tools: {} },
        serverInfo: { name: "hoppay-multihopper", version: "1.3.0" },
      },
    });
  }
  if (body.method === "tools/list") {
    return jsonRes({ jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } });
  }
  if (body.method === "tools/call") {
    const name = body.params?.name;
    const args = body.params?.arguments || {};
    let resObj;
    if (name === "hoppay_estimate_route") {
      const r = await handleEstimate(env, args, fetchImpl);
      resObj = await r.json();
    } else if (name === "hoppay_quote_multisend") {
      const r = await handleMultiSend(env, args, true, fetchImpl);
      resObj = await r.json();
    } else {
      return jsonRes({ jsonrpc: "2.0", id, error: { code: -32601, message: "Unknown tool" } }, 404);
    }
    return jsonRes({
      jsonrpc: "2.0",
      id,
      result: { content: [{ type: "text", text: JSON.stringify(resObj, null, 2) }] },
    });
  }
  return jsonRes({ jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found" } }, 404);
}

export async function handleRequest(request, env, fetchImpl = fetch) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS });
  }
  const url = new URL(request.url);
  const path = url.pathname;

  try {
    if (request.method === "GET" && path === "/") {
      const html = renderAppHtml({
        envMode: env?.MULTIHOPPER_ENV || "mainnet",
        hasApiKey: Boolean(env?.MULTIHOPPER_API_KEY),
      });
      return new Response(html, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    if (request.method === "GET" && path === "/health") {
      return jsonRes({
        ok: true,
        service: "hoppay-multihopper",
        env: env?.MULTIHOPPER_ENV || "mainnet",
        upstream: getBaseUrl(env),
        apiKeyConfigured: Boolean(env?.MULTIHOPPER_API_KEY),
        supportedTokens: Object.keys(TOKENS),
      });
    }

    if (request.method === "POST" && path === "/api/estimate") {
      const body = await readJsonBody(request);
      return await handleEstimate(env, body, fetchImpl);
    }

    if (request.method === "POST" && path === "/api/transfers") {
      const body = await readJsonBody(request);
      return await handleCreateTransfer(env, body, fetchImpl);
    }

    if (request.method === "POST" && path === "/api/multisend/quote") {
      const body = await readJsonBody(request);
      return await handleMultiSend(env, body, true, fetchImpl);
    }

    if (request.method === "POST" && path === "/api/multisend") {
      const body = await readJsonBody(request);
      return await handleMultiSend(env, body, false, fetchImpl);
    }

    if (request.method === "GET" && path === "/api/blockhash") {
      const v = await getLatestBlockhash(env, fetchImpl);
      return v ? jsonRes(v) : jsonRes({ error: "Solana RPC unavailable, retry shortly" }, 503);
    }

    const getMatch = path.match(/^\/api\/transfers\/([A-Za-z0-9_-]+)$/);
    if (request.method === "GET" && getMatch) {
      const upstream = await callMultiHopper(
        env,
        "GET",
        /^[0-9a-f]{64}$/i.test(getMatch[1])
          ? `/api/v2/solana/transfers/${getMatch[1]}`
          : `/api/v1/transfers/${getMatch[1]}`,
        null,
        fetchImpl
      );
      return jsonRes(upstream.data || { error: upstream.error }, upstream.status);
    }

    if (request.method === "GET" && path === "/api/usage") {
      if (!env?.MULTIHOPPER_API_KEY) {
        return jsonRes({
          mode: "preview_no_api_key",
          totalVolumeUsd: 0,
          integratorRevenueShareBps: 25,
          note: "Configure MULTIHOPPER_API_KEY to query live MultiHopper partner usage & fee share.",
        });
      }
      const upstream = await callMultiHopper(env, "GET", "/api/v1/usage", null, fetchImpl);
      return jsonRes(upstream.data || { error: upstream.error }, upstream.status);
    }

    if (request.method === "POST" && path === "/mcp") {
      const body = await readJsonBody(request);
      return await handleMcp(env, body, fetchImpl);
    }

    return jsonRes({ error: "Not found" }, 404);
  } catch (err) {
    return jsonRes({ error: err?.message || "Invalid request" }, 400);
  }
}

export default {
  fetch(request, env) {
    return handleRequest(request, env);
  },
};
