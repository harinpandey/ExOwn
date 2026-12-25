"use client";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

export default function ClientLayoutWrapper({ marketplaceShell }: { children: ReactNode; marketplaceShell: ReactNode }) {
  const pathname = usePathname();
  const isChatRoom = /^\/chat\/[^/]+\/?$/.test(pathname);
  return <div className={`exown-layout${isChatRoom ? " exown-chat-layout" : ""}`}>{marketplaceShell}</div>;
}
