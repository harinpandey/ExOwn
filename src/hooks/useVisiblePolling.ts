"use client";

import { useCallback, useEffect, useRef } from "react";
import { createRefreshQueue } from "@/lib/refresh-queue";

/** Task must use isCurrent before applying asynchronous results. */
export function useVisiblePolling(
  task: (isCurrent: () => boolean) => Promise<void>,
  intervalMs: number,
  enabled = true,
) {
  const queue = useRef<ReturnType<typeof createRefreshQueue> | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const controller = createRefreshQueue(task);
    queue.current = controller;
    const poll = () => {
      if (document.visibilityState !== "hidden") {
        void controller.poll().catch((error) => console.error("Refresh failed:", error));
      }
    };
    poll();
    const timer = window.setInterval(poll, intervalMs);
    document.addEventListener("visibilitychange", poll);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
      controller.stop();
      if (queue.current === controller) queue.current = null;
    };
  }, [task, intervalMs, enabled]);

  return useCallback(() => queue.current?.refresh() ?? Promise.resolve(), []);
}
