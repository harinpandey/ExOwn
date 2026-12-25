# Phase 1 stability patch

Baseline: 19b362bde40c8e0a8ebc17986e4e5dffa4db8e39. No production migration or credential change.

- PERF-001: serialize chat polling and immediate refreshes; skip hidden tabs; suppress unchanged message/context state. Full history still loads; incremental pagination and profiling remain follow-up.
- PERF-002: unsubscribe foreground FCM handlers and invalidate async initialization after user change.
- PERF-003: compute latest message and unread count per partner in PostgreSQL instead of transferring the entire message history. Benchmark query plans and existing indexes on staging.
- PERF-004: serialize notification polling, avoid unchanged notification updates, invalidate work on identity changes. Context splitting/memoization and mutation races remain follow-up.
- PERF-005: skip read-status writes when nothing fetched is unread; acknowledge only fetched IDs.
- PERF-006: serialize phone permission reads, fail closed on failed reads, retain 5-second visible polling for timely revocation. Verify grant/revoke with two isolated accounts.
- BUG-001/002: add authenticated subscription expiry route; use Vercel bearer header (legacy header remains supported); correct listing-expiry link to /profile.
- Regression: npm run test:stability; npm run lint; npm run build. Verify the SQL against isolated PostgreSQL; test cron against isolated data, not production.

Remaining: browser-based verification, complete source audit, security/payment review, incremental chat pagination, React profiling, memory and network baselines. No measured performance claim.
