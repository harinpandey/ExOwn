const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const source = readFileSync(join(__dirname, "../public/exown-sw.js"), "utf8");
function harness(network = async () => new Response("live")) {
  const listeners = new Map(), added = [], removed = [];
  const offline = new Response("public offline fallback");
  const self = { location: { origin: "https://exown.test" }, clients: { claim: async () => {} }, addEventListener: (name, callback) => listeners.set(name, callback) };
  const caches = {
    open: async () => ({ add: async request => { added.push(request.url); }, match: async () => offline.clone() }),
    keys: async () => ["exown-offline-v0", "exown-offline-v1", "firebase-messaging", "other-cache"],
    delete: async key => { removed.push(key); return true; }
  };
  class TestRequest { constructor(url) { this.url = url; } }
  vm.runInNewContext(source, { self, caches, URL, Request: TestRequest, Response, fetch: network });
  return {
    added, removed,
    lifecycle(name) { let promise; listeners.get(name)({ waitUntil: value => { promise = value; } }); return promise; },
    fetch(request) { let promise; listeners.get("fetch")({ request, respondWith: value => { promise = value; } }); return promise; }
  };
}
const nav = (path, extras = {}) => ({ url: "https://exown.test" + path, method: "GET", mode: "navigate", ...extras });

test("install caches only the public offline document", async () => {
  const h = harness(); await h.lifecycle("install");
  assert.deepEqual(h.added, ["/exown-offline.html"]);
});

test("activation removes only outdated ExOwn offline caches", async () => {
  const h = harness(); await h.lifecycle("activate");
  assert.deepEqual(h.removed, ["exown-offline-v0"]);
});

test("online navigation returns fresh network response, not cached user data", async () => {
  const h = harness(); const result = await h.fetch(nav("/chat"));
  assert.equal(await result.text(), "live"); assert.deepEqual(h.added, []);
});

test("offline navigation shows generic fallback without caching account pages", async () => {
  const h = harness(async () => { throw new Error("offline"); });
  const result = await h.fetch(nav("/profile"));
  assert.equal(await result.text(), "public offline fallback"); assert.deepEqual(h.added, []);
});

test("worker never intercepts API calls, assets, cross-origin requests or writes", () => {
  const h = harness();
  for (const request of [nav("/api/v1/me"), nav("/_next/data"), nav("/sell", { method: "POST" }), nav("/photo.webp", { mode: "cors" }), nav("/", { url: "https://other.test/" })]) {
    assert.equal(h.fetch(request), undefined);
  }
});
