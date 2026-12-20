import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest } from "../src/index.js";

async function loadScript(fetchImpl) {
  const html = await (await handleRequest(new Request("https://hoppay.test/"), {})).text();
  const src = html.split("<script>")[1].split("</script>")[0];
  const els = new Map();
  const get = (id) => {
    if (!els.has(id)) els.set(id, { value: "", textContent: "", classList: { add() {} } });
    return els.get(id);
  };
  const api = new Function("document", "fetch", "setTimeout",
    src + "; return { parseWatchIds, startWatch };"
  )({ getElementById: get }, fetchImpl, (fn) => fn());
  return { ...api, get };
}

test("watch list is de-duplicated and capped at 20", async () => {
  const { parseWatchIds } = await loadScript();
  assert.deepEqual(parseWatchIds("a, b\nb  c"), ["a", "b", "c"]);
  assert.equal(parseWatchIds(Array.from({ length: 25 }, (_, i) => "t" + i).join("\n")).length, 20);
});

test("polling stops querying finished transfers and ends when all are final", async () => {
  const calls = {};
  const app = await loadScript(async (url) => {
    const id = url.split("/").pop();
    calls[id] = (calls[id] || 0) + 1;
    const status = id === "fast" || calls[id] >= 3 ? "completed" : "processing";
    return { ok: true, status: 200, json: async () => ({ status }) };
  });
  app.get("w-ids").value = "fast\nslow";
  await app.startWatch();
  assert.deepEqual(calls, { fast: 1, slow: 3 });
  assert.match(app.get("out-watch").textContent, /2\/2 finished/);
});

test("served page script parses", async () => {
  await loadScript(async () => ({}));
});
