/**
 * A single-flight refresh queue. Scheduled ticks are dropped while busy;
 * explicit refreshes coalesce into one trailing run (e.g. after a mutation).
 * Stopping invalidates in-flight results and cancels queued work.
 */
export function createRefreshQueue(task: (isCurrent: () => boolean) => Promise<void>) {
  let active = true;
  let pending = false;
  let running: Promise<void> | null = null;
  const isCurrent = () => active;

  function start(): Promise<void> {
    running = Promise.resolve().then(async () => {
      do {
        pending = false;
        if (active) await task(isCurrent);
      } while (active && pending);
    }).finally(() => { running = null; });
    return running;
  }

  return {
    poll(): Promise<void> {
      if (!active) return Promise.resolve();
      return running ?? start();
    },
    refresh(): Promise<void> {
      if (!active) return Promise.resolve();
      if (running) {
        pending = true;
        return running;
      }
      return start();
    },
    stop() {
      active = false;
      pending = false;
    },
  };
}
