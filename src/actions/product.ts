"use server";

import prisma, { withRetry } from "@/lib/prisma";
import { logActivity } from "@/lib/logger";
import { getCurrentDbUser, requireSameUser, requireUser } from "@/lib/auth";
import { isPublicListingStatus } from "@/lib/safe-redirect";
import { getCached, invalidateCachePrefix } from "@/lib/cache";
import { sanitizeString, validateLength, validateRange } from "@/lib/validation";
import { isPublicPickupLocation } from "@/lib/locationValidation";
import { parseSearchIntent } from "@/lib/search-intent";
import { resolveCampusId } from "@/lib/campus";
import { MAX_LISTING_IMAGES, isHttpsImageUrl } from "@/lib/image-upload-policy";
import { boundedInteger, searchText, searchPrice } from "@/lib/search-params";


const LISTING_TYPES = new Set(["SELL", "RENT", "SERVICE"]);
const CONDITIONS = new Set(["LIKE_NEW", "GOOD", "FAIR", "POOR"]);

export async function getTrendingProducts(campus?: string) {
  try {
    if (!process.env.DATABASE_URL) return [];
    const campusId = await resolveCampusId(campus);
    if (!campusId) return [];

    return await getCached(`home:trending-products:${campusId}`, 45, () => withRetry(() => prisma.product.findMany({
      where: {
        status: "LIVE",
        inventory: { gt: 0 },
        campusId,
      },
      orderBy: [{ views: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      take: 8,
      include: {
        seller: {
          select: {
            name: true,
            image: true,
            isVerified: true,
            verificationLevel: true,
            isTrustedSeller: true,
            trustScore: true,
          }
        }
      }
    })));
  } catch (error) {
    console.error("Error fetching trending products:", error);
    return [];
  }
}

export async function getCategories() {
  try {
    const categories = await getCached("home:categories", 300, () => withRetry(() => prisma.category.findMany({
      orderBy: {
        name: "asc",
      }
    })));
    return categories;
  } catch (error) {
    console.error("[Action:getCategories] Error:", error);
    return [];
  }
}

export async function ensureTicketCategory() {
  // Ticket listings use the existing Product model; ensure the category exists
  // on installations that have not rerun the seed script yet.
  await requireUser();

  return withRetry(async () => {
    const category = await prisma.category.upsert({
      where: { slug: "tickets-events" },
      update: { name: "Tickets & Events", icon: "ticket" },
      create: {
        name: "Tickets & Events",
        slug: "tickets-events",
        icon: "ticket",
      },
    });

    const subcategories = [
      { name: "Movie Tickets", slug: "movie-tickets" },
      { name: "Concerts & Festivals", slug: "concert-tickets" },
      { name: "Cricket & Sports", slug: "sports-tickets" },
      { name: "College Events", slug: "campus-event-tickets" },
      { name: "Other Event Tickets", slug: "other-event-tickets" },
    ];

    for (const subcategory of subcategories) {
      await prisma.subcategory.upsert({
        where: {
          name_categoryId: { name: subcategory.name, categoryId: category.id },
        },
        update: { slug: subcategory.slug },
        create: {
          name: subcategory.name,
          slug: subcategory.slug,
          categoryId: category.id,
        },
      });
    }

    invalidateCachePrefix("home:categories");
    return category;
  });
}

export async function getSubcategories(categoryId: string) {
  try {
    const subcategories = await withRetry(() => prisma.subcategory.findMany({
      where: { categoryId },
      orderBy: { name: "asc" }
    }));
    return subcategories;
  } catch (error) {
    console.error("[Action:getSubcategories] Error:", error);
    return [];
  }
}


export async function getCategoryBySlug(slug: string, campusId?: string) {
  try {
    const normalizedSlug = ["bikes-transport", "cars"].includes(slug) ? "vehicles" : slug;
    const category = await withRetry(() => prisma.category.findUnique({
      where: { slug: normalizedSlug },
      include: {
        subcategories: {
          orderBy: { name: "asc" },
        },
      },
    }));

    if (!category) return null;

    // Get live products count for this category scoped to campus if provided
    const liveCount = await withRetry(() => prisma.product.count({
      where: {
        categoryId: category.id,
        status: "LIVE",
        inventory: { gt: 0 },
        ...(campusId && { campusId }),
      },
    }));

    return {
      ...category,
      liveCount,
    };
  } catch (error) {
    console.error("[Action:getCategoryBySlug] Error:", error);
    return null;
  }
}

export async function searchProducts(opts: {
  query?: string;
  tokens?: string[];
  categorySlug?: string;
  subcategorySlug?: string;
  condition?: string;
  listingType?: "SELL" | "RENT" | "SERVICE";
  minPrice?: number;
  maxPrice?: number;
  sortBy?: string;
  campusId?: string;
  exchange?: boolean;
  movingOut?: boolean;
  detailFilters?: Record<string, string | boolean>;
  page?: number;
  pageSize?: number;
}) {
  try {
    const { tokens, condition, listingType, sortBy, campusId, exchange, movingOut } = opts;
    const query = searchText(opts.query);
    const minPrice = searchPrice(opts.minPrice);
    const maxPrice = searchPrice(opts.maxPrice);
    if ((condition && !CONDITIONS.has(condition)) || (listingType && !LISTING_TYPES.has(listingType))) return [];
    const detailFilters = Object.fromEntries(Object.entries(opts.detailFilters || {}).filter(([field, value]) => /^[a-zA-Z0-9_-]{1,64}$/.test(field) && (typeof value === "boolean" || typeof value === "string")).sort(([a], [b]) => a.localeCompare(b)).slice(0, 20).map(([field, value]) => [field, typeof value === "string" ? searchText(value) : value]));
    const categorySlug =
      opts.categorySlug && ["bikes-transport", "cars"].includes(opts.categorySlug)
        ? "vehicles"
        : opts.categorySlug;
    const legacySubcategoryAliases: Record<string, string> = {
      bicycle: "cycles",
      bike: "cycles",
      helmet: "helmets",
      "car-accessories": "accessories",
    };
    const subcategorySlug = opts.subcategorySlug
      ? legacySubcategoryAliases[opts.subcategorySlug] || opts.subcategorySlug
      : undefined;
    const page = boundedInteger(opts.page, 1, 1000);
    const pageSize = boundedInteger(opts.pageSize, 24, 50);
    const andFilters: any[] = [];

    // Token-based matching: each meaningful keyword must be represented
    // in title, description, brand, or category
    const searchTokens = [...new Set((Array.isArray(tokens) && tokens.length > 0 ? tokens : parseSearchIntent(query).tokens)
      .filter(token => typeof token === "string").map(token => searchText(token, 64).toLowerCase()).filter(Boolean))].slice(0, 12);

    if (searchTokens.length > 0) {
      searchTokens.forEach((token) => {
        andFilters.push({
          OR: [
            { title: { contains: token, mode: "insensitive" } },
            { description: { contains: token, mode: "insensitive" } },
            { brand: { contains: token, mode: "insensitive" } },
            { category: { name: { contains: token, mode: "insensitive" } } },
          ],
        });
      });
    } else if (query && query.trim()) {
      const trimmedQ = query.trim();
      andFilters.push({
        OR: [
          { title: { contains: trimmedQ, mode: "insensitive" } },
          { description: { contains: trimmedQ, mode: "insensitive" } },
          { category: { name: { contains: trimmedQ, mode: "insensitive" } } },
          { brand: { contains: trimmedQ, mode: "insensitive" } },
        ],
      });
    }

    if (categorySlug === "accessories") {
      // Accessories span several existing product categories, so treat this as
      // a curated view over accessory subcategories rather than a DB category.
      andFilters.push({
        OR: [
          { subcategory: { slug: "mobile-accessories" } },
          { subcategory: { slug: "accessories" } },
        ],
      });
    } else if (categorySlug) {
      andFilters.push({
        OR: [
          { categoryId: categorySlug },
          { category: { slug: categorySlug } },
        ],
      });
    }

    // Category-specific attributes are stored in Product.conditionDetails.
    // Match them exactly so the filter controls reflect the data collected
    // during listing creation (brand, RAM, storage, subject, fuel, etc.).
    Object.entries(detailFilters || {}).forEach(([field, rawValue]) => {
      const value = rawValue === "true" ? true : rawValue === "false" ? false : rawValue;
      if (field === "brand") {
        andFilters.push({
          OR: [
            { brand: { equals: String(value), mode: "insensitive" } },
            { conditionDetails: { path: ["brand"], equals: value } },
          ],
        });
      } else {
        andFilters.push({
          conditionDetails: { path: [field], equals: value },
        });
      }
    });

    if (subcategorySlug) {
      andFilters.push({
        OR: [
          { subcategoryId: subcategorySlug },
          { subcategory: { slug: subcategorySlug } },
          { customSubcategory: { contains: subcategorySlug, mode: "insensitive" } },
        ],
      });
    }

    if (exchange) {
      andFilters.push({ isExchangeAllowed: true });
    }

    if (movingOut) {
      // NOTE: Temporary V1 compatibility mapping. ExOwn V1 leverages existing 'isUrgent'
      // boolean flag for moving out deals without altering database schema.
      andFilters.push({ isUrgent: true });
    }

    const priceFilter: Record<string, number> = {};
    if (minPrice !== undefined) priceFilter.gte = minPrice;
    if (maxPrice !== undefined) priceFilter.lte = maxPrice;
    if (Object.keys(priceFilter).length > 0) {
      andFilters.push({ price: priceFilter });
    }

    const isRelevanceSearch = !sortBy && (query || searchTokens.length > 0);
    // Use a stable candidate set so relevance pages cannot overlap simply because page changed.
    const candidateLimit = isRelevanceSearch ? 100 : pageSize;

    const cacheKey = `search:${JSON.stringify({ query, tokens: searchTokens, categorySlug, subcategorySlug, condition, listingType, minPrice, maxPrice, sortBy, campusId, exchange, movingOut, detailFilters, page: isRelevanceSearch ? undefined : page, pageSize })}`;
    const products = await getCached(cacheKey, 30, () => withRetry(() => prisma.product.findMany({
      where: {
        status: "LIVE",
        inventory: { gt: 0 },
        ...(campusId && { campusId }),
        ...(condition && { condition: condition as any }),
        ...(listingType && { listingType }),
        ...(andFilters.length > 0 && { AND: andFilters }),
      },
      orderBy: [
        ...(campusId ? [{ campusId: "asc" as const }] : []), // Simple prioritization (database specific)
        sortBy === "price_asc"
          ? { price: "asc" as const }
          : sortBy === "price_desc"
          ? { price: "desc" as const }
          : sortBy === "trending" || sortBy === "popular"
          ? { views: "desc" as const }
          : { createdAt: "desc" as const },
        { createdAt: "desc" as const },
        { id: "desc" as const },
      ],
      ...(isRelevanceSearch ? { take: candidateLimit } : { skip: (page - 1) * pageSize, take: pageSize }),
      select: {
        id: true,
        title: true,
        description: true,
        brand: true,
        price: true,
        images: true,

        createdAt: true,
        isUrgent: true,
        listingType: true,
        condition: true,
        categoryId: true,
        subcategoryId: true,
        sellerId: true,
        seller: {
          select: {
            name: true,
            image: true,
            isVerified: true,
            verificationLevel: true,
            isTrustedSeller: true,


          },
        },
        category: { select: { name: true, slug: true } },
      },
    })));

    // Deterministic search relevance scoring (only when no explicit price sort requested)
    if (!sortBy && (query || searchTokens.length > 0)) {
      const qLower = (query || "").toLowerCase().trim();
      const scored = products.map((prod) => {
        let score = 0;
        const titleLower = prod.title.toLowerCase();
        const descLower = (prod.description || "").toLowerCase();
        const brandLower = (prod.brand || "").toLowerCase();
        const catLower = (prod.category?.name || "").toLowerCase();

        // 1. Exact title phrase match
        if (qLower && titleLower === qLower) {
          score += 100;
        } else if (qLower && titleLower.includes(qLower)) {
          score += 50;
        }

        // 2. Title token matches
        searchTokens.forEach((t) => {
          if (titleLower.includes(t)) score += 20;
        });

        // 3. Brand match
        if (qLower && brandLower && (brandLower === qLower || brandLower.includes(qLower))) {
          score += 15;
        } else {
          searchTokens.forEach((t) => {
            if (brandLower.includes(t)) score += 10;
          });
        }

        // 4. Category match
        if (qLower && catLower.includes(qLower)) {
          score += 10;
        } else {
          searchTokens.forEach((t) => {
            if (catLower.includes(t)) score += 5;
          });
        }

        // 5. Description match
        searchTokens.forEach((t) => {
          if (descLower.includes(t)) score += 2;
        });

        return { prod, score };
      });

      scored.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return new Date(b.prod.createdAt).getTime() - new Date(a.prod.createdAt).getTime() || b.prod.id.localeCompare(a.prod.id);
      });

      const sortedProducts = scored.map((item) => item.prod);
      const startIndex = (page - 1) * pageSize;
      return sortedProducts.slice(startIndex, startIndex + pageSize);
    }

    return products;
  } catch (error) {
    console.error("Error searching products:", error);
    return [];
  }
}

