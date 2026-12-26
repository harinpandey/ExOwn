import ObjectExplorerButton from "@/components/objects/ObjectExplorerButton";
import { collectionForRoute } from "@/components/objects/catalog";
import { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionHeaderProps {
  eyebrow?: string;
  icon?: ReactNode;
  title: string;
  description?: string;
  href?: string;
  action?: string;
}

export default function SectionHeader({
  eyebrow,
  icon,
  title,
  description,
  href,
  action = "View all",
}: SectionHeaderProps) {
  const isMovingOut = title === "Moving Out Deals";

  return (
    <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div className="min-w-0">
        {eyebrow && (
          <div className="mb-2">
            <span className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] " + (
              isMovingOut ? "bg-[#FEF3C7] text-[#92400E]" : "bg-[#E5EFEC] text-[#17645F]"
            )}>
              {icon}
              {eyebrow}
            </span>
          </div>
        )}
        <h2 className="exown-section-title font-extrabold tracking-tight text-[#183B38]">
          {title}
        </h2>
        {description && (
          <p className="exown-hero-support mt-1.5 max-w-2xl text-sm leading-6 text-[#526663]">
            {description}
          </p>
        )}
      </div>

      {href && (
        <div className="flex flex-wrap items-center gap-2"><ObjectExplorerButton collection={collectionForRoute(href.split("?")[0],href.split("?")[1]||"")} label={"Explore "+title+" objects in 3D"}/><Link
          href={href}
          className="marketplace-button-outline inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold"
        >
          <span>{action}</span>
          <ArrowRight size={14} />
        </Link></div>
      )}
    </div>
  );
}
