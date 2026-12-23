import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest } from "../src/index.js";

const ENV = { MULTIHOPPER_ENV: "mainnet", MULTIHOPPER_API_KEY: "k" };
const A = "9vukPnZVjyGdqxM3779QQh4AcGhC99oPsLhfg77gJW2Q";
const B = "So11111111111111111111111111111111111111112";
const post = (path, body, fetchImpl) => handleRequest(
  new Request("https://hoppay.test" + path, { method: "POST", body: JSON.stringify(body) }), ENV, fetchImpl);

function capture() {
  const seen = {};
  return { seen, fetchImpl: async (url, init) => {
    Object.assign(seen, { url, headers: init.headers, body: init.body && JSON.parse(init.body) });
    return new Response(JSON.stringify({ status: "awaiting_payment" }), { status: 201 });
  } };
}

test("single transfer uses the v2 one-payment API and refunds to the payer", async () => {
  const { seen, fetchImpl } = capture();
  const r = await post("/api/transfers",
    { token: "SOL", amountTokens: "0.001", sourceOwner: A, recipientWallet: B, hops: 2, arrivalSeconds: 60 }, fetchImpl);
  assert.equal(r.status, 201);
  assert.equal(seen.url, "https://multihopper.com/api/v2/solana/transfers");
  assert.equal(seen.body.amount, "1000000");
  assert.equal(seen.body.destination, B);
  assert.equal(seen.body.hopCount, 2);
  assert.equal(seen.body.payer, A);
  assert.equal(seen.body.refundAddress, A);
  assert.equal(seen.body.tokenMint, undefined);
  assert.equal(seen.headers["Idempotency-Key"], seen.body.referenceId);
});

test("batch destinations use the v2 shape and add up to the amount", async () => {
  const { seen, fetchImpl } = capture();
  await post("/api/multisend", { token: "USDC", sourceOwner: A, csv: `${A}, 1.25\n${B}, 0.75` }, fetchImpl);
  assert.deepEqual(seen.body.destinations, [{ address: A, amount: "1250000" }, { address: B, amount: "750000" }]);
  assert.equal(seen.body.amount, "2000000");
  assert.ok(seen.body.tokenMint.startsWith("EPj"));
});

test("a transfer needs the payer's wallet", async () => {
  const r = await post("/api/transfers", { token: "SOL", amountTokens: "1", recipientWallet: B }, async () => assert.fail());
  assert.equal(r.status, 400);
});

test("status lookups pick the API version from the ID", async () => {
  for (const [id, path] of [["a".repeat(64), "/api/v2/solana/transfers/"], ["42", "/api/v1/transfers/"]]) {
    const { seen, fetchImpl } = capture();
    await handleRequest(new Request("https://hoppay.test/api/transfers/" + id), ENV, fetchImpl);
    assert.equal(seen.url, "https://multihopper.com" + path + id);
  }
});

test("blockhash falls back to the second RPC endpoint", async () => {
  let n = 0;
  const r = await handleRequest(new Request("https://hoppay.test/api/blockhash"), ENV, async () => {
    if (n++ === 0) throw new Error("down");
    return new Response(JSON.stringify({ result: { value: { blockhash: "abc" } } }));
  });
  assert.equal((await r.json()).blockhash, "abc");
});

test("sign button payload: one SOL transfer of the exact quoted amount", async () => {
  const html = await (await handleRequest(new Request("https://hoppay.test/"), {})).text();
  const src = html.split("<script>")[1].split("</script>")[0];
  const { buildPaymentTx } = new Function("document", src + "; return { buildPaymentTx };")({});
  const added = [];
  const web3 = {
    PublicKey: class { constructor(v) { this.v = v; } },
    Transaction: class { constructor(o) { Object.assign(this, o); } add(i) { added.push(i); return this; } },
    SystemProgram: { transfer: (o) => o },
  };
  const tx = buildPaymentTx(web3, { tokenMint: null, payment: { address: B, amount: "1234567" } }, A, "hash");
  assert.equal(tx.recentBlockhash, "hash");
  assert.equal(tx.feePayer.v, A);
  assert.equal(added.length, 1);
  assert.equal(added[0].lamports, 1234567n);
  assert.equal(added[0].toPubkey.v, B);
});
