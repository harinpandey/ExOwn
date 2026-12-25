import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { expireListingBatch } from "@/lib/db-operations";
import { invalidateCachePrefix } from "@/lib/cache";
import { isAuthorizedCron } from "@/lib/cron-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAuthorizedCron(req.headers, process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const expiredIds: string[] = [];
  try {
    // Keep the existing 30-day rule and ARCHIVED state. Cap the work per run.
    for (let batch = 0; batch < 10; batch++) {
      const ids = await expireListingBatch(prisma, cutoff);
      expiredIds.push(...ids);
      if (ids.length < 100) break;
    }
    const remaining = await prisma.product.count({ where: { status: "LIVE", createdAt: { lt: cutoff } } });
    return NextResponse.json({ message: `Successfully expired ${expiredIds.length} listings`, expiredIds, remaining });
  } catch (error) {
    console.error("[CRON-EXPIRE-LISTINGS-ERROR]", error);
    return NextResponse.json({ error: "Internal server error", processedCount: expiredIds.length }, { status: 500 });
  } finally {
    if (expiredIds.length) {
      invalidateCachePrefix("products:");
      invalidateCachePrefix("search:");
      invalidateCachePrefix("home:");
    }
  }
}
