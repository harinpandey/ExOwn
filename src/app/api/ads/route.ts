import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {postingFeesEnabled} from "@/lib/posting-quota";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const placement = searchParams.get("placement") || "HOMEPAGE";

  // Use only existing database placement values. Never fall back to unrelated paid campaigns.
  if (placement !== "HOMEPAGE" && placement !== "CATEGORY" && placement !== "SEARCH") {
    return NextResponse.json(
      { ads: [] },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  try {
    const now = new Date();
    const activeAds = await prisma.ad.findMany({
      where: {
        isActive: true,
        placement,
        ...(postingFeesEnabled()?{OR:[{target:null},{target:(searchParams.get("target")||"").slice(0,40)}]}:{}),
        startDate: { lte: now },
        endDate: { gte: now },
      },
      take: 3,
      orderBy: [{createdAt:"asc"},{id:"asc"}],
      select: {
        id: true,
        title: true,
        imageUrl: true,
        linkUrl: true,
        sponsorName: true,
      },
    });

    const ads = activeAds.map((ad) => ({
      id: ad.id,
      title: ad.title,
      description: `Discover this offer from ${ad.sponsorName || "our campus partner"}.`,
      sponsorName: ad.sponsorName || "Campus partner",
      imageUrl: ad.imageUrl,
      linkUrl: ad.linkUrl,
      cta: "Learn more",
      isSponsored: true,
    }));

    return NextResponse.json(
      { ads },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    // A missing or slow ads database must never blank the homepage promotion area.
    console.error("[PublicAds] Failed to load homepage campaigns:", error);
    return NextResponse.json(
      { ads: [] },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
