"use client";

import { useEffect } from "react";

export default function PwaRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !window.isSecureContext ||
        !("serviceWorker" in navigator)) return;
    // Never replace an unrelated worker already registered at the root.
    void (async () => {
      try {
        const scope = new URL("/", window.location.href).href;
        const registrations = await navigator.serviceWorker.getRegistrations();
        const existing = registrations.find(registration => registration.scope === scope);
        const worker = existing?.active || existing?.waiting || existing?.installing;
        if (worker && new URL(worker.scriptURL).pathname !== "/exown-sw.js") return;
        await navigator.serviceWorker.register("/exown-sw.js", { scope: "/", updateViaCache: "none" });
      } catch {
        // An unsupported or restricted browser can still use the website.
      }
    })();
  }, []);
  return null;
}
