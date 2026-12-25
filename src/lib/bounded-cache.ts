type Entry = { value: unknown; expiresAt: number };

/** Process-local bounded TTL/LRU cache. Invalidated pending loads cannot repopulate it. */
export function createBoundedCache(maxEntries = 256, maxPending = 128, now = Date.now) {
  const entries = new Map<string, Entry>();
  const pending = new Map<string, Promise<unknown>>();
  async function get<T>(key: string, ttlSeconds: number, producer: () => Promise<T>): Promise<T> {
    const existing = entries.get(key);
    if (existing && existing.expiresAt > now()) {
      entries.delete(key);
      entries.set(key, existing);
      return existing.value as T;
    }
    entries.delete(key);
    const current = pending.get(key);
    if (current) return current as Promise<T>;
    if (pending.size >= maxPending) return producer();
    const promise = Promise.resolve().then(producer).then(value => {
      if (pending.get(key) === promise && ttlSeconds > 0) {
        const timestamp = now();
        for (const [entryKey, entry] of entries) {
          if (entry.expiresAt <= timestamp) entries.delete(entryKey);
        }
        entries.set(key, { value, expiresAt: timestamp + ttlSeconds * 1000 });
        while (entries.size > maxEntries) {
          const oldest = entries.keys().next().value;
          if (oldest === undefined) break;
          entries.delete(oldest);
        }
      }
      return value;
    }).finally(() => {
      if (pending.get(key) === promise) pending.delete(key);
    });
    pending.set(key, promise);
    return promise;
  }
  function invalidate(prefix: string) {
    for (const key of entries.keys()) if (key.startsWith(prefix)) entries.delete(key);
    for (const key of pending.keys()) if (key.startsWith(prefix)) pending.delete(key);
  }
  return { get, invalidate, size: () => entries.size };
}
