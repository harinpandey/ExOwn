"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import AccessibleDialog from "@/components/ui/AccessibleDialog";
import {
  BriefcaseBusiness,
  Home,
  House,
  KeyRound,
  MessageSquare,
  PackagePlus,
  Plus,
  RefreshCw,
  Search,
  Ticket,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function MobileNav() {
  const pathname = usePathname();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { user, isProfileComplete } = useAuth();
  useEffect(() => { setIsCreateOpen(false); }, [pathname]);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const close = () => { if (media.matches) setIsCreateOpen(false); };
    media.addEventListener("change", close);
    return () => media.removeEventListener("change", close);
  }, []);

  const getSellHref = (type?: "RENT" | "EXCHANGE" | "SERVICE" | "TICKET") => {
    const destination = type === "TICKET"
      ? "/sell?category=tickets-events"
      : type
        ? `/sell?type=${type}`
        : "/sell";
    if (!user) return `/login?redirect=${encodeURIComponent(destination)}`;
    if (!isProfileComplete) return `/complete-profile?redirect=${encodeURIComponent(destination)}`;
    return destination;
  };

  const navItems = [
    { name: "Home", icon: Home, href: "/" },
    { name: "Search", icon: Search, href: "/search" },
    { name: "Chat", icon: MessageSquare, href: "/chat" },
    { name: "Profile", icon: User, href: "/profile" },
  ];

  const createActions = [
    { label: "Post an Item", href: getSellHref(), icon: PackagePlus },
    { label: "Post a Rental", href: getSellHref("RENT"), icon: KeyRound },
    { label: "Post an Exchange", href: getSellHref("EXCHANGE"), icon: RefreshCw },
    { label: "Resell a Ticket", href: getSellHref("TICKET"), icon: Ticket },
    { label: "Find Student Housing", href: "/housing", icon: House },
    { label: "Roommate Finder", href: "/roommates", icon: User },
    { label: "Offer a Service", href: getSellHref("SERVICE"), icon: BriefcaseBusiness },
    { label: "Post a Request", href: user ? "/requests" : "/login?redirect=%2Frequests", icon: MessageSquare },
  ];

  if (/^\/chat\/[^/]+\/?$/.test(pathname)) return null;

  return (
    <>
      {isCreateOpen && (
        <AccessibleDialog label="Post something" onClose={() => setIsCreateOpen(false)} className="exown-dialog-menu">
              <div className="mb-3 flex items-center justify-between px-1">
                <div>
                  <p className="text-sm font-bold text-[#183B38]">Post Something</p>
                  <p className="text-xs text-[#526663]">Choose what you want to post.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="tap-target rounded-lg text-[#526663] hover:bg-[#F3EEE8] hover:text-[#17645F]"
                  aria-label="Close create menu"
                >
                  <X size={19} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {createActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <Link
                      key={action.label}
                      href={action.href}
                      onClick={() => setIsCreateOpen(false)}
                      className="flex items-center gap-3 rounded-xl border border-[#E4DCD3] bg-[#EFE5DA] px-3 py-2 text-sm font-semibold text-[#183B38] transition hover:border-[#D2C6BB] hover:bg-[#F3EEE8]"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E5EFEC] text-[#17645F]">
                        <Icon size={19} />
                      </span>
                      {action.label}
                    </Link>
                  );
                })}
              </div>
        </AccessibleDialog>
      )}


      <button
        type="button"
        onClick={() => setIsCreateOpen((value) => !value)}
        style={{ bottom: "calc(env(safe-area-inset-bottom) + 76px)" }}
        className="fixed left-1/2 z-50 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full border-4 border-[#F3EEE8] bg-[#FF6845] text-[#102A28] shadow-[0_3px_10px_rgba(19,34,29,0.12)] transition hover:bg-[#E95736] active:scale-95 lg:hidden"
        aria-label="Post something"
        aria-expanded={isCreateOpen}
      >
        <Plus size={24} className={isCreateOpen ? "rotate-45 transition-transform" : "transition-transform"} />
      </button>

      <nav
        aria-label="Main mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#E4DCD3] bg-[#F3EEE8] exown-mobile-nav pt-1.5 shadow-[0_-2px_10px_rgba(19,34,29,0.04)] lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 items-center px-2">
          {navItems.map((item) => (
            <MobileNavLink key={item.name} item={item} pathname={pathname} />
          ))}
        </div>
      </nav>
    </>
  );
}

function MobileNavLink({
  item,
  pathname,
}: {
  item: { name: string; icon: typeof Home; href: string };
  pathname: string;
}) {
  const Icon = item.icon;
  const isActive = item.href === "/" ? pathname === "/" : (pathname === item.href || pathname.startsWith(item.href + "/"));

  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={
        "mobile-nav-item relative mx-1 flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 transition active:scale-95 " +
        (isActive ? "bg-[#FF6845] text-[#102A28]" : "text-[#526663] hover:bg-[#E6DACE]")
      }
    >
      <Icon size={19} strokeWidth={isActive ? 2.2 : 1.8} />
      <span className="text-[10px] font-bold">{item.name}</span>
      {isActive && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#17645F]" />}
    </Link>
  );
}
