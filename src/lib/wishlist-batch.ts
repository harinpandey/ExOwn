type Waiter = { resolve: (value: boolean) => void; reject: (error: unknown) => void };

/** Batch same-turn card lookups by account. No persistent personal-data cache. */
export function createWishlistBatcher(fetchStatuses: (userId: string, productIds: string[]) => Promise<string[]>) {
  const batches = new Map<string, Map<string, Waiter[]>>();
  async function flush(userId: string) {
    const batch = batches.get(userId);
    batches.delete(userId);
    if (!batch) return;
    const ids = [...batch.keys()];
    for (let offset = 0; offset < ids.length; offset += 100) {
      const chunk = ids.slice(offset, offset + 100);
      try {
        const saved = new Set(await fetchStatuses(userId, chunk));
        for (const id of chunk) for (const waiter of batch.get(id) || []) waiter.resolve(saved.has(id));
      } catch (error) {
        for (const id of chunk) for (const waiter of batch.get(id) || []) waiter.reject(error);
      }
    }
  }
  return (userId: string, productId: string) => new Promise<boolean>((resolve, reject) => {
    let batch = batches.get(userId);
    if (!batch) {
      batch = new Map();
      batches.set(userId, batch);
      setTimeout(() => { void flush(userId); }, 0);
    }
    const waiters = batch.get(productId) || [];
    waiters.push({ resolve, reject });
    batch.set(productId, waiters);
  });
}
