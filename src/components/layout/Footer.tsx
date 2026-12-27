"use client";
import BrandLogo from "@/components/ui/BrandLogo";

import Link from "next/link";
import {
  Building2,
  Globe,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

const marketplaceLinks = [
  { label: "Buy Items", href: "/search?listingType=SELL" },
  { label: "Rent Items", href: "/search?listingType=RENT" },
  { label: "Exchange", href: "/search?exchange=true" },
  { label: "Student Housing", href: "/housing" },
  { label: "Roommates", href: "/roommates" },
  { label: "Campus Services", href: "/search?listingType=SERVICE" },
  { label: "Tickets", href: "/travel" },
  { label: "News", href: "/lpu-news" },
];

const categoryLinks = [
  { label: "Mobiles & Gadgets", href: "/search?category=mobiles-gadgets" },
  { label: "Laptops", href: "/search?category=computers-laptops" },
  { label: "Books", href: "/search?category=books-sports-hobbies" },
  { label: "Cycles", href: "/search?category=vehicles" },
  { label: "Furniture", href: "/search?category=furniture-hostel" },
  { label: "Gaming", href: "/search?category=gaming-entertainment" },
];

const companyLinks = [
  { label: "About ExOwn", href: "/about" },
  { label: "Advertise on ExOwn", href: "/advertise" },
  { label: "Safety Center", href: "/safety" },
  { label: "FAQ", href: "/faq" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Payments & refunds", href: "/refunds" },
  { label: "Cookies & browser storage", href: "/cookies" },
  { label: "Support & grievances", href: "/support" },
  { label: "Privacy Policy", href: "/privacy" },
];

const trustSignals = [
  { icon: ShieldCheck, label: "Campus-based discovery" },
  { icon: RefreshCw, label: "Exchange & rent support" },
  { icon: Building2, label: "Student housing listings" },
];

export default function Footer() {
  // The global footer is informational only. Keep listing actions in the
  // section header so the same action is not repeated in every experience.
  return (
    <footer className="exown-footer pb-20 pt-12 md:pb-12">
      <div className="container mx-auto px-4">

        {/* Main Grid */}
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">

          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" aria-label="ExOwn home">
              <BrandLogo/>
            </Link>
            <p className="text-sm leading-6 text-[#F3EEE8]/75">
              Exchange. Own. Repeat. A campus marketplace for students.
            </p>
            <div className="space-y-2">
              {trustSignals.map((s) => (
                <div key={s.label} className="flex items-center gap-2 text-xs font-semibold text-[#F3EEE8]/75">
                  <s.icon size={14} className="text-[#FFB19D]" />
                  {s.label}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3 pt-2">
              <a
                href="https://exown.in"
                target="_blank"
                rel="noreferrer"
                aria-label="ExOwn Website"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E4DCD3] bg-[#124F4B] text-[#F3EEE8]/75 transition hover:border-[#FF6845] hover:text-[#FFB19D]"
              >
                <Globe size={16} />
              </a>
            </div>
          </div>

          {/* Marketplace */}
          <div>
            <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-[#F3EEE8]/75">Marketplace</p>
            <ul className="space-y-3">
              {marketplaceLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm font-medium text-[#F3EEE8]/75 transition hover:text-[#FFB19D]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Categories */}
          <div>
            <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-[#F3EEE8]/75">Categories</p>
            <ul className="space-y-3">
              {categoryLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm font-medium text-[#F3EEE8]/75 transition hover:text-[#FFB19D]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-[#F3EEE8]/75">Company</p>
            <ul className="space-y-3">
              {companyLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm font-medium text-[#F3EEE8]/75 transition hover:text-[#FFB19D]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#E4DCD3] pt-8 sm:flex-row">
          <p className="text-xs font-medium text-[#F3EEE8]/75">
            &copy; {new Date().getFullYear()} ExOwn. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#F3EEE8]/75">
            <span>Made for students, by students</span>
            <span className="h-1 w-1 rounded-full bg-[#F3EEE8]/30" aria-hidden />
            <span className="text-[#FFB19D]">Exchange. Own. Repeat.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