export async function getRecentlyAdded(campus?: string) {
  try {
    const campusId = await resolveCampusId(campus);
    if (!campusId || !process.env.DATABASE_URL) return [];

    return await getCached(`home:recently-added:${campusId}`, 45, () => withRetry(() => prisma.product.findMany({
      where: { status: "LIVE", inventory: { gt: 0 }, campusId },
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        seller: { select: { name: true, isVerified: true, image: true } }
      }
    })));
  } catch (error) {
    console.error("[Action:getRecentlyAdded] Error:", error);
    return [];
  }
}

export async function getPopularRentals(campus?: string) {
  try {
    const campusId = await resolveCampusId(campus);
    if (!campusId || !process.env.DATABASE_URL) return [];

    return await getCached(`home:popular-rentals:${campusId}`, 45, () => withRetry(() => prisma.product.findMany({
      where: {
        status: "LIVE",
        inventory: { gt: 0 },
        listingType: "RENT",
        campusId,
      },
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        seller: { select: { name: true, isVerified: true, image: true } }
      }
    })));
  } catch (error) {
    console.error("[Action:getPopularRentals] Error:", error);
    return [];
  }
}

export async function getVerifiedSellersProducts(campus?: string) {
  try {
    const campusId = await resolveCampusId(campus);
    if (!campusId || !process.env.DATABASE_URL) return [];

    return await getCached(`home:verified-sellers-products:${campusId}`, 45, () => withRetry(() => prisma.product.findMany({
      where: {
        status: "LIVE",
        inventory: { gt: 0 },
        campusId,
        seller: { isVerified: true }
      },
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        seller: { select: { name: true, isVerified: true, image: true } }
      }
    })));
  } catch (error) {
    console.error("[Action:getVerifiedSellersProducts] Error:", error);
    return [];
  }
}

