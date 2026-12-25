"use server";

import prisma from "@/lib/prisma";
import { requireSameUser } from "@/lib/auth";
import { resolveCampusId } from "@/lib/campus";
import { boundedInteger } from "@/lib/search-params";
import { retrySerialization } from "@/lib/db-operations";

export async function trackActivity(userId: string, type: string, entityId?: string, metadata?: any) {
  try {
    const actor = await requireSameUser(userId);
    userId = actor.uid;
    const activityData = { userId, type, entityId, metadata: metadata ? JSON.parse(JSON.stringify(metadata)) : undefined };
    if (type === "VIEWED" && entityId) {
      // Lock the target product before checking the existing view; concurrent
      // activity requests cannot both increment its 24-hour unique-view count.
      await retrySerialization(() => prisma.$transaction(async tx => {
        const locked = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT "id" FROM "Product" WHERE "id" = ${entityId} FOR UPDATE
        `;
        if (!locked.length) throw new Error("Listing not found");
        const alreadyViewed = await tx.userActivity.findFirst({
          where: { userId, type: "VIEWED", entityId, createdAt: { gte: new Date(Date.now() - 86400000) } },
          select: { id: true },
        });
        if (!alreadyViewed) await tx.product.update({ where: { id: entityId }, data: { views: { increment: 1 } } });
        await tx.userActivity.create({ data: activityData });
      }, { isolationLevel: "ReadCommitted" }));
    } else {
      await prisma.userActivity.create({ data: activityData });
    }
    return { success: true };
  } catch (err) {
    console.error("Error tracking activity:", err);
    return { success: false };
  }
}

export async function getRecentlyViewed(userId: string, campus: string, limit: number = 4) {
  try {
    const viewer = await requireSameUser(userId);
    limit = boundedInteger(limit, 4, 24);
    const campusId = await resolveCampusId(campus);
    if (!campusId) return [];

    // Group and filter live campus listings in PostgreSQL before applying the limit.
    const activities = await prisma.$queryRaw<Array<{ entityId: string }>>`
      SELECT a."entityId" FROM "UserActivity" a
      JOIN "Product" p ON p."id" = a."entityId"
      WHERE a."userId" = ${viewer.uid} AND a."type" = 'VIEWED'
        AND p."campusId" = ${campusId} AND p."status" = 'LIVE' AND p."inventory" > 0
      GROUP BY a."entityId"
      ORDER BY MAX(a."createdAt") DESC, a."entityId"
      LIMIT ${limit}
    `;

    const productIds = activities.map((activity) => activity.entityId!).filter(Boolean);
    if (productIds.length === 0) return [];

    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        status: "LIVE",
        inventory: { gt: 0 },
        campusId,
      },
      select: {
        id: true, title: true, price: true, images: true, createdAt: true,
        isUrgent: true, listingType: true, condition: true, categoryId: true,
        subcategoryId: true, sellerId: true,
        seller: { select: { isVerified: true } },
      }
    });

    const byId = new Map(products.map(product => [product.id, product]));
    return productIds
      .map((id) => byId.get(id))
      .filter(Boolean)
      .slice(0, limit);
  } catch (error) {
    console.error("Error fetching recently viewed:", error);
    return [];
  }
}
