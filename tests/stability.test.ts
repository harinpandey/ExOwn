import { test } from "node:test";
import assert from "node:assert/strict";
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