export async function getMovingOutProducts(campus?: string, budgetOnly = false) {
  try {
    const campusId = await resolveCampusId(campus);
    if (!campusId || !process.env.DATABASE_URL) return [];

    return await getCached(`home:moving-out-products:${campusId}:${budgetOnly === true ? "under500" : "all"}`, 45, () => withRetry(() => prisma.product.findMany({
      where: {
        status: "LIVE",
        inventory: { gt: 0 },
        isUrgent: true,
        campusId,
        ...(budgetOnly === true ? { price: { lt: 500 } } : {}),
      },
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        seller: { select: { name: true, isVerified: true, image: true } }
      }
    })));
  } catch (error) {
    console.error("[Action:getMovingOutProducts] Error:", error);
    return [];
  }
}


export async function getProductById(id: string) {
  try {
    const product = await withRetry(() => prisma.product.findUnique({
      where: { id },
      include: {
        seller: {
          select: {
            id: true,
            name: true,
            image: true,
            isVerified: true,
            verificationLevel: true,
            isTrustedSeller: true,
            trustScore: true,
            createdAt: true,
            profile: {
              select: {
                collegeName: true,
                course: true,
                batch: true,
                year: true,
                rating: true,
                successfulDeals: true,
                successRate: true,
                avgResponseTime: true,
                bio: true,
              }
            }
          }
        },
        category: {
          select: { name: true, slug: true }
        },
        campus: {
          select: { name: true }
        },
        rentalDetail: true,
        serviceDetail: true,
      }
    }));
    if (!product || isPublicListingStatus(product.status)) return product;
    const viewer = await getCurrentDbUser();
    return viewer && !viewer.isSuspended && (viewer.id === product.sellerId || viewer.role === "ADMIN") ? product : null;
  } catch (error) {
    console.error("[Action:getProductById] Error:", error);
    return null;
  }
}


