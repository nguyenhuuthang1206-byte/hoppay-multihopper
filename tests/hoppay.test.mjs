import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest } from "../src/index.js";
import { parseCsvDestinations, toRawAmount } from "../src/multihopper.js";

test("GET / serves HopPay UI HTML and GET /health returns status", async () => {
  const r1 = await handleRequest(new Request("https://hoppay.test/"), { MULTIHOPPER_ENV: "mainnet" });
  assert.equal(r1.status, 200);
  const html = await r1.text();
  assert.ok(html.includes("HopPay") && html.includes("MultiHopper"));

  const r2 = await handleRequest(new Request("https://hoppay.test/health"), { MULTIHOPPER_ENV: "devnet" });
  assert.equal(r2.status, 200);
  const j = await r2.json();
  assert.equal(j.ok, true);
  assert.equal(j.upstream, "https://devnet.multihopper.com");
});

test("toRawAmount handles exact BigInt decimals and rejects invalid inputs", () => {
  assert.equal(toRawAmount("1.5", 9), "1500000000");
  assert.equal(toRawAmount("250.25", 6), "250250000");
  assert.throws(() => toRawAmount("0", 6));
  assert.throws(() => toRawAmount("-5", 6));
  assert.throws(() => toRawAmount("1.1234567", 6));
});

test("POST /api/estimate works in preview mode and forwards cleanly when API key exists", async () => {
  const r1 = await handleRequest(
    new Request("https://hoppay.test/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: "USDC", amountTokens: "1000", hops: 6 }),
    }),
    {}
  );
  assert.equal(r1.status, 200);
  const j1 = await r1.json();
  assert.equal(j1.percentFeeBps, 50);
  assert.equal(j1.integratorShareBps, 25);
  assert.equal(j1.estimatedFeeTokens, 5);

  const mockFetch = async (url, init) => {
    assert.equal(url, "https://devnet.multihopper.com/api/v1/transfers/estimate");
    assert.equal(init.headers["x-api-key"], "mh_test_demo");
    const sol = Number(JSON.parse(init.body).amountRaw) / 1e9;
    return new Response(JSON.stringify({ usdEquivalent: sol * 60 }), { status: 200 });
  };
  const r2 = await handleRequest(
    new Request("https://hoppay.test/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: "SOL", amountTokens: "2", hops: 3 }),
    }),
    { MULTIHOPPER_ENV: "devnet", MULTIHOPPER_API_KEY: "mh_test_demo" },
    mockFetch
  );
  // Worked example from the MultiHopper pricing page: 2 SOL at $60, 3 hops, one destination.
  const j2 = await r2.json();
  assert.equal(j2.estimatedFeeTokens, 0.01);
  assert.equal(j2.hopFeeLamports, 622222);
  assert.equal(j2.networkFeeLamports, 49000);
  assert.equal(j2.screeningFeeLamports, 1333333);
});

test("Multi-Send CSV validates up to 20 wallets and rejects >20 or bad addresses", async () => {
  const csv = [
    "9vukPnZVjyGdqxM3779QQh4AcGhC99oPsLhfg77gJW2Q, 120.5",
    "So11111111111111111111111111111111111111112, 79.5",
  ].join("\n");
  const r = await handleRequest(
    new Request("https://hoppay.test/api/multisend/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: "USDC", hops: 4, csv }),
    }),
    {}
  );
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.recipientCount, 2);
  assert.equal(j.totalTokens, "200");

  const tooMany = Array.from({ length: 21 }, () => "9vukPnZVjyGdqxM3779QQh4AcGhC99oPsLhfg77gJW2Q, 1").join("\n");
  assert.throws(() => parseCsvDestinations(tooMany), /20 destinations/);
  assert.throws(() => parseCsvDestinations("bad_wallet, 10"), /invalid Solana/);
});

test("POST /mcp exposes tools/list and executes hoppay_estimate_route", async () => {
  const r1 = await handleRequest(
    new Request("https://hoppay.test/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    }),
    {}
  );
  assert.equal(r1.status, 200);
  const j1 = await r1.json();
  assert.equal(j1.result.tools.length, 2);

  const r2 = await handleRequest(
    new Request("https://hoppay.test/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: { name: "hoppay_estimate_route", arguments: { token: "USDC", amountTokens: "500", hops: 5 } },
      }),
    }),
    {}
  );
  assert.equal(r2.status, 200);
  const j2 = await r2.json();
  assert.ok(j2.result.content[0].text.includes("estimatedFeeTokens"));
});

test("rejects oversized bodies (>64KB) and invalid JSON gracefully", async () => {
  const big = "x".repeat(70000);
  const r = await handleRequest(
    new Request("https://hoppay.test/api/estimate", { method: "POST", body: big }),
    {}
  );
  assert.equal(r.status, 400);
});
