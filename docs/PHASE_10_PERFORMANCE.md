# Phase 10 — Performance baseline and release gates

Baseline: Phase 9 plus Ubuntu 24.04 runner fix (d7be44f8eafb94e6dea8a862a6946203a9fd573c). First browser run 51811422526 failed during Playwright installation on ubuntu-latest (26.04); unit/DB/build passed, browser tests skipped. Pin supported runner; do not classify skipped tests as passed.

## Instrumentation
- Chromium cold browser-context navigation at 390 and 1440 px for home/search/product/login (5 samples each). Measures TTFB, DOMContentLoaded, load, FCP when available, target-ready latency, local request/fetch counts and local resource transfer size. App/DB cache may be warm. External origins blocked; no field Core Web Vitals or real network latency.
- 12 sequential product API reads, separate first observation from subsequent sample statistics. Does not guarantee an uncached server request.
- 5 warm-up and 40 mobile posting modal cycles in the same document. Post-GC JS heap, DOM nodes, documents and event listeners sampled every 10 cycles via Chromium CDP. Compare first/last ten interaction timings. Heap trend is a diagnostic, not proof of a leak or its absence.
- PostgreSQL 10,000-message synthetic history, paired/alternating 10 full and bounded Prisma reads, actual serialized bytes and EXPLAIN ANALYZE BUFFERS JSON for both queries and unread count. Both variants run on the same current indexed schema; this isolates pagination cost, not historical index improvement.
- JSON reports and readable job summaries. Browser regressions and benchmarks both run even when one fails; CI still fails. DB benchmark runs if isolated fixture setup succeeded. Timing is observational until a stable baseline is measured; correctness failures fail CI.

## Release gates still open
1. Actual Phase 9 browser results and fix failures before release.
2. Run authenticated two-account Firebase test environment (registration, logout, listings, chat pagination/read receipts, phone sharing, wishlist, notifications, role isolation) and Cloudinary/Razorpay test-mode integrations.
3. Profile authenticated chat over prolonged polling and repeated navigation using React Profiler and heap snapshots. Public modal tests do not measure authenticated chat memory, listener lifetimes, or React render counts.
4. Address outstanding payment intent binding, recurring subscriptions, partial refund ledger, transaction/trust authorization, private media and housing consent.
5. Compare historical and current builds under matched fixture/environment before claiming whole-app improvement. Establish production-like database query plans and staged index rollout with backup and rollback.
6. Review CI artifact results, preview smoke test, obtain production approval and merge only verified stack. No production database changes or deployments in this phase.

## Release check follow-up
Corrected Phase 9 CI run 51811912959 successfully installed Chromium and executed all seven browser groups. Six passed; rental, quote and report dialog cases failed strict keyboard-focus containment. Added explicit forward/reverse Tab wrapping in the shared native dialog and expanded regression assertions to test both directions. Await fresh combined CI before merging. Existing runtime provider checks and index rollout remain separate gates.

## Second release check
Run 51812608759: all seven browser regression groups passed, including forward/reverse dialog focus. Vercel preview, unit tests, PostgreSQL integration and production build passed. The 40-cycle benchmark failed because a delayed ExOwn Moment card intercepted the mobile posting button; moved the card above the reserved mobile navigation/posting area with a scrollable viewport cap and lower stacking order, and added a delayed-overlay interaction regression at 320, 390 and 768px. No forced click or disabled overlay in the benchmark. Await new CI.

Measured on disposable PostgreSQL in that run: full history 10,000 rows, median 54.73ms, 3,130,895 serialized bytes; bounded 51 rows, median 2.60ms, 15,976 serialized bytes. Browser navigation measurements completed, repeated-dialog heap results did not complete. Not production measurements.
