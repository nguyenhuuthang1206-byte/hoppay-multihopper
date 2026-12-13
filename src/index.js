import {
  TOKENS,
  buildPreviewEstimate,
  callMultiHopper,
  clampArrivalSeconds,
  clampHops,
  getBaseUrl,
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
    description: "Estimate MultiHopper routed Solana transfer fees (0.50% standard tier, TRM Labs compliance).",
    inputSchema: {
      type: "object",
      properties: {
        token: { type: "string", enum: ["SOL", "USDC", "USDT"] },
        amountTokens: { type: "string" },
        hops: { type: "integer", minimum: 2, maximum: 12 },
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
        csv: { type: "string", description: "Lines of 'wallet, amount'" },
        hops: { type: "integer", minimum: 2, maximum: 12 },
      },
      required: ["token", "csv"],
    },
  },
];

async function handleEstimate(env, body, fetchImpl) {
  const token = resolveToken(body.token || body.tokenSymbol || body.tokenMint);
  if (!token) return jsonRes({ error: "Unsupported token (use SOL, USDC, or USDT)" }, 400);
  const amountRaw = toRawAmount(body.amountTokens, token.decimals);
  const hops = clampHops(body.hops, Number(env?.DEFAULT_HOPS || 5));

  if (!env?.MULTIHOPPER_API_KEY) {
    return jsonRes(buildPreviewEstimate({ token, amountTokens: body.amountTokens, hops }));
  }
  const upstream = await callMultiHopper(
    env,
    "POST",
    "/api/v1/transfers/estimate",
    {
      tokenMint: token.mint,
      amountRaw,
      tokenDecimals: token.decimals,
      hops,
    },
    fetchImpl
  );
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
  const amountRaw = toRawAmount(body.amountTokens, token.decimals);
  const hops = clampHops(body.hops, Number(env?.DEFAULT_HOPS || 5));
  const arrivalSeconds = clampArrivalSeconds(
    body.arrivalSeconds,
    Number(env?.DEFAULT_ARRIVAL_SECONDS || 180)
  );

  const payload = {
    tokenMint: token.mint,
    amountRaw,
    amountTokens: String(body.amountTokens),
    tokenDecimals: token.decimals,
    tokenSymbol: token.symbol,
    sourceOwner: body.sourceOwner.trim(),
    recipientWallet: body.recipientWallet.trim(),
    hops,
    arrivalSeconds,
    externalId: String(body.externalId || `hoppay-${Date.now()}`),
  };

  if (!env?.MULTIHOPPER_API_KEY) {
    return jsonRes(
      {
        mode: "preview_no_api_key",
        readyToExecute: false,
        validatedPayload: payload,
        estimate: buildPreviewEstimate({ token, amountTokens: body.amountTokens, hops }),
        nextStep: "Set MULTIHOPPER_API_KEY secret via `npx wrangler secret put MULTIHOPPER_API_KEY` to execute on Solana.",
      },
      200
    );
  }

  const upstream = await callMultiHopper(env, "POST", "/api/v1/transfers", payload, fetchImpl);
  return jsonRes(upstream.data || { error: upstream.error }, upstream.status);
}

async function handleMultiSend(env, body, isQuoteOnly, fetchImpl) {
  const token = resolveToken(body.token || "USDC");
  if (!token) return jsonRes({ error: "Unsupported token (use SOL, USDC, or USDT)" }, 400);
  const hops = clampHops(body.hops, 4);
  const parsed = parseCsvDestinations(body.csv);

  let totalRaw = 0n;
  const destinations = parsed.map((d) => {
    const raw = toRawAmount(d.amountTokens, token.decimals);
    totalRaw += BigInt(raw);
    return {
      recipientWallet: d.recipientWallet,
      amountRaw: raw,
      amountTokens: d.amountTokens,
    };
  });
  const totalTokens = (Number(totalRaw) / 10 ** token.decimals).toString();

  if (isQuoteOnly || !env?.MULTIHOPPER_API_KEY) {
    return jsonRes({
      mode: env?.MULTIHOPPER_API_KEY ? "quoted" : "preview_no_api_key",
      recipientCount: destinations.length,
      totalTokens,
      totalRaw: totalRaw.toString(),
      estimate: buildPreviewEstimate({ token, amountTokens: totalTokens, hops }),
      destinations,
    });
  }

  if (!isValidSolanaAddress(body.sourceOwner)) {
    return jsonRes({ error: "Valid sourceOwner Solana address is required" }, 400);
  }
  const payload = {
    tokenMint: token.mint,
    amountRaw: totalRaw.toString(),
    amountTokens: totalTokens,
    tokenDecimals: token.decimals,
    tokenSymbol: token.symbol,
    sourceOwner: body.sourceOwner.trim(),
    destinations,
    hops,
    arrivalSeconds: clampArrivalSeconds(body.arrivalSeconds, 180),
    externalId: String(body.externalId || `hoppay-batch-${Date.now()}`),
  };
  const upstream = await callMultiHopper(env, "POST", "/api/v1/transfers", payload, fetchImpl);
  return jsonRes(upstream.data || { error: upstream.error }, upstream.status);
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
        serverInfo: { name: "hoppay-multihopper", version: "1.0.0" },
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

    const prepMatch = path.match(/^\/api\/transfers\/([A-Za-z0-9_-]+)\/prepare$/);
    if (request.method === "POST" && prepMatch) {
      const upstream = await callMultiHopper(
        env,
        "POST",
        `/api/v1/transfers/${prepMatch[1]}/prepare`,
        {},
        fetchImpl
      );
      return jsonRes(upstream.data || { error: upstream.error }, upstream.status);
    }

    const confMatch = path.match(/^\/api\/transfers\/([A-Za-z0-9_-]+)\/confirm$/);
    if (request.method === "POST" && confMatch) {
      const body = await readJsonBody(request);
      const upstream = await callMultiHopper(
        env,
        "POST",
        `/api/v1/transfers/${confMatch[1]}/confirm-broadcast`,
        body,
        fetchImpl
      );
      return jsonRes(upstream.data || { error: upstream.error }, upstream.status);
    }

    const getMatch = path.match(/^\/api\/transfers\/([A-Za-z0-9_-]+)$/);
    if (request.method === "GET" && getMatch) {
      const upstream = await callMultiHopper(
        env,
        "GET",
        `/api/v1/transfers/${getMatch[1]}`,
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
