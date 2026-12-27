import { Suspense } from "react";
import Link from "next/link";
import {
  Flame,
  Clock,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  Lock,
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
import CampusSpotlight from "@/components/home/CampusSpotlight";
import ProductShelf from "@/components/ui/ProductShelf";
import { SectionSkeleton } from "@/components/ui/ProductSkeleton";
import ScrollReveal from "@/components/ui/ScrollReveal";

export const dynamic = "force-dynamic";

const trustPillars = [
  {
    icon: ShieldCheck,
    title: "Campus Verified Profiles",
    description: "Every student profile displays authentic university email or student ID verification status.",
  },
  {
    icon: Lock,
    title: "Public Campus Meetups",
    description: "Built-in safety guidance encouraging daylight meetups at library foyers and campus food courts.",
  },
  {
    icon: CheckCircle2,
    title: "Zero Advance Transfers",
    description: "Transparent negotiation tools keeping students safe from online payment scams.",
  },
];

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

      <Suspense fallback={null}><CampusSpotlight /></Suspense>
      <Suspense fallback={<div className="container mx-auto px-4 py-7"><SectionSkeleton count={4} /></div>}><LpuNewsPreview /></Suspense>

      {/* 12. Trust & Safety Foundation Section */}
      <section className="container mx-auto px-4 py-14">
        <div className="rounded-3xl border border-[#17645F] bg-[#17645F] p-6 text-[#F3EEE8] shadow-[0_2px_10px_rgba(19,34,29,0.035)] sm:p-10">
          <div className="mb-8">
            <span className="inline-flex rounded-full bg-[#124F4B] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#F3EEE8]">Marketplace Integrity</span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#F3EEE8] sm:text-3xl">
              Built for Campus Trust & Safety
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#526663]">
              How ExOwn protects students and eliminates marketplace friction.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {trustPillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <ScrollReveal key={pillar.title} delay={trustPillars.indexOf(pillar) * 70}>
                  <div className="rounded-2xl border border-[#F3EEE8]/20 bg-[#124F4B] p-5">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center text-[#17645F]">
                      <Icon size={20} />
                    </div>
                    <h3 className="text-sm font-bold text-[#183B38]">
                      {pillar.title}
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-[#526663]">
                      {pillar.description}
                    </p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