/**
 * Reveal a seller's phone number only after an authenticated viewer explicitly
 * requests it. The phone is not included in the public product payload.
 */
export async function revealSellerPhoneNumber(productId: string) {
  try {
    const actor = await requireUser();
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { sellerId: true, seller: { select: { phone: true } } },
    });
    if (!product) return { success: false, error: "Listing not found." };
    if (product.sellerId === actor.uid) {
      return { success: false, error: "Your phone number is managed from the listing chat." };
    }

    const grant = await prisma.phoneShare.findUnique({
      where: { productId_buyerId: { productId, buyerId: actor.uid } },
      select: { sellerId: true, revokedAt: true },
    });
    if (!grant || grant.sellerId !== product.sellerId || grant.revokedAt) {
      return { success: false, error: "The seller has not shared their phone number with you. Ask them in chat." };
    }

    const phone = product.seller.phone?.trim();
    if (!phone) return { success: false, error: "The seller has not added a contact number." };
    return { success: true, phone };
  } catch (error: any) {
    if (error?.message === "Unauthorized") {
      return { success: false, error: "Sign in to view the seller's contact number." };
    }
    console.error("[Action:revealSellerPhoneNumber] Error:", error);
    return { success: false, error: "Unable to load the seller's contact number." };
  }
}
export async function getUserListings(userId: string) {
  try {
    const currentUser = await getCurrentDbUser();
    const isOwner = currentUser?.id === userId && !currentUser.isSuspended;

    return await withRetry(() => prisma.product.findMany({
      where: {
        sellerId: userId,
        ...(isOwner ? {} : { status: "LIVE" as const }),
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        seller: {
          select: {
            name: true,
            image: true,
            isVerified: true,
          }
        }
      }
    }));
  } catch (error) {
    console.error("[Action:getUserListings] Error:", error);
    return [];
  }
}


