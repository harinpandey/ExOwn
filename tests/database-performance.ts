import { PrismaClient } from "@prisma/client";
import { performance } from "node:perf_hooks";
import { mkdirSync, writeFileSync, appendFileSync } from "node:fs";

const url = new URL(process.env.DATABASE_URL || "postgresql://invalid@invalid/invalid");
if (process.env.EXOWN_BROWSER_TEST !== "1" || !["127.0.0.1", "localhost"].includes(url.hostname) ||
    url.pathname !== "/exown_ci" || url.searchParams.get("schema") !== "public") {
  throw new Error("Performance fixtures require the explicit isolated exown_ci database.");
}

function stats(samples: number[]) {
  const values = [...samples].sort((a,b) => a-b);
  const mid = Math.floor(values.length/2);
  return { samples: values.length, medianMs: (values[mid] + values[(values.length-1) >> 1])/2,
    p95Ms: values[Math.ceil(values.length*.95)-1], rawMs: samples };
}

async function main() {
  const db = new PrismaClient();
  mkdirSync("test-artifacts", { recursive: true });
  try {
    const a = "perf-fixture-user-a", b = "perf-fixture-user-b";
    await db.user.createMany({ data: [{ id: a, name: "Perf fixture A" }, { id: b, name: "Perf fixture B" }], skipDuplicates: true });
    await db.message.deleteMany({ where: { id: { startsWith: "perf-fixture-message-" } } });
    // Synthetic history with deterministic dates and alternating directions.
    await db.$executeRaw`
      INSERT INTO "Message" ("id", "content", "senderId", "receiverId", "createdAt", "isRead")
      SELECT 'perf-fixture-message-' || n, repeat('fixture ', 16),
        CASE WHEN n % 2 = 0 THEN ${a} ELSE ${b} END,
        CASE WHEN n % 2 = 0 THEN ${b} ELSE ${a} END,
        timestamp '2020-01-01' + n * interval '1 second', n % 5 <> 0
      FROM generate_series(1, 10000) AS n
    `;
    await db.$executeRaw`ANALYZE "Message"`;
    const pair = { OR: [{ senderId: a, receiverId: b }, { senderId: b, receiverId: a }] };
    const full = () => db.message.findMany({ where: pair, orderBy: [{ createdAt: "desc" }, { id: "desc" }] });
    const bounded = () => db.message.findMany({ where: pair, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 51 });
    const fullTimes: number[] = [], boundedTimes: number[] = [];
    let fullRows = 0, pageRows = 0, fullBytes = 0, pageBytes = 0;
    await full(); await bounded();
    for (let i=0; i<10; i++) {
      // Alternate ordering to reduce systematic warm-cache bias.
      for (const kind of i % 2 ? ["page", "full"] : ["full", "page"]) {
        const start = performance.now();
        const rows = await (kind === "full" ? full() : bounded());
        const duration = performance.now()-start;
        const bytes = Buffer.byteLength(JSON.stringify(rows));
        if (kind === "full") { fullTimes.push(duration); fullRows = rows.length; fullBytes = bytes; }
        else { boundedTimes.push(duration); pageRows = rows.length; pageBytes = bytes; }
      }
    }
    if (fullRows !== 10000 || pageRows !== 51) throw new Error("Unexpected performance fixture row count");
    const fullPlan = await db.$queryRaw`
      EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
      SELECT * FROM "Message" WHERE ("senderId" = ${a} AND "receiverId" = ${b}) OR ("senderId" = ${b} AND "receiverId" = ${a})
      ORDER BY "createdAt" DESC, "id" DESC
    `;
    const pagePlan = await db.$queryRaw`
      EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
      SELECT * FROM "Message" WHERE ("senderId" = ${a} AND "receiverId" = ${b}) OR ("senderId" = ${b} AND "receiverId" = ${a})
      ORDER BY "createdAt" DESC, "id" DESC LIMIT 51
    `;
    const unreadPlan = await db.$queryRaw`
      EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
      SELECT count(*) FROM "Message" WHERE "receiverId" = ${a} AND NOT "isRead"
    `;
    const result = { environment: "disposable PostgreSQL, current indexes for both variants", commit: process.env.GITHUB_SHA,
      full: { rows: fullRows, serializedBytes: fullBytes, ...stats(fullTimes), plan: fullPlan },
      page: { rows: pageRows, serializedBytes: pageBytes, ...stats(boundedTimes), plan: pagePlan }, unreadPlan };
    writeFileSync("test-artifacts/database-performance.json", JSON.stringify(result,null,2));
    const summary = "\n## Database performance baseline\n\nBoth queries run with the current indexes, on the same 10,000-message fixture. Timings include Prisma materialization; bytes are JSON serialization, not wire transfer.\n\n" +
      "| Query | Rows | Median ms | Serialized bytes |\n|---|---:|---:|---:|\n" +
      `| Full history | ${fullRows} | ${result.full.medianMs.toFixed(2)} | ${fullBytes} |\n| Bounded history | ${pageRows} | ${result.page.medianMs.toFixed(2)} | ${pageBytes} |\n`;
    console.log(summary);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  } finally { await db.$disconnect(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
