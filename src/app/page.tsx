import { Suspense } from "react";
import Link from "next/link";
import {
  Flame,
  Clock,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import VisualCategoryRail from "@/components/home/VisualCategoryRail";
import CinematicHero from "@/components/home/CinematicHero";
import CampusQuickLinks from "@/components/home/CampusQuickLinks";
import LpuNewsPreview from "@/components/home/LpuNewsPreview";
import TrendingDeals from "@/components/home/TrendingDeals";
import MovingOutDeals from "@/components/home/MovingOutDeals";
import RecentlyAdded from "@/components/home/RecentlyAdded";
import PopularRentals from "@/components/home/PopularRentals";
import VerifiedSellers from "@/components/home/VerifiedSellers";
import RecentlyViewedSection from "@/components/home/RecentlyViewedSection";
import SponsoredPlacement from "@/components/ads/SponsoredPlacement";
import ProductShelf from "@/components/ui/ProductShelf";
import { SectionSkeleton } from "@/components/ui/ProductSkeleton";


export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <div className="exown-home exown-shell pb-16">
      {/* 1. Visual Category Rail (Merchandising Top Bar) */}
      <CinematicHero />
      <CampusQuickLinks />
      <VisualCategoryRail />

      {/* 8. Fresh Listings (Just Listed) */}
      <ProductShelf
        eyebrow="Latest Arrivals"
        icon={<Clock size={14} className="text-emerald-500" />}
        title="Latest on your campus"
        description="Recently added student listings."
        href="/search?sort=newest"
        action="Newest"
      >
        <Suspense fallback={<SectionSkeleton count={5} />}>
          <RecentlyAdded />
        </Suspense>
      </ProductShelf>

      <MovingOutDeals />
      <SponsoredPlacement placement="HOMEPAGE"/>

      {/* 4. Trending on Campus Shelf */}
      <ProductShelf
        eyebrow="Campus Activity"
        icon={<Flame size={14} className="text-[#FF6845]" />}
        title="Trending on Campus"
        description="Explore active listings from your university."
        href="/search?sort=trending"
        action="View All"
      >
        <Suspense fallback={<SectionSkeleton count={5} />}>
          <TrendingDeals />
        </Suspense>
      </ProductShelf>


      {/* 6. Recently Viewed Listings (If any stored locally) */}
      <RecentlyViewedSection />

      {/* 7. Verified Sellers Shelf */}
      <ProductShelf
        eyebrow="Trusted Members"
        icon={<ShieldCheck size={14} className="text-teal-500" />}
        title="Verified Seller Listings"
        description="Listings posted by peers with institutional identity verification."
        href="/search"
        action="Explore Verified"
      >
        <Suspense fallback={<SectionSkeleton count={5} />}>
          <VerifiedSellers />
        </Suspense>
      </ProductShelf>

      {/* 9. Popular Rentals Shelf */}
      <ProductShelf
        eyebrow="Flexible Terms"
        icon={<RefreshCw size={14} className="text-[#17645F]" />}
        title="Campus Rentals"
        description="Browse equipment and everyday essentials available to rent."
        href="/search?listingType=RENT"
        action="All Rentals"
      >
        <Suspense fallback={<SectionSkeleton count={5} />}>
          <PopularRentals />
        </Suspense>
      </ProductShelf>

      <Suspense fallback={<div className="container mx-auto px-4 py-7"><SectionSkeleton count={4} /></div>}><LpuNewsPreview /></Suspense>

      <section className="container mx-auto px-4 py-8"><div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-surface p-4"><div className="flex min-w-0 items-center gap-3"><ShieldCheck size={24} className="shrink-0 text-primary"/><div><h2 className="font-semibold">Trade with care</h2><p className="mt-1 text-sm text-muted-foreground">Check listing details, meet in a public place and avoid unexpected advance payments.</p></div></div><Link className="text-sm font-semibold text-primary underline" href="/safety">Safety tips</Link></div></section>
    </div>
  );
}