export async function createProduct(data: {
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  brand?: string;
  purchaseYear?: number;
  condition: string;
  listingType?: "SELL" | "RENT" | "SERVICE";
  inventory?: number;
  categoryId: string;
  subcategoryId?: string | null;
  customSubcategory?: string | null;
  campusId: string;
  images: string[];
  location: string;
  isNegotiable: boolean;
  isUrgent: boolean;
  conditionDetails?: any;
  isExchangeAllowed?: boolean;
  exchangeCategories?: string[];
  exchangeCashAllowed?: boolean;
}) {
  try {
    // Never trust a seller ID supplied by the browser. Resolve the listing
    // owner from the verified Firebase session and its canonical Prisma user.
    const authenticatedSeller = await requireUser();
    const sellerId = authenticatedSeller.uid;

    // 1. Sanitize & Validate Inputs
    const title = sanitizeString(data.title);
    const description = sanitizeString(data.description);
    const brand = data.brand ? sanitizeString(data.brand) : undefined;
    const customSubcategory = data.customSubcategory ? sanitizeString(data.customSubcategory) : null;
    const pickupLocation = sanitizeString(data.location);
    if (!isPublicPickupLocation(pickupLocation)) {
      return { success: false, error: "Pickup location must be a public campus landmark; private addresses are not allowed." };
    }
    const price = Number(data.price);
    const originalPrice = data.originalPrice !== undefined && data.originalPrice !== null ? Number(data.originalPrice) : undefined;

    if (!validateLength(title, 3, 100)) {
      return { success: false, error: "Title must be between 3 and 100 characters." };
    }
    if (!validateLength(description, 10, 2000)) {
      return { success: false, error: "Description must be between 10 and 2000 characters." };
    }
    if (!validateRange(price, 1, 1000000)) {
      return { success: false, error: "Price must be between ₹1 and ₹1,000,000." };
    }
    if (originalPrice !== undefined) {
      if (!validateRange(originalPrice, 0, 1000000)) {
        return { success: false, error: "Original price must be between ₹0 and ₹1,000,000." };
      }
    }
    if (brand && !validateLength(brand, 1, 50)) {
      return { success: false, error: "Brand must be under 50 characters." };
    }
    if (customSubcategory && !validateLength(customSubcategory, 1, 100)) {
      return { success: false, error: "Custom subcategory must be under 100 characters." };
    }
    if (!validateLength(pickupLocation, 2, 200)) {
      return { success: false, error: "Pickup location must be between 2 and 200 characters." };
    }
    if (!LISTING_TYPES.has(data.listingType || "SELL")) {
      return { success: false, error: "Invalid listing type." };
    }

    const selectedCategory=await prisma.category.findUnique({where:{id:data.categoryId},select:{slug:true}});
    if(!selectedCategory)return {success:false,error:"Choose an existing category."};
    if(selectedCategory.slug==="tickets-events")return {success:false,error:"Post eligible tickets in the dedicated Tickets section."};
    if(selectedCategory.slug==="properties")return {success:false,error:"Use the dedicated Housing section."};
    if(data.subcategoryId&&!await prisma.subcategory.findFirst({where:{id:data.subcategoryId,categoryId:data.categoryId},select:{id:true}}))return {success:false,error:"Choose a subcategory in the selected category."};
    if (!CONDITIONS.has(data.condition)) {
      return { success: false, error: "Invalid condition." };
    }
    if (Array.isArray(data.images) && data.images.some(img => !isHttpsImageUrl(img))) {
      return { success: false, error: "Invalid image URL format." };
    }

    if (!Array.isArray(data.images) || data.images.length === 0 || data.images.length > MAX_LISTING_IMAGES) {
      return { success: false, error: "Add between 1 and 10 listing images." };
    }

    const seller = await prisma.user.findUnique({
      where: { id: sellerId },
      select: {
        isProfileCompleted: true,
        isVerified: true,
        verificationLevel: true,
        isTrustedSeller: true,
      },
    });

    if (!seller?.isProfileCompleted) {
      return { success: false, error: "Complete your profile before publishing a listing." };
    }

    const listingStatus = seller.isVerified || seller.isTrustedSeller || seller.verificationLevel !== "BASIC" ? "LIVE" : "PENDING";

    // 2. Fraud Check: Duplicate Listing
    const existing = await prisma.product.findFirst({
      where: {
        sellerId: sellerId,
        title: { equals: title, mode: 'insensitive' },
        price: price,
        status: { in: ['LIVE', 'PENDING'] }
      }
    });

    if (existing) {
      return { success: false, error: "You already have a similar active listing. Please edit the existing one." };
    }

    const {publishWithQuota,postingFeesEnabled}=await import("@/lib/posting-quota");
    const product = await publishWithQuota(prisma, {
        title,
        description,
        price,
        originalPrice,
        brand,
        purchaseYear: data.purchaseYear,
        condition: data.condition as any,
        conditionDetails: data.conditionDetails,
        listingType: data.listingType || "SELL",
        inventory: data.inventory || 1,
        categoryId: data.categoryId,
        subcategoryId: data.subcategoryId,
        customSubcategory,
        sellerId: sellerId,
        campusId: data.campusId,
        images: data.images,
        pickupLocation,
        isNegotiable: data.isNegotiable,
        isUrgent: data.isUrgent,
        isExchangeAllowed: data.isExchangeAllowed || false,
        exchangeCategories: Array.isArray(data.exchangeCategories) ? data.exchangeCategories.map(c => sanitizeString(c)) : [],
        exchangeCashAllowed: data.exchangeCashAllowed || false,
        status: listingStatus,
    },postingFeesEnabled());

    await logActivity({
      userId: sellerId,
      actionType: "PRODUCT_CREATED",
      productId: product.id,
      metadata: { title: product.title, price: product.price }
    });

    invalidateCachePrefix("products:");
    invalidateCachePrefix("search:");
    invalidateCachePrefix("home:");

    return { success: true, productId: product.id, status: product.status };
  } catch (error: any) {
    console.error("Error creating product:", error);
    return { success: false, error: error.message || "Failed to create product" };
  }
}

