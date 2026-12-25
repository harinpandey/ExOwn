"use client";

import { useCompare } from "@/context/CompareContext";
import { motion, AnimatePresence } from "framer-motion";
import { BarChart2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export default function CompareBar() {
  const { items, clearCompare } = useCompare();
  const pathname = usePathname();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted || items.length === 0 || pathname === "/compare" || /^\/chat\/[^/]+\/?$/.test(pathname)) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="exown-compare-bar fixed left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-2xl"
      >
        <div className="rounded-2xl border border-[#E4DCD3] bg-[#EFE5DA] p-4 shadow-[0_4px_16px_rgba(19,34,29,0.08)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-primary/10 text-primary rounded-xl hidden sm:block">
              <BarChart2 size={24} />
            </div>
            <div>
              <p className="font-bold text-sm">Compare Products</p>
              <p className="text-xs text-gray-500">{items.length} of 3 selected</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={clearCompare}
              className="min-h-11 px-2 text-xs font-semibold text-[#526663] transition-colors hover:text-[#17645F]"
            >
              Clear All
            </button>
            <Link 
              href="/compare"
              aria-disabled={items.length < 2}
              tabIndex={items.length < 2 ? -1 : 0}
              className={`min-h-11 px-3 sm:px-6 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-all shadow-lg ${
                items.length < 2 
                ? 'bg-[#EEF3F0] text-[#82918B] cursor-not-allowed' 
                : 'bg-[#17645F] text-white hover:bg-[#124F4B]'
              }`}
              onClick={(e) => items.length < 2 && e.preventDefault()}
            >
              Compare Now
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
