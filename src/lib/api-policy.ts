import { CAMPUS_DIRECTORY } from "../config/campuses";

/** Keep the public API aligned with the existing campus directory. */
export function canonicalCampusSlug(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim() || value.length > 200) return null;
  const normalized = value.trim().toLowerCase();
  return CAMPUS_DIRECTORY.find(entry =>
    [entry.id, entry.name, entry.shortName].some(candidate => candidate.toLowerCase() === normalized)
  )?.id ?? null;
}

/** Never accept a token from the query string or fall back to a cookie for native clients. */
export function readBearerToken(header: string | null): string | null {
  if (!header || header.length > 8192) return null;
  const match = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(header);
  return match && match[0] === header ? match[1] : null;
}
