import ObjectExplorerButton from "@/components/objects/ObjectExplorerButton";
import { collectionForRoute } from "@/components/objects/catalog";
import { SlidersHorizontal } from "lucide-react";
import ProductCard from "@/components/ui/ProductCard";
import { searchProducts } from "@/actions/product";
import { resolveCampus } from "@/actions/location";
import { parseSearchIntent } from "@/lib/search-intent";
import SortSelect from "@/components/ui/SortSelect";
import Link from "next/link";
import { cookies } from "next/headers";
import SearchSidebar from "@/components/search/SearchSidebar";
import EmptyState from "@/components/ui/EmptyState";
import SearchMomentsTrigger from "@/components/search/SearchMomentsTrigger";
import { boundedInteger, normalizeSearchParams, searchPrice } from "@/lib/search-params";

export const dynamic = "force-dynamic";

const formatFilterLabel = (value: string) =>
  value.replace(/[-_]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    [key: string]: string | string[] | undefined;
    q?: string;
    category?: string;
    subcategory?: string;
    condition?: string;
    sort?: string;
    minPrice?: string;
    maxPrice?: string;
    listingType?: string;
    campus?: string;
    exchange?: string;
    movingOut?: string;
    page?: string;
  }>;
}) {
  const params = normalizeSearchParams(await searchParams);
  const rawQuery = params.q || "";
  const requestedCategorySlug = params.category || "";
  const categorySlug = ["bikes-transport", "cars"].includes(requestedCategorySlug)
    ? "vehicles"
    : requestedCategorySlug;
  const requestedSubcategorySlug = params.subcategory || "";
  const legacyVehicleSubcategories: Record<string, string> = {
    bicycle: "cycles",
    bike: "cycles",
    helmet: "helmets",
    "car-accessories": "accessories",
  };
  const subcategorySlug = legacyVehicleSubcategories[requestedSubcategorySlug] || requestedSubcategorySlug;
  const detailFilters = Object.fromEntries(
    Object.entries(params)
      .filter(([key, value]) => key.startsWith("detail_") && value !== undefined && value !== "")
      .map(([key, value]) => [key.slice("detail_".length), value as string])
  );
  const sort = params.sort || "";
  const cookieStore = await cookies();
  let savedCampus = cookieStore.get("exown_selected_campus")?.value || "";
  try {
    savedCampus = savedCampus ? decodeURIComponent(savedCampus) : "";
  } catch {
    savedCampus = "";
  }
  const rawCampus = params.campus || savedCampus || "Lovely Professional University";
  const page = boundedInteger(params.page, 1, 1000);
  const pageSize = 24;

  // Deterministic search intent extraction
  const intent = parseSearchIntent(rawQuery);
  const effectiveQuery = intent.textQuery;
  const searchTokens = intent.tokens;

  // Explicit URL parameters remain strictly authoritative over parsed intent
  const condition = params.condition || intent.condition || "";
  const listingType = (params.listingType || intent.listingType || "") as any;
  const isExchange = params.exchange !== undefined ? params.exchange === "true" : (intent.exchange ?? false);
  const isMovingOut = params.movingOut === "true";
  const minPrice = searchPrice(params.minPrice !== undefined ? params.minPrice : intent.minPrice);
  const maxPrice = searchPrice(params.maxPrice !== undefined ? params.maxPrice : intent.maxPrice);

  // Resolve campus safely against DB (accepts exact ID, slug, or campus name)
  const resolvedCampusObj = rawCampus ? await resolveCampus(rawCampus) : null;
  // If rawCampus is specified but does not resolve to any DB campus, pass non-matching sentinel so no cross-campus leak occurs
  const effectiveCampusId = rawCampus ? (resolvedCampusObj?.id || "invalid_campus_filter") : undefined;
  const campusLabel = resolvedCampusObj?.name || rawCampus;

  const activeFilters = [
    params.campus && { label: `Campus: ${campusLabel}`, param: "campus" },
    categorySlug && { label: `Category: ${categorySlug === "accessories" ? "Accessories" : formatFilterLabel(categorySlug)}`, param: "category" },
    subcategorySlug && { label: `Type: ${formatFilterLabel(subcategorySlug)}`, param: "subcategory" },
    condition && { label: `Condition: ${condition.replace("_", " ")}`, param: "condition" },
    listingType && listingType !== "RENT" && { label: `Listing: ${listingType === "SERVICE" ? "Services" : "For sale"}`, param: "listingType" },
    isExchange && { label: "Exchange Only", param: "exchange" },
    isMovingOut && { label: "Moving Out Deals", param: "movingOut" },
    minPrice !== undefined && { label: `Min: ₹${minPrice.toLocaleString("en-IN")}`, param: "minPrice" },
    maxPrice !== undefined && { label: `Max: ₹${maxPrice.toLocaleString("en-IN")}`, param: "maxPrice" },
    ...Object.entries(detailFilters).map(([key, value]) => ({
      label: `${formatFilterLabel(key)}: ${value === "true" ? "Yes" : value === "false" ? "No" : value}`,
      param: `detail_${key}`,
    })),
  ].filter(Boolean) as { label: string; param: string }[];

  let results: any[] = [];
  try {
    results = await searchProducts({
      query: effectiveQuery,
      tokens: searchTokens,
      categorySlug,
      subcategorySlug,
      condition,
      listingType,
      minPrice,
      maxPrice,
      detailFilters,
      sortBy: sort,
      campusId: effectiveCampusId,
      exchange: isExchange,
      movingOut: isMovingOut,
      page,
      pageSize,
    });
  } catch (err) {
    console.error("[SearchPage] DB fetch failed:", err);
  }

  return (
    <div className="exown-search-page container mx-auto px-4 py-6 text-foreground">
      <div className="exown-page-intro flex flex-wrap items-start justify-between gap-3"><div><p className="exown-kicker">ExOwn marketplace</p><h1>{listingType === "RENT" ? "Find rentals" : isExchange ? "Exchange items" : listingType === "SERVICE" ? "Find campus services" : rawQuery ? "Search results" : "Explore the marketplace"}</h1><p>Find items and services from your selected campus.</p></div><ObjectExplorerButton collection={collectionForRoute("/search",new URLSearchParams({listingType:listingType||"",exchange:isExchange?"true":"",category:categorySlug||""}).toString())} label="Explore search category in 3D"/></div>
      <SearchMomentsTrigger query={effectiveQuery} category={categorySlug} listingType={listingType} />
      <div className="flex flex-col gap-4 md:flex-row md:gap-6">

        {/* Category-aware filter panel */}
        <SearchSidebar
          initialCategory={categorySlug}
          initialSubcategory={subcategorySlug}
          initialCondition={condition}
          initialMinPrice={params.minPrice || ""}
          initialMaxPrice={params.maxPrice || ""}
          initialListingType={params.listingType || ""}
          initialDetails={detailFilters}
          query={rawQuery}
        />

        <div className="min-w-0 flex-1">
          {/* Global search keeps general listing modes; category pages use their own focused filters. */}
          {!categorySlug && listingType !== "RENT" && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              {[
                { label: "All", href: getModeUrl(params, { listingType: undefined, exchange: undefined }) },
                { label: "Buy", href: getModeUrl(params, { listingType: "SELL", exchange: undefined }) },
                { label: "Rent", href: getModeUrl(params, { listingType: "RENT", exchange: undefined }) },
                { label: "Exchange Only", href: getModeUrl(params, { listingType: undefined, exchange: "true" }) },
                { label: "Services", href: getModeUrl(params, { listingType: "SERVICE", exchange: undefined }) },
              ].map((mode) => {
                const isActive =
                  mode.label === "All"
                    ? !listingType && !isExchange
                    : mode.label === "Buy"
                    ? listingType === "SELL" && !isExchange
                    : mode.label === "Rent"
                    ? listingType === "RENT" && !isExchange
                    : mode.label === "Exchange Only"
                    ? isExchange
                    : mode.label === "Services"
                    ? listingType === "SERVICE" && !isExchange
                    : false;

                return (
                  <Link
                    key={mode.label}
                    href={mode.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                      isActive
                        ? "bg-primary text-white shadow-sm"
                        : "border border-[#E4DCD3] bg-[#EFE5DA] text-[#526663] hover:bg-[#E6DACE] dark:border-white/10 dark:bg-[#F3EEE8]/[0.04] dark:text-white/70 dark:hover:bg-[#F3EEE8]/[0.08]"
                    }`}
                  >
                    {mode.label}
                  </Link>
                );
              })}
            </div>
          )}

          {activeFilters.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              {activeFilters.map((filter) => {
                const updatedParams = { ...params };
                delete updatedParams[filter.param];
                delete updatedParams.page;
                const searchStr = new URLSearchParams(
                  Object.entries(updatedParams).filter(([, value]) => Boolean(value)) as [string, string][]
                ).toString();

                return (
                  <span
                    key={filter.param}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DCD3] bg-[#E1D3C5] px-3 py-1.5 text-xs font-bold text-[#526663] dark:border-white/10 dark:bg-[#F3EEE8]/[0.04] dark:text-white/62"
                  >
                    {filter.label}
                    <Link
                      href={searchStr ? `/search?${searchStr}` : "/search"}
                      className="ml-1 text-gray-400 hover:text-[#526663] dark:hover:text-white"
                      aria-label={`Remove ${filter.label}`}
                    >
                      &times;
                    </Link>
                  </span>
                );
              })}
              <Link
                href={listingType === "RENT"
                  ? `/search?listingType=RENT${rawQuery ? `&q=${encodeURIComponent(rawQuery)}` : ""}${rawCampus ? `&campus=${encodeURIComponent(rawCampus)}` : ""}`
                  : rawQuery ? `/search?q=${encodeURIComponent(rawQuery)}` : "/search"}
                className="rounded-lg px-3 py-1.5 text-xs font-black text-primary hover:bg-primary/10"
              >
                Clear all filters
              </Link>
            </div>
          )}

          <div className="mb-6 flex flex-col justify-between items-start gap-4 sm:flex-row sm:items-center">
            <div className="text-sm font-semibold text-gray-600 dark:text-white/52">
              Showing <span className="font-black text-[#183B38] dark:text-white">{results.length}</span> results
              {rawQuery && (
                <span>
                  {" "}for &ldquo;<span className="font-black text-[#183B38] dark:text-white">{effectiveQuery}</span>&rdquo;
                  {effectiveQuery.toLowerCase() !== rawQuery.toLowerCase() && (
                    <span className="ml-1 text-xs text-gray-400 dark:text-white/40">
                      (from &ldquo;{rawQuery}&rdquo;)
                    </span>
                  )}
                </span>
              )}
            </div>

            <form method="GET" action="/search" aria-label="Sort search results">
              {rawQuery && <input type="hidden" name="q" value={rawQuery} />}
              {categorySlug && <input type="hidden" name="category" value={categorySlug} />}
              {subcategorySlug && <input type="hidden" name="subcategory" value={subcategorySlug} />}
              {condition && <input type="hidden" name="condition" value={condition} />}
              {listingType && <input type="hidden" name="listingType" value={listingType} />}
              {isExchange && <input type="hidden" name="exchange" value="true" />}
              {isMovingOut && <input type="hidden" name="movingOut" value="true" />}
              {params.minPrice && <input type="hidden" name="minPrice" value={params.minPrice} />}
              {params.maxPrice && <input type="hidden" name="maxPrice" value={params.maxPrice} />}
              {rawCampus && <input type="hidden" name="campus" value={rawCampus} />}
              {Object.entries(detailFilters).map(([key, value]) => (
                <input key={key} type="hidden" name={`detail_${key}`} value={value} />
              ))}
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={18} className="text-gray-400 dark:text-white/45" />
                <SortSelect defaultValue={sort} />
              </div>
            </form>
          </div>

          {results.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4">
              {results.map((product) => (
                <ProductCard
                  key={product.id}
                  id={product.id}
                  title={product.title}
                  price={product.price}
                  image={product.images?.[0] || ""}
                  createdAt={product.createdAt}
                  isUrgent={product.isUrgent}
                  listingType={product.listingType as any}
                  condition={product.condition}
                  isVerified={product.seller?.isVerified || false}
                  categoryId={product.categoryId}
                  subcategoryId={product.subcategoryId || ""}
                  sellerId={product.sellerId}
                  seller={product.seller as any}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No matching listings found"
              description={rawQuery ? `We couldn't find any items matching "${rawQuery}". Try clearing filters, changing category, or expanding your price range.` : "No items are currently available for these filters."}
              actionLabel="Clear filters"
              actionHref="/search"
              secondaryActionLabel="Create listing"
              secondaryActionHref="/sell"
            />
          )}

          {(results.length > 0 || page > 1) && (
            <div className="mt-10 flex items-center justify-between">
              <Link
                href={{
                  pathname: "/search",
                  query: { ...params, page: Math.max(1, page - 1).toString() },
                }}
                aria-disabled={page <= 1}
                tabIndex={page <= 1 ? -1 : undefined}
                className={`rounded-xl border border-[#E4DCD3] px-5 py-3 text-sm font-bold text-[#526663] dark:border-white/10 dark:text-white ${page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-[#E1D3C5] dark:hover:bg-[#F3EEE8]/[0.06]"}`}
              >
                &larr; Previous
              </Link>
              <span className="text-sm font-bold text-gray-500 dark:text-white/45">Page {page}</span>
              <Link
                href={{
                  pathname: "/search",
                  query: { ...params, page: (page + 1).toString() },
                }}
                aria-disabled={results.length < pageSize || page >= 1000}
                tabIndex={results.length < pageSize || page >= 1000 ? -1 : undefined}
                className={`rounded-xl border border-[#E4DCD3] px-5 py-3 text-sm font-bold text-[#526663] dark:border-white/10 dark:text-white ${results.length < pageSize || page >= 1000 ? "pointer-events-none opacity-40" : "hover:bg-[#E1D3C5] dark:hover:bg-[#F3EEE8]/[0.06]"}`}
              >
                Next &rarr;
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function getModeUrl(
  currentParams: Record<string, string | undefined>,
  overrides: { listingType?: string; exchange?: string }
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(currentParams)) {
    if (value && key !== "listingType" && key !== "exchange" && key !== "page") {
      params.set(key, value);
    }
  }
  if (overrides.listingType) params.set("listingType", overrides.listingType);
  if (overrides.exchange) params.set("exchange", overrides.exchange);
  const queryString = params.toString();
  return queryString ? `/search?${queryString}` : "/search";
}
