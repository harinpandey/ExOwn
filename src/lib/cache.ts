import "server-only";
import { createBoundedCache } from "@/lib/bounded-cache";

declare global {
  var __exownBoundedCache: ReturnType<typeof createBoundedCache> | undefined;
}
const localCache = globalThis.__exownBoundedCache ?? createBoundedCache();
globalThis.__exownBoundedCache = localCache;

async function upstashGet<T>(key: string): Promise<T | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  const response = await fetch(`${url.replace(/\/$/, "")}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(1500),
  });

  if (!response.ok) return null;
  const payload = await response.json();
  if (!payload?.result) return null;

  return JSON.parse(payload.result) as T;
}

async function upstashSet(key: string, value: unknown, ttlSeconds: number) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return;

  await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([["SET", key, JSON.stringify(value), "EX", ttlSeconds]]),
    cache: "no-store",
    signal: AbortSignal.timeout(1500),
  });
}

export async function getCached<T>(key: string, ttlSeconds: number, producer: () => Promise<T>): Promise<T> {
  // Existing invalidators are synchronous and process-local. Do not resurrect
  // invalidated marketplace rows from a stale Redis entry. Cross-instance
  // freshness remains bounded by each caller's TTL.
  const mutable = /^(products:|search:|home:|campus:)/.test(key);
  return localCache.get(key, ttlSeconds, async () => {
    if (!mutable) {
      try {
        const redisValue = await upstashGet<T>(key);
        if (redisValue !== null) return redisValue;
      } catch (error) {
        console.error("[cache] Redis read failed", error);
      }
    }
    const value = await producer();
    if (!mutable) {
      try {
        await upstashSet(key, value, ttlSeconds);
      } catch (error) {
        console.error("[cache] Redis write failed", error);
      }
    }
    return value;
  });
}

export function invalidateCachePrefix(prefix: string) {
  localCache.invalidate(prefix);
}