export async function updateProduct(productId: string, userId: string, data: Partial<any>) {
  try {
    const actor = await requireSameUser(userId);
    userId = actor.uid;

    // 1. Verify Ownership
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { sellerId: true, price: true, title: true,listingType:true,isExchangeAllowed:true,categoryId:true }
    });

    if (!product) {
      return { success: false, error: "Product not found" };
    }

    if (product.sellerId !== userId) {
      return { success: false, error: "Unauthorized: You do not own this listing" };
    }

    // 2. Filter & Validate/Sanitize Fields
    const allowedKeys = [
      "title",
      "description",
      "price",
      "originalPrice",
      "brand",
      "purchaseYear",
      "condition",
      "conditionDetails",
      "listingType",
      "images",
      "pickupLocation",
      "isNegotiable",
      "isUrgent",
      "isExchangeAllowed",
      "exchangeCategories",
      "exchangeCashAllowed",
      "inventory",
      "campusId",
      "categoryId",
      "subcategoryId",
      "customSubcategory",
    ];

    const filteredData: Partial<any> = {};
    for (const key of allowedKeys) {
      if (data[key] !== undefined) {
        filteredData[key] = data[key];
      }
    }

    if (filteredData.title !== undefined) {
      filteredData.title = sanitizeString(filteredData.title);
      if (!validateLength(filteredData.title, 3, 100)) {
        return { success: false, error: "Title must be between 3 and 100 characters." };
      }
    }

    if (filteredData.description !== undefined) {
      filteredData.description = sanitizeString(filteredData.description);
      if (!validateLength(filteredData.description, 10, 2000)) {
        return { success: false, error: "Description must be between 10 and 2000 characters." };
      }
    }

    if (filteredData.price !== undefined) {
      const priceVal = Number(filteredData.price);
      if (!validateRange(priceVal, 1, 1000000)) {
        return { success: false, error: "Price must be between ₹1 and ₹1,000,000." };
      }
      filteredData.price = priceVal;
    }

    if (filteredData.originalPrice !== undefined && filteredData.originalPrice !== null) {
      const origPriceVal = Number(filteredData.originalPrice);
      if (!validateRange(origPriceVal, 0, 1000000)) {
        return { success: false, error: "Original price must be between ₹0 and ₹1,000,000." };
      }
      filteredData.originalPrice = origPriceVal;
    }

    if (filteredData.brand) {
      filteredData.brand = sanitizeString(filteredData.brand);
      if (!validateLength(filteredData.brand, 1, 50)) {
        return { success: false, error: "Brand must be under 50 characters." };
      }
    }

    if (filteredData.pickupLocation !== undefined) {
      filteredData.pickupLocation = sanitizeString(filteredData.pickupLocation);
      if (!validateLength(filteredData.pickupLocation, 2, 200)) {
        return { success: false, error: "Pickup location must be between 2 and 200 characters." };
      }
    }

    if (filteredData.customSubcategory) {
      filteredData.customSubcategory = sanitizeString(filteredData.customSubcategory);
      if (!validateLength(filteredData.customSubcategory, 1, 100)) {
        return { success: false, error: "Custom subcategory must be under 100 characters." };
      }
    }

    if (Array.isArray(filteredData.exchangeCategories)) {
      filteredData.exchangeCategories = filteredData.exchangeCategories.map((c: string) => sanitizeString(c));
    }

    if (filteredData.images !== undefined) {
      if (!Array.isArray(filteredData.images) || filteredData.images.length === 0 || filteredData.images.length > MAX_LISTING_IMAGES) {
        return { success: false, error: "Add between 1 and 10 listing images." };
      }
      if (filteredData.images.some((img: unknown) => !isHttpsImageUrl(img))) {
        return { success: false, error: "Invalid image URL format." };
      }
    }

    if(filteredData.listingType!==undefined&&filteredData.listingType!==product.listingType)return {success:false,error:"Listing type cannot be changed. Create a new listing instead."};
    if(filteredData.categoryId&&filteredData.categoryId!==product.categoryId){const category=await prisma.category.findUnique({where:{id:filteredData.categoryId},select:{slug:true}});if(!category||["tickets-events","properties"].includes(category.slug))return {success:false,error:"Use the dedicated section for this category."};}
    // 3. Perform Update
    const updated = await prisma.product.update({
      where: { id: productId },
      data: {
        ...filteredData,
        updatedAt: new Date(),
      }
    });

    await logActivity({
      userId,
      actionType: "PRODUCT_EDITED",
      productId: productId,
      metadata: { changes: Object.keys(filteredData) }
    });

    invalidateCachePrefix("products:");
    invalidateCachePrefix("search:");
    invalidateCachePrefix("home:");

    // 3. Trigger Notification if price dropped
    if (data.price && data.price < product.price) {
      try {
        const wishlistedUsers = await prisma.wishlist.findMany({
          where: { productId },
          select: { userId: true }
        });

        if (wishlistedUsers.length > 0) {
          const { createNotification } = await import("@/lib/notifications-server");
          for (const item of wishlistedUsers) {
            await createNotification({
              userId: item.userId,
              type: "SYSTEM",
              title: "Price Drop Alert! 📉",
              content: `Price dropped for "${product.title}"! Now ₹${data.price.toLocaleString('en-IN')} (was ₹${product.price.toLocaleString('en-IN')})`,
              link: `/product/${productId}`
            });
          }
        }
      } catch (notifErr) {
        console.error("Failed to trigger price change notifications:", notifErr);
      }
    }

    return { success: true, product: updated };
  } catch (error: any) {
    console.error("Error updating product:", error);
    return { success: false, error: error.message || "Failed to update product" };
  }
}

