export function boundedInteger(value: unknown, fallback: number, max: number): number {
  const number = typeof value === "number" || typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(number) && number >= 1 ? Math.min(Math.floor(number), max) : fallback;
}

export function searchText(value: unknown, max = 200): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function searchPrice(value: unknown): number | undefined {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return undefined;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : undefined;
}

export function normalizeSearchParams(params: Record<string, string | string[] | undefined>) {
  const result: Record<string, string> = {};
  let details = 0;
  for (const [key, value] of Object.entries(params)) {
    if (["q", "category", "subcategory", "condition", "sort", "minPrice", "maxPrice", "listingType", "campus", "exchange", "movingOut", "page", "filter"].includes(key)) {
      const text = searchText(Array.isArray(value) ? value[0] : value);
      if (text) result[key] = text;
    } else if (/^detail_[a-zA-Z0-9_-]{1,64}$/.test(key) && details < 20) {
      const text = searchText(Array.isArray(value) ? value[0] : value);
      if (text) { result[key] = text; details++; }
    }
  }
  return result;
}
