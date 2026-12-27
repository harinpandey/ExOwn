import { test } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import {publishWithQuota} from "../src/lib/posting-quota";
import { toggleWishlistRecord, expireListingBatch, readNotificationSnapshot, retrySerialization } from "../src/lib/db-operations";

// Never run fixture writes against a remotely hosted or production database.
const url = new URL(process.env.DATABASE_URL || "postgresql://invalid@invalid/invalid");
if (process.env.EXOWN_DATABASE_TEST !== "1" ||
    !["127.0.0.1", "localhost"].includes(url.hostname) || url.pathname !== "/exown_ci") {
  throw new Error("Database integration tests require an explicitly enabled local exown_ci database.");
}

test("PostgreSQL transactions, notification counts, expiration concurrency and index deployment", async t => {
  const db = new PrismaClient();
  try {
    const prefix = "ci-" + Date.now();
    const seller = await db.user.create({ data: { name: prefix + "-seller" } });
    const buyer = await db.user.create({ data: { name: prefix + "-buyer" } });
    const another = await db.user.create({ data: { name: prefix + "-other" } });
    const country = await db.country.create({ data: { name: prefix, slug: prefix } });
    const state = await db.state.create({ data: { name: prefix, slug: prefix, countryId: country.id } });
    const city = await db.city.create({ data: { name: prefix, slug: prefix, stateId: state.id } });
    const campus = await db.campus.create({ data: { name: prefix, slug: prefix, cityId: city.id } });
    const category = await db.category.create({ data: { name: prefix, slug: prefix } });
    const common = { title: "Test listing", description: "Isolated CI fixture", price: 100, pickupLocation: "Test campus", sellerId: seller.id, categoryId: category.id, campusId: campus.id, images: ["https://example.test/fixture.jpg"], status: "LIVE" as const };
    const current = await db.product.create({ data: common });
    const old = new Date("2000-01-01T00:00:00Z");
    const expired = await db.product.create({ data: { ...common, createdAt: old } });
    const sold = await db.product.create({ data: { ...common, createdAt: old, status: "SOLD" } });
    await t.test("concurrent wishlist changes keep exact counts", async () => {
      await Promise.all([
        retrySerialization(() => toggleWishlistRecord(db, buyer.id, current.id)),
        retrySerialization(() => toggleWishlistRecord(db, another.id, current.id)),
      ]);
      assert.equal((await db.product.findUniqueOrThrow({ where: { id: current.id } })).wishlistCount, 2);
      await Promise.all([
        retrySerialization(() => toggleWishlistRecord(db, buyer.id, current.id)),
        retrySerialization(() => toggleWishlistRecord(db, buyer.id, current.id)),
      ]);
      assert.equal(await db.wishlist.count({ where: { productId: current.id } }), 2);
      assert.equal((await db.product.findUniqueOrThrow({ where: { id: current.id } })).wishlistCount, 2);
    });
    await t.test("notification snapshot counts records outside latest 50 and isolates accounts", async () => {
      await db.notification.createMany({ data: Array.from({ length: 55 }, () => ({ userId: buyer.id, type: "SYSTEM" as const, title: "Fixture", content: "Test" })) });
      await db.notification.create({ data: { userId: another.id, type: "SYSTEM", title: "Other", content: "Test" } });
      await db.message.createMany({ data: [
        { senderId: seller.id, receiverId: buyer.id, content: "Unread" },
        { senderId: buyer.id, receiverId: seller.id, content: "Outgoing" },
        { senderId: seller.id, receiverId: buyer.id, content: "Read", isRead: true },
      ] });
      const snapshot = await readNotificationSnapshot(db, buyer.id);
      assert.equal(snapshot.notifications.length, 50);
      assert.ok(snapshot.notifications.every(n => n.userId === buyer.id));
      assert.equal(snapshot.notificationUnreadCount, 55);
      assert.equal(snapshot.chatUnreadCount, 1);
      assert.equal(snapshot.unreadCount, 56);
    });
    await t.test("concurrent expiry creates one notification and preserves sold/current products", async () => {
      const cutoff = new Date("2001-01-01T00:00:00Z");
      const result = await Promise.all([expireListingBatch(db, cutoff), expireListingBatch(db, cutoff)]);
      assert.deepEqual(result.flat(), [expired.id]);
      assert.equal((await db.product.findUniqueOrThrow({ where: { id: expired.id } })).status, "ARCHIVED");
      assert.equal((await db.product.findUniqueOrThrow({ where: { id: sold.id } })).status, "SOLD");
      assert.equal((await db.product.findUniqueOrThrow({ where: { id: current.id } })).status, "LIVE");
      assert.equal(await db.notification.count({ where: { userId: seller.id, link: `/profile?tab=listings&id=${expired.id}` } }), 1);
      assert.deepEqual(await expireListingBatch(db, cutoff), []);
    });
    await t.test("four free listings are atomic; fifth needs captured credit; deletion cannot restore allowance",async()=>{
      const account=await db.user.create({data:{name:prefix+"-quota"}});
      const payload={...common,sellerId:account.id};
      const attempts=await Promise.allSettled(Array.from({length:5},(_,i)=>publishWithQuota(db,{...payload,title:"Quota fixture "+i},true)));
      assert.equal(attempts.filter(r=>r.status==="fulfilled").length,4);
      assert.equal(await db.listingPublication.count({where:{userId:account.id}}),4);
      await db.product.deleteMany({where:{sellerId:account.id}});
      await assert.rejects(()=>publishWithQuota(db,{...payload,title:"No reset"},true),/Four free/);
      const orderId=prefix+"-posting-order";
      await db.payment.create({data:{userId:account.id,amount:19,razorpayOrderId:orderId,paymentStatus:"PENDING"}});
      await db.postingPurchase.create({data:{userId:account.id,kind:"SELL",orderId}});
      await assert.rejects(()=>publishWithQuota(db,{...payload,title:"Unpaid"},true),/Four free/);
      await db.payment.update({where:{razorpayOrderId:orderId},data:{paymentStatus:"SUCCESS",transactionId:prefix+"-capture"}});
      const paid=await Promise.allSettled([publishWithQuota(db,{...payload,title:"Paid A"},true),publishWithQuota(db,{...payload,title:"Paid B"},true)]);
      assert.equal(paid.filter(r=>r.status==="fulfilled").length,1);
      assert.equal(await db.listingPublication.count({where:{userId:account.id}}),5);
      const rental=await publishWithQuota(db,{...common,title:"Rental details fixture",listingType:"RENT"},false);
      assert.ok(await db.rentalDetail.findUnique({where:{productId:rental.id}}));
      const service=await publishWithQuota(db,{...common,title:"Service details fixture",listingType:"SERVICE"},false);
      assert.ok(await db.serviceDetail.findUnique({where:{productId:service.id}}));
    });
    await t.test("all proposed indexes exist on the isolated schema", async () => {
      const rows = await db.$queryRaw<Array<{ indexname: string }>>`SELECT indexname FROM pg_indexes WHERE schemaname = 'public'`;
      const names = new Set(rows.map(row => row.indexname));
      for (const name of ["Message_senderId_receiverId_createdAt_id_idx","Message_receiverId_isRead_senderId_idx","Notification_userId_createdAt_id_idx","Notification_userId_isRead_idx","Product_campusId_status_createdAt_id_idx","Product_campusId_status_listingType_createdAt_id_idx","Product_campusId_status_views_createdAt_id_idx","Wishlist_productId_idx","UserActivity_userId_type_createdAt_idx","UserActivity_userId_type_entityId_createdAt_idx","Subscription_status_expiryDate_idx"]) assert.ok(names.has(name), name);
    });
  } finally {
    await db.$disconnect();
  }
});