export async function archiveProduct(productId: string, userId: string) {
  try {
    const actor = await requireSameUser(userId);
    userId = actor.uid;

    // 1. Verify Ownership
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { sellerId: true }
    });

    if (!product) {
      return { success: false, error: "Product not found" };
    }

    if (product.sellerId !== userId) {
      return { success: false, error: "Unauthorized: You do not own this listing" };
    }

    // 2. Soft Delete
    await prisma.product.update({
      where: { id: productId },
      data: { status: "ARCHIVED" }
    });

    await logActivity({
      userId,
      actionType: "PRODUCT_ARCHIVED",
      productId: productId
    });

    invalidateCachePrefix("products:");
    invalidateCachePrefix("search:");
    invalidateCachePrefix("home:");

    return { success: true };
  } catch (error: any) {
    console.error("Error archiving product:", error);
    return { success: false, error: error.message || "Failed to archive product" };
  }
}

export async function getProductsByIds(ids: string[]) {
  try {
    if (!Array.isArray(ids) || ids.length > 50 || ids.some(id => typeof id !== "string" || !id || id.length > 200)) return [];
    const viewer = await getCurrentDbUser();
    return await withRetry(() => prisma.product.findMany({
      where: {
        id: { in: ids },
        OR: [{ status: { in: ["LIVE", "RESERVED", "SOLD"] } }, ...(viewer && !viewer.isSuspended ? [{ sellerId: viewer.id }] : [])],
      },
      include: {
        seller: {
          select: {
            id: true,
            name: true,
            image: true,
            isVerified: true,
            profile: {
              select: {
                rating: true,
              }
            }
          }
        },
        category: { select: { name: true } }
      }
    }));
  } catch (error) {
    console.error("[Action:getProductsByIds] Error:", error);
    return [];
  }
}


