import { NextRequest, NextResponse } from "next/server";
import prisma, { withRetry } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getCached, invalidateCachePrefix } from "@/lib/cache";
import { searchText } from "@/lib/search-params";
import { canonicalCampusSlug } from "@/lib/api-policy";
import { resolveCampusId } from "@/lib/campus";
import { MAX_LISTING_IMAGES, isHttpsImageUrl } from "@/lib/image-upload-policy";

export const dynamic = "force-dynamic";

const PRODUCT_SELECT = {
  id: true,
  title: true,
  description: true,
  price: true,
  originalPrice: true,
  brand: true,
  purchaseYear: true,
  condition: true,
  listingType: true,
  images: true,

  status: true,
  isUrgent: true,
  inventory: true,
  views: true,
  wishlistCount: true,
  isExchangeAllowed: true,
  exchangeCategories: true,
  exchangeCashAllowed: true,
  sellerId: true,
  categoryId: true,
  subcategoryId: true,
  campusId: true,
  createdAt: true,
  updatedAt: true,
  seller: {
    select: {
      id: true,
      name: true,
      image: true,
      isVerified: true,
      verificationLevel: true,
      isTrustedSeller: true,
      trustScore: true,
    },
  },
  category: {
    select: { id: true, name: true, slug: true },
  },
  subcategory: {
    select: { id: true, name: true, slug: true },
  },
  campus: {
    select: { id: true, name: true, slug: true },
  },
} as const;

