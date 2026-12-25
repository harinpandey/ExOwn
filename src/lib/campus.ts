import "server-only";

import { cookies } from "next/headers";

import prisma, { withRetry } from "@/lib/prisma";
import { CAMPUS_DIRECTORY } from "@/config/campuses";
import { getCached } from "@/lib/cache";

/**
 * Resolve the client-side campus label to the canonical database Campus.id.
 * Unknown or missing campuses return null; callers must not fall back to an
 * unscoped query because that could mix students from different universities.
 */
export async function resolveCampusId(campus?: string | null): Promise<string | null> {
  let value = campus?.trim() || "";

  // Server-rendered pages and older call sites may omit an explicit campus.
  // Use the same-site preference cookie in that case; never fall back to an
  // unscoped listing query.
  if (!value) {
    try {
      const cookieStore = await cookies();
      value = cookieStore.get("exown_selected_campus")?.value || "";
      try {
        value = value ? decodeURIComponent(value) : "";
      } catch {
        value = "";
      }
    } catch {
      value = "";
    }
  }

  if (!value) return null;
  const normalized = value.toLocaleLowerCase();
  const directoryEntry = CAMPUS_DIRECTORY.find((entry) =>
    [entry.id, entry.name, entry.shortName].some(
      (candidate) => candidate.toLocaleLowerCase() === normalized
    )
  );

  if (!directoryEntry) return null;

  try {
    const record = await getCached(`campus:directory:${directoryEntry.id}`, 60, () => withRetry(() =>
      prisma.campus.findFirst({
        where: {
          OR: [
            { slug: { equals: directoryEntry.id, mode: "insensitive" } },
            { name: { equals: directoryEntry.name, mode: "insensitive" } },
          ],
        },
        select: { id: true },
      })
    ));

    return record?.id ?? null;
  } catch (error) {
    console.error("[campus] Failed to resolve campus:", error);
    return null;
  }
}