export async function incrementProductViews(id: string) {
  try {
    await prisma.product.update({
      where: { id },
      data: { views: { increment: 1 } }
    });
  } catch (err) {
    console.error("Failed to increment views:", err);
  }
}
export async function markProductAsSold(productId: string, userId: string) {
  try {
    const actor = await requireSameUser(userId);
    userId = actor.uid;

    // 1. Verify Ownership
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { sellerId: true, title: true }
    });

    if (!product || product.sellerId !== userId) {
      return { success: false, error: "Unauthorized" };
    }

    // 2. Update Status
    await prisma.product.update({
      where: { id: productId },
      data: { status: "SOLD" }
    });

    await logActivity({
      userId,
      actionType: "PRODUCT_MARKED_SOLD",
      productId: productId
    });

    invalidateCachePrefix("products:");
    invalidateCachePrefix("search:");
    invalidateCachePrefix("home:");

    // 3. Notify Wishlisted Users
    try {
      const wishlistedUsers = await prisma.wishlist.findMany({
        where: { productId },
        select: { userId: true }
      });

      if (wishlistedUsers.length > 0) {
        const { createNotification } = await import("@/lib/notifications-server");
        for (const item of wishlistedUsers) {
          await createNotification({
            userId: item.userId,
            type: "SYSTEM",
            title: "Item Sold Out! 💨",
            content: `The item "${product.title}" in your wishlist has been sold.`,
            link: `/search`
          });
        }
      }
    } catch (notifErr) {
      console.error("Failed to trigger sold notifications:", notifErr);
    }

    return { success: true };
  } catch (error: any) {
    console.error("Error marking product as sold:", error);
    return { success: false, error: error.message };
  }
}
