import type { PrismaClient } from "@prisma/client";

/** Retry only a confirmed rolled-back serialization/deadlock error, not an ambiguous connection loss. */
export async function retrySerialization<T>(work: () => Promise<T>, attempts = 4): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await work(); }
    catch (error) {
      if (i + 1 >= attempts || (error as { code?: string } | null)?.code !== "P2034") throw error;
      await new Promise(resolve => setTimeout(resolve, 20 * (i + 1) + Math.random() * 20));
    }
  }
}

/** Serialize wishlist changes for a product and repair its stored count in the same transaction. */
export async function toggleWishlistRecord(db: PrismaClient, userId: string, productId: string) {
  return db.$transaction(async tx => {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "Product" WHERE "id" = ${productId} FOR UPDATE
    `;
    if (!locked.length) throw new Error("Listing not found");
    const existing = await tx.wishlist.findUnique({ where: { userId_productId: { userId, productId } } });
    if (existing) await tx.wishlist.delete({ where: { id: existing.id } });
    else await tx.wishlist.create({ data: { userId, productId } });
    const count = await tx.wishlist.count({ where: { productId } });
    await tx.product.update({ where: { id: productId }, data: { wishlistCount: count } });
    return !existing;
  }, { isolationLevel: "ReadCommitted" });
}

/** Read all notification badge inputs from one database snapshot. */
export async function readNotificationSnapshot(db: PrismaClient, userId: string) {
  const [notifications, notificationUnreadCount, chatUnreadCount] = await db.$transaction([
    db.notification.findMany({ where: { userId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 50 }),
    db.notification.count({ where: { userId, isRead: false } }),
    db.message.count({ where: { receiverId: userId, isRead: false } }),
  ], { isolationLevel: "RepeatableRead" });
  return { notifications, notificationUnreadCount, chatUnreadCount, unreadCount: notificationUnreadCount + chatUnreadCount };
}

/** Atomically archive a bounded batch and write its notifications. Concurrent workers skip locked rows. */
export async function expireListingBatch(db: PrismaClient, cutoff: Date, limit = 100) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error("Invalid expiration batch limit");
  return db.$transaction(async tx => {
    const rows = await tx.$queryRaw<Array<{ id: string; sellerId: string; title: string }>>`
      WITH candidates AS (
        SELECT "id" FROM "Product"
        WHERE "status" = 'LIVE' AND "createdAt" < ${cutoff}
        ORDER BY "createdAt", "id"
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      )
      UPDATE "Product" p SET "status" = 'ARCHIVED', "updatedAt" = CURRENT_TIMESTAMP
      FROM candidates c WHERE p."id" = c."id" AND p."status" = 'LIVE'
      RETURNING p."id", p."sellerId", p."title"
    `;
    if (rows.length) {
      await tx.notification.createMany({
        data: rows.map(row => ({
          userId: row.sellerId,
          type: "SYSTEM" as const,
          title: "Listing Expired",
          content: `Your listing "${row.title}" has expired. Renew it to keep it visible.`,
          link: `/profile?tab=listings&id=${row.id}`,
        })),
      });
    }
    return rows.map(row => row.id);
  });
}
