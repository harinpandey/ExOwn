# Marketplace performance — Phase 4

Baseline: c9e7ef09e7d8c77e6c465fc64efdf4a5b6b0ad50. Separate branch; not included in previous production approval.

- Bound process-local cache to 256 completed entries and 128 tracked in-flight loads; prune expired entries, coalesce identical requests, prevent invalidated in-flight loads from repopulating cache. Excess distinct pending requests are not cached. Marketplace/campus prefixes use process-local TTLs to avoid stale Redis resurrection after existing synchronous invalidation. Shared Redis invalidation is a follow-up; cross-instance freshness is still TTL-bound.
- Cache campus directory resolution and throttle directory seeding to a five-minute process-local interval.
- Batch same-turn wishlist-card status queries (100 IDs maximum per authenticated action), reject stale responses, prevent duplicate toggle clicks and reconcile optimistic state with actual result. No persistent personal status cache.
- Normalize query parameters, cap search inputs, normalize cache keys, stabilize ranking candidate pool and tie-breaking, correct trending ordering and allow back navigation from empty pages. Relevance still ranks only the newest 100 matching candidates; scalable database ranking and precise total pagination remain follow-up.
- Stream news separately, lazy/decode news imagery, memoize campus context.
- Six added isolated regression tests. Pending CI, browser profiling, search/identity/wishlist regression, database query plans, distributed cache invalidation and real request/memory measurements. No schema or production changes in this patch.
