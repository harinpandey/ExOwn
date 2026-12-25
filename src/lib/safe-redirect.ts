/** Accept same-site absolute paths only; never navigate to a client-supplied origin. */
export function safeInternalRedirect(value: unknown, blocked: string[] = []): string {
  if (typeof value !== "string" || value.length > 2048 || !value.startsWith("/") ||
      value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value)) return "/";
  try {
    const base = "https://exown.invalid";
    const url = new URL(value, base);
    if (url.origin !== base) return "/";
    const path = decodeURIComponent(url.pathname);
    if (path.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(path) ||
        /%(?:2f|5c|0[0-9a-f]|1[0-9a-f]|7f)/i.test(path)) return "/";
    const normalized = new URL(path, base);
    if (normalized.origin !== base || blocked.some(route => normalized.pathname === route || normalized.pathname.startsWith(route + "/"))) return "/";
    return url.pathname + url.search + url.hash;
  } catch { return "/"; }
}

export function isPublicListingStatus(status: string): boolean {
  return status === "LIVE" || status === "RESERVED" || status === "SOLD";
}