function numberParam(value: string | null) {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function positiveInt(value: unknown, fallback: number, max: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(Math.floor(parsed), max);
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

const LISTING_TYPES = new Set(["SELL", "RENT", "SERVICE"]);
const CONDITIONS = new Set(["LIKE_NEW", "GOOD", "FAIR", "POOR"]);

function isValidListingType(value: string) {
  return !value || LISTING_TYPES.has(value);
}

function isValidCondition(value: string) {
  return !value || CONDITIONS.has(value);
}

export async function GET(req: NextRequest) {
  const limited = await enforceRateLimit(req, {
    namespace: "search",
    limit: 50,
    windowSeconds: 60,
  });
  if (limited) return limited;

  const { searchParams } = new URL(req.url);
  // The selected campus is a discovery scope, not an authentication boundary.
  // Never silently return every campus when the selection is missing or invalid.
  const explicitCampus = searchParams.get("campus");
  let selectedCampus = explicitCampus;
  if (selectedCampus === null) {
    const stored = req.cookies.get("exown_selected_campus")?.value;
    try { selectedCampus = stored ? decodeURIComponent(stored) : null; }
    catch { selectedCampus = null; }
  }
  const campusSlug = canonicalCampusSlug(selectedCampus);
  if (!campusSlug) {
    return NextResponse.json({ success: false, error: "Choose a valid campus" }, { status: 400 });
  }
  const campusId = await resolveCampusId(campusSlug);
  if (!campusId) {
    return NextResponse.json({ success: false, error: "Campus temporarily unavailable" }, { status: 503 });
  }
  const page = positiveInt(searchParams.get("page"), 1, 10_000);
  const pageSize = positiveInt(searchParams.get("pageSize") || searchParams.get("limit"), 24, 50);
  const search = searchText(searchParams.get("search") || searchParams.get("q"));
  const category = searchText(searchParams.get("category"));
  const listingType = (searchParams.get("listingType") || "").trim();
  const condition = (searchParams.get("condition") || "").trim();
  const minPrice = numberParam(searchParams.get("minPrice"));
  const maxPrice = numberParam(searchParams.get("maxPrice"));
  const sort = (searchParams.get("sort") || "newest").trim();

  if (!isValidListingType(listingType)) {
    return NextResponse.json({ success: false, error: "Invalid listingType" }, { status: 400 });
  }

  if (!isValidCondition(condition)) {
    return NextResponse.json({ success: false, error: "Invalid condition" }, { status: 400 });
  }

  if ((minPrice !== undefined && minPrice < 0) || (maxPrice !== undefined && maxPrice < 0)) {
    return NextResponse.json({ success: false, error: "Price filters must be non-negative" }, { status: 400 });
  }

  const cacheKey = `products:${JSON.stringify({ campusId, page, pageSize, search, category, listingType, condition, minPrice, maxPrice, sort })}`;

  try {
    const payload = await getCached(cacheKey, 30, async () => {
    const andFilters: any[] = [];

    if (search) {
      andFilters.push({
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
          { brand: { contains: search, mode: "insensitive" } },
          { category: { name: { contains: search, mode: "insensitive" } } },
        ],
      });
    }

    if (category) {
      andFilters.push({
        OR: [
          { categoryId: category },
          { category: { slug: category } },
        ],
      });
    }

    if (listingType) andFilters.push({ listingType });
    if (condition) andFilters.push({ condition });

    const priceFilter: Record<string, number> = {};
    if (minPrice !== undefined) priceFilter.gte = minPrice;
    if (maxPrice !== undefined) priceFilter.lte = maxPrice;
    if (Object.keys(priceFilter).length > 0) andFilters.push({ price: priceFilter });

    const where = {
      campusId,
      status: "LIVE",
      inventory: { gt: 0 },
      ...(andFilters.length > 0 ? { AND: andFilters } : {}),
    } as any;

    const orderBy =
      sort === "price_asc"
        ? [{ price: "asc" as const }]
        : sort === "price_desc"
          ? [{ price: "desc" as const }]
          : sort === "popular" || sort === "trending"
            ? [{ views: "desc" as const }, { createdAt: "desc" as const }]
            : [{ createdAt: "desc" as const }];

    const [data, total] = await Promise.all([
      withRetry(() => prisma.product.findMany({
        where,
        orderBy: [...orderBy, { id: "desc" as const }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: PRODUCT_SELECT,
      })),
      withRetry(() => prisma.product.count({ where })),
    ]);

    return {
      data,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
    });

    return NextResponse.json({ success: true, ...payload });
  } catch (error) {
    console.error("[api/products] Fetch failed", error);
    return NextResponse.json({ success: false, error: "Product service unavailable" }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const limited = await enforceRateLimit(req, {
    namespace: "products:write",
    limit: 20,
    windowSeconds: 60,
  });
  if (limited) return limited;

  try {
    const currentUser = await requireUser();
    const body = await req.json();
    const sellerId = stringValue(body.sellerId) || currentUser.uid;

    if (sellerId !== currentUser.uid) {
      return NextResponse.json({ success: false, error: "Seller must match authenticated user" }, { status: 403 });
    }

    const title = stringValue(body.title);
    const description = stringValue(body.description);
    const categoryId = stringValue(body.categoryId);
    const campusId = stringValue(body.campusId);
    const pickupLocation = stringValue(body.pickupLocation || body.location);
    const price = Number(body.price);
    const inventory = positiveInt(body.inventory, 1, 10_000);
    const listingType = stringValue(body.listingType) || "SELL";
    const condition = stringValue(body.condition) || "GOOD";

    if (!title || !description || !categoryId || !campusId || !pickupLocation) {
      return NextResponse.json({ success: false, error: "Missing required product fields" }, { status: 400 });
    }

    if (title.length < 3 || title.length > 100) {
      return NextResponse.json({ success: false, error: "Title must be between 3 and 100 characters" }, { status: 400 });
    }

    if (description.length < 10 || description.length > 2000) {
      return NextResponse.json({ success: false, error: "Description must be between 10 and 2000 characters" }, { status: 400 });
    }

    if (!Number.isFinite(price) || price <= 0 || price > 1_000_000) {
      return NextResponse.json({ success: false, error: "Price must be between 1 and 1,000,000" }, { status: 400 });
    }

    if (!isValidListingType(listingType)) {
      return NextResponse.json({ success: false, error: "Invalid listingType" }, { status: 400 });
    }

    if (!isValidCondition(condition)) {
      return NextResponse.json({ success: false, error: "Invalid condition" }, { status: 400 });
    }

    if (
      !Array.isArray(body.images) ||
      body.images.length === 0 ||
      body.images.length > MAX_LISTING_IMAGES ||
      body.images.some((image: unknown) => !isHttpsImageUrl(image))
    ) {
      return NextResponse.json({ success: false, error: "At least one product image is required" }, { status: 400 });
    }

    const {createProduct}=await import("@/actions/product");
    const result=await createProduct({
        title,
        description,
        price,
        originalPrice: body.originalPrice ? Number(body.originalPrice) : undefined,
        brand: stringValue(body.brand)||undefined,
        purchaseYear: body.purchaseYear?Number(body.purchaseYear):undefined,
        condition,
        conditionDetails:body.conditionDetails,
        listingType:listingType as "SELL"|"RENT"|"SERVICE",
        images:body.images,
        location:pickupLocation,
        inventory,
        isNegotiable:Boolean(body.isNegotiable),isUrgent:Boolean(body.isUrgent),
        isExchangeAllowed:Boolean(body.isExchangeAllowed),
        exchangeCategories:Array.isArray(body.exchangeCategories)?body.exchangeCategories.filter((item:unknown)=>typeof item==="string"):[],
        exchangeCashAllowed:Boolean(body.exchangeCashAllowed),categoryId,
        subcategoryId:stringValue(body.subcategoryId)||undefined,campusId,
        customSubcategory:stringValue(body.customSubcategory)||undefined,
    });
    if(!result.success||!result.productId)return NextResponse.json({success:false,error:result.error||"Could not publish listing"},{status:400});
    const product=await prisma.product.findUniqueOrThrow({where:{id:result.productId},select:PRODUCT_SELECT});

    invalidateCachePrefix("products:");
    invalidateCachePrefix("home:");

    return NextResponse.json({ success: true, data: product }, { status: 201 });
  } catch (error: any) {
    const status = error.message === "Unauthorized" ? 401 : error.message === "Forbidden: Account is suspended" ? 403 : 500;
    console.error("[api/products] Create failed", error);
    return NextResponse.json({ success: false, error: status === 401 ? "Unauthorized" : status === 403 ? "Account is suspended" : "Failed to create product" }, { status });
  }
}
