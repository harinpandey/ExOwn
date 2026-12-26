import { PrismaClient } from "@prisma/client";

const url = new URL(process.env.DATABASE_URL || "postgresql://invalid@invalid/invalid");
if (process.env.EXOWN_BROWSER_TEST !== "1" || !["127.0.0.1", "localhost"].includes(url.hostname) ||
    url.pathname !== "/exown_ci" || url.searchParams.get("schema") !== "public") {
  throw new Error("Browser fixtures require the explicit isolated exown_ci database.");
}

async function main() {
  const db = new PrismaClient();
  try {
    const seller = await db.user.upsert({ where: { id: "browser-seller" }, update: {}, create: {
      id: "browser-seller", name: "Browser fixture seller", isVerified: true,
      isProfileCompleted: true, email: "fixture@example.test",
    } });
    const country = await db.country.upsert({ where: { id: "browser-country" }, update: {}, create: {
      id: "browser-country", name: "India", slug: "india",
    } });
    const state = await db.state.upsert({ where: { id: "browser-state" }, update: {}, create: {
      id: "browser-state", name: "Punjab", slug: "punjab", countryId: country.id,
    } });
    const city = await db.city.upsert({ where: { id: "browser-city" }, update: {}, create: {
      id: "browser-city", name: "Jalandhar", slug: "jalandhar", stateId: state.id,
    } });
    const campus = await db.campus.upsert({ where: { id: "browser-campus" }, update: {}, create: {
      id: "browser-campus", name: "Lovely Professional University", slug: "lpu", cityId: city.id,
    } });
    const category = await db.category.upsert({ where: { id: "browser-category" }, update: {}, create: {
      id: "browser-category", name: "Browser fixture books", slug: "browser-fixture-books",
    } });
    const common = { sellerId: seller.id, categoryId: category.id, campusId: campus.id,
      description: "Synthetic browser regression fixture", pickupLocation: "Test campus",
      images: ["/exown-icon.png"], inventory: 1, status: "LIVE" as const };
    const products = [
      { id: "browser-book-a", title: "Browser fixture notebook Alpha", price: 100, listingType: "SELL" as const, isUrgent: true },
      { id: "browser-clearance-chair", title: "Browser fixture clearance chair", price: 1200, listingType: "SELL" as const, isUrgent: true },
      { id: "browser-book-b", title: "Browser fixture notebook Beta", price: 200, listingType: "SELL" as const },
      { id: "browser-rental", title: "Browser fixture rental", price: 50, listingType: "RENT" as const },
      { id: "browser-service", title: "Browser fixture service", price: 80, listingType: "SERVICE" as const },
      { id: "browser-draft", title: "Browser fixture unpublished", price: 1, listingType: "SELL" as const, status: "DRAFT" as const },
    ];
    for (const product of products) {
      await db.product.upsert({ where: { id: product.id }, update: { ...common, ...product }, create: { ...common, ...product } });
    }
    await db.rentalDetail.upsert({ where: { productId: "browser-rental" }, update: {}, create: { productId: "browser-rental", securityDeposit: 100 } });
    await db.serviceDetail.upsert({ where: { productId: "browser-service" }, update: {}, create: { productId: "browser-service", hourlyRate: 80, portfolio: [] } });
  } finally { await db.$disconnect(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
