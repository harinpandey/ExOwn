import { NextRequest, NextResponse } from "next/server";
import prisma, { withRetry } from "@/lib/prisma";
import { canonicalCampusSlug } from "@/lib/api-policy";
import { resolveCampusId } from "@/lib/campus";
import { PRODUCT_SELECT } from "@/lib/public-product-select";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

/** Public detail for active listings in the selected campus; no private contact fields. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const limited = await enforceRateLimit(req, { namespace: "native:listing-detail", limit: 60, windowSeconds: 60 });
  if (limited) return limited;
  const { id } = await params;
  const campus = canonicalCampusSlug(req.nextUrl.searchParams.get("campus"));
  if (!campus || !id || id.length > 128 || !/^[A-Za-z0-9_-]+$/.test(id)) {
    return NextResponse.json({ success: false, error: "Choose a valid campus and listing" }, { status: 400, headers });
  }
  const campusId = await resolveCampusId(campus);
  if (!campusId) return NextResponse.json({ success: false, error: "Campus temporarily unavailable" }, { status: 503, headers });
  try {
    const data = await withRetry(() => prisma.product.findFirst({
      where: { id, campusId, status: "LIVE", inventory: { gt: 0 } },
      select: PRODUCT_SELECT
    }));
    if (!data) return NextResponse.json({ success: false, error: "Listing not found" }, { status: 404, headers });
    return NextResponse.json({ success: true, data }, { headers });
  } catch {
    console.error("[api/v1/listings/detail] Lookup failed");
    return NextResponse.json({ success: false, error: "Listing service unavailable" }, { status: 503, headers });
  }
}
