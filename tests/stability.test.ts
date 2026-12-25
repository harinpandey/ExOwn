import { test } from "node:test";
import assert from "node:assert/strict";
import { createBoundedCache } from "../src/lib/bounded-cache";
import { boundedInteger, normalizeSearchParams, searchPrice } from "../src/lib/search-params";
import { createWishlistBatcher } from "../src/lib/wishlist-batch";
import { createHmac } from "node:crypto";
import { CHAT_PAGE_SIZE, cursorForMessage, parseChatCursor, splitChatPage, mergeChatPage } from "../src/lib/chat-pagination";
import { verifiedEmail, isVerifiedConfiguredAdmin } from "../src/lib/auth-policy";
import { validPaymentSignature, matchesCapturedPayment, canRecordCapture } from "../src/lib/payment-verification";
import { createRefreshQueue } from "../src/lib/refresh-queue";
import { isAuthorizedCron } from "../src/lib/cron-auth";

test("polling never overlaps; explicit refresh queues one trailing run", async () => {
  let runs = 0;
  let concurrent = 0;
  let peak = 0;
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const queue = createRefreshQueue(async () => {
    runs++;
    concurrent++;
    peak = Math.max(peak, concurrent);
    if (runs === 1) await gate;
    concurrent--;
  });
  const first = queue.poll();
  await Promise.resolve();
  for (let i = 0; i < 50; i++) void queue.poll();
  void queue.refresh();
  void queue.refresh();
  release();
  await first;
  assert.equal(runs, 2);
  assert.equal(peak, 1);
  queue.stop();
});

test("cleanup invalidates running work and discards queued refresh", async () => {
  let runs = 0;
  let applied = 0;
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const queue = createRefreshQueue(async current => {
    runs++;
    await gate;
    if (current()) applied++;
  });
  const first = queue.poll();
  await Promise.resolve();
  void queue.refresh();
  queue.stop();
  release();
  await first;
  await queue.poll();
  assert.equal(runs, 1);
  assert.equal(applied, 0);
});

test("queue recovers after a failed task", async () => {
  let runs = 0;
  const queue = createRefreshQueue(async () => {
    if (++runs === 1) throw new Error("network");
  });
  await assert.rejects(queue.poll(), /network/);
  await queue.poll();
  assert.equal(runs, 2);
});

test("cron authentication fails closed and supports Vercel bearer header", () => {
  assert.equal(isAuthorizedCron(new Headers(), undefined), false);
  assert.equal(isAuthorizedCron(new Headers(), "secret"), false);
  assert.equal(isAuthorizedCron(new Headers({ authorization: "Bearer wrong" }), "secret"), false);
  assert.equal(isAuthorizedCron(new Headers({ authorization: "Bearer secret" }), "secret"), true);
  assert.equal(isAuthorizedCron(new Headers({ "x-cron-secret": "secret" }), "secret"), true);
});

test("unverified identities cannot link accounts or qualify for configured admin", () => {
  assert.equal(verifiedEmail({ email: "student@example.test" }), null);
  assert.equal(verifiedEmail({ email: "student@example.test", emailVerified: false }), null);
  assert.equal(verifiedEmail({ email: " Student@Example.Test ", emailVerified: true }), "student@example.test");
  assert.equal(isVerifiedConfiguredAdmin({ email: "admin@example.test", emailVerified: false }, "admin@example.test"), false);
  assert.equal(isVerifiedConfiguredAdmin({ email: "ADMIN@example.test", emailVerified: true }, "admin@example.test"), true);
  assert.equal(isVerifiedConfiguredAdmin({ emailVerified: true }, ","), false);
});

test("payment signature verification rejects missing secret and invalid input", () => {
  const payload = "order_test|pay_test";
  const secret = "test-only-key";
  const signature = createHmac("sha256", secret).update(payload).digest("hex");
  assert.equal(validPaymentSignature(payload, signature, undefined), false);
  assert.equal(validPaymentSignature(payload, "not-a-signature", secret), false);
  assert.equal(validPaymentSignature(payload, signature, secret), true);
  assert.equal(validPaymentSignature(payload + "changed", signature, secret), false);
});

test("captured payments must match amount, currency, order and payment identity", () => {
  const expected = { orderId: "order_test", paymentId: "pay_test", amount: 499, currency: "INR" };
  const captured = { id: "pay_test", order_id: "order_test", status: "captured", amount: 49900, currency: "INR" };
  assert.equal(matchesCapturedPayment(captured, expected), true);
  for (const invalid of [{ status: "authorized" }, { amount: 100 }, { currency: "USD" }, { order_id: "other" }, { id: "other" }]) {
    assert.equal(matchesCapturedPayment({ ...captured, ...invalid }, expected), false);
  }
});

test("terminal or mismatched transactions cannot be captured again", () => {
  assert.equal(canRecordCapture("PENDING", null, "pay_test"), true);
  assert.equal(canRecordCapture("FAILED", null, "pay_test"), true);
  assert.equal(canRecordCapture("SUCCESS", "pay_test", "pay_test"), false);
  assert.equal(canRecordCapture("REFUNDED", "pay_test", "pay_test"), false);
  assert.equal(canRecordCapture("PENDING", "different", "pay_test"), false);
});

