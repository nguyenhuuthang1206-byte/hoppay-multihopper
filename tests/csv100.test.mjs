import test from "node:test";
import assert from "node:assert/strict";
import { parseCsvDestinations } from "../src/multihopper.js";

// 100 simulated payers (scripts, not people) each paste a list the way a spreadsheet might export it.
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
let seed = 7;
const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
const wallet = () => Array.from({ length: 44 }, () => B58[rnd(58)]).join("");
const list = (n) => Array.from({ length: n }, () => ({ w: wallet(), a: (rnd(90000) + 100) / 100 }));
const group = (a) => a.toLocaleString("en-US", { minimumFractionDigits: 2 });

const good = [
  (r) => r.map((x) => `${x.w}, ${x.a}`).join("\n"),
  (r) => "wallet,amount\r\n" + r.map((x) => `${x.w},${x.a}`).join("\r\n"),
  (r) => "\uFEFFName,Wallet address,Amount\n" + r.map((x, i) => `Person ${String.fromCharCode(65 + i)},${x.w},${x.a}`).join("\n"),
  (r) => "Recipient\tUSDC\n" + r.map((x) => `${x.w}\t$${x.a}`).join("\n"),
  (r) => r.map((x) => `${x.a};${x.w}`).join("\n") + "\n\n",
  (r) => 'address,total\n' + r.map((x) => `"${x.w}","${group(x.a * 10)}"`).join("\n"),
  (r) => r.map((x) => `${x.w} ${x.a} `).join("\n"),
];
const bad = [
  [(r) => r.map((x) => `${x.w.slice(0, 20)},${x.a}`).join("\n"), /Line 1: invalid Solana wallet/],
  [(r) => r.map((x) => `${x.w},"1.250,50"`).join("\n"), /Line 1: invalid amount/],
  [(r) => r.map((x) => `3,${x.w},${x.a}`).join("\n"), /more than one number/],
  [(r) => `${r[0].w},5\n${r[0].w},6`, /Line 2: same wallet as line 1/],
  [() => list(23).map((x) => `${x.w},1`).join("\n"), /23 rows found/],
  [(r) => r.map((x) => `${x.w},0`).join("\n"), /invalid amount/],
];

test("70 simulated spreadsheets are read with the right totals", () => {
  for (let i = 0; i < 70; i++) {
    const k = i % good.length;
    const rows = list(1 + rnd(20));
    const out = parseCsvDestinations(good[k](rows));
    assert.equal(out.length, rows.length);
    rows.forEach((x, j) => {
      assert.equal(out[j].recipientWallet, x.w);
      assert.ok(Math.abs(Number(out[j].amountTokens) - (k === 5 ? x.a * 10 : x.a)) < 0.006, `style ${k}`);
    });
  }
});

test("30 simulated mistakes are refused with a line number or a reason", () => {
  for (let i = 0; i < 30; i++) {
    const [make, want] = bad[i % bad.length];
    assert.throws(() => parseCsvDestinations(make(list(1 + rnd(20)))), want);
  }
});
