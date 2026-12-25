# Phase 6 — Database performance and consistency

Stacked on 9a157096324ff2d09f872646b038f9ef1e892d3b (Phases 4–5). No production schema or data changes.

## Findings and changes
- Message has no secondary indexes in the source schema. Add composite indexes matching pair/cursor queries and unread counts. Add targeted indexes for notification lists/counts, campus product shelves, reverse wishlist lookups, recent activity and subscription expiration.
- Notification provider previously made three authenticated action calls per poll, and adjusted global counts using only the latest 50 records. One authenticated snapshot now returns the same three values in a repeatable-read transaction; after mutations refresh from server truth. Still three database queries, not one. Memoize provider value and callbacks.
- Wishlist writes and counters previously committed separately. Serialize per-product changes by locking the product row and recompute the counter in the same transaction. Retrying only confirmed rolled-back conflicts avoids double toggles after ambiguous failures.
- Listing expiry previously loaded every eligible row plus full seller records, then started all updates concurrently. Now archive and notify atomically in batches of 100, max 1,000 per invocation, preserving the existing 30-day rule and ARCHIVED status. Response reports remaining backlog. Large backlogs need more scheduled runs.
- Recently viewed now filters in PostgreSQL before grouping/limiting, returns public card fields only, caps limit at 24; view count and activity writes are transactional. Profile settings update canonical account and profile atomically. Narrow generic database retry to explicit connection-acquisition errors; retain the existing Prisma singleton.
- CI adds a disposable PostgreSQL 16 service; db push is restricted to explicit localhost exown_ci credentials in CI, not production. Integration tests cover concurrent wishlist changes, notification counts/isolation, expiry and index existence. Unit test covers retry policy.

## Index rollout
The repository uses additive SQL rather than a migration history. Review `prisma/performance-indexes-additive.sql` and rollback counterpart, take a backup, compare existing indexes (including definitions), run each statement individually using a direct PostgreSQL connection outside a transaction, verify index validity and EXPLAIN (ANALYZE, BUFFERS) with staging fixtures. No automatic production migration. Extra indexes cost storage/writes; benchmark before deciding to apply all. CI db push verifies schema indexes, not concurrent SQL rollout itself.

## Pending
CI result, actual production query plans, database pool telemetry, full browser regression, distributed cache invalidation, remaining authorization review (including notification creation), full-text search beyond the 100-candidate relevance cap. No production benchmark or claim of measured speedup.