test("chat pages are bounded and preserve chronological order in both directions", () => {
  const ascending = Array.from({ length: CHAT_PAGE_SIZE + 1 }, (_, i) => i);
  const descending = [...ascending].reverse();
  const latest = splitChatPage(descending, "latest");
  assert.equal(latest.hasMore, true);
  assert.deepEqual(latest.messages, ascending.slice(1));
  const older = splitChatPage([3, 2, 1], "before");
  assert.deepEqual(older.messages, [1, 2, 3]);
  assert.equal(older.hasMore, false);
  const newer = splitChatPage(ascending, "after");
  assert.deepEqual(newer.messages, ascending.slice(0, CHAT_PAGE_SIZE));
  assert.equal(newer.hasMore, true);
});

test("incremental chat pages deduplicate and empty polls preserve references", () => {
  const current = [{ id: "b" }, { id: "c" }];
  assert.equal(mergeChatPage(current, [], "after"), current);
  assert.equal(mergeChatPage(current, [{ id: "c" }], "after"), current);
  const older = mergeChatPage(current, [{ id: "a" }, { id: "b" }], "before");
  assert.deepEqual(older.map(message => message.id), ["a", "b", "c"]);
  const newer = mergeChatPage(older, [{ id: "c" }, { id: "d" }, { id: "d" }], "after");
  assert.deepEqual(newer.map(message => message.id), ["a", "b", "c", "d"]);
});

test("chat cursor validates both stable ordering fields", () => {
  const date = new Date("2026-01-01T00:00:00Z");
  const cursor = cursorForMessage({ id: "message-1", createdAt: date });
  assert.deepEqual(parseChatCursor(cursor), { id: "message-1", createdAt: date });
  assert.throws(() => parseChatCursor({ id: "message-1", createdAt: "invalid" }));
  assert.throws(() => parseChatCursor({ id: "", createdAt: date.toISOString() }));
  assert.throws(() => parseChatCursor(null));
});

test("cache deduplicates concurrent loads, expires and evicts old entries", async () => {
  let now = 0;
  let runs = 0;
  const cache = createBoundedCache(2, 4, () => now);
  const load = async () => ++runs;
  assert.deepEqual(await Promise.all([cache.get("a", 1, load), cache.get("a", 1, load)]), [1, 1]);
  now = 1001;
  assert.equal(await cache.get("a", 1, load), 2);
  await cache.get("b", 1, load);
  await cache.get("c", 1, load);
  assert.equal(cache.size(), 2);
  assert.equal(await cache.get("a", 1, load), 5);
});

test("invalidated in-flight cache loads cannot restore stale data", async () => {
  const cache = createBoundedCache();
  let release!: (value: string) => void;
  const first = cache.get("search:a", 30, () => new Promise<string>(resolve => { release = resolve; }));
  await Promise.resolve();
  cache.invalidate("search:");
  assert.equal(await cache.get("search:a", 30, async () => "new"), "new");
  release("old");
  assert.equal(await first, "old");
  assert.equal(await cache.get("search:a", 30, async () => "unexpected"), "new");
});

test("failed cache producers can be retried", async () => {
  const cache = createBoundedCache();
  await assert.rejects(cache.get("x", 1, async () => { throw new Error("network"); }));
  assert.equal(await cache.get("x", 1, async () => 42), 42);
});

test("search parameter limits handle repeated and malformed values", () => {
  assert.equal(boundedInteger("not-a-number", 1, 1000), 1);
  assert.equal(boundedInteger("999999", 1, 1000), 1000);
  assert.equal(boundedInteger("2.9", 1, 1000), 2);
  assert.equal(searchPrice("-1"), undefined);
  assert.equal(searchPrice("Infinity"), undefined);
  assert.equal(searchPrice("0"), 0);
  assert.deepEqual(normalizeSearchParams({ q: [" books ", "ignored"], page: "2", unknown: "x", detail_brand: "A" }), { q: "books", page: "2", detail_brand: "A" });
});

test("wishlist batching deduplicates cards and separates users", async () => {
  const calls: Array<[string, string[]]> = [];
  const batch = createWishlistBatcher(async (uid, ids) => {
    calls.push([uid, ids]);
    return uid === "one" ? ["a"] : ["b"];
  });
  const results = await Promise.all([batch("one", "a"), batch("one", "a"), batch("one", "b"), batch("two", "b")]);
  assert.deepEqual(results, [true, true, false, true]);
  assert.deepEqual(calls, [["one", ["a", "b"]], ["two", ["b"]]]);
});

test("wishlist batching chunks large requests and rejects failed chunks", async () => {
  const sizes: number[] = [];
  const batch = createWishlistBatcher(async (_uid, ids) => { sizes.push(ids.length); return ids; });
  assert.ok((await Promise.all(Array.from({ length: 101 }, (_, i) => batch("one", String(i))))).every(Boolean));
  assert.deepEqual(sizes, [100, 1]);
  const broken = createWishlistBatcher(async () => { throw new Error("offline"); });
  await assert.rejects(broken("one", "a"), /offline/);
});
