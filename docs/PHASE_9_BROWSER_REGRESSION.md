# Phase 9 — End-to-end browser regression

Stacked on Phase 8 (full CI passed, run 51810239514). No production deployment.

CI now builds and starts the actual Next.js application against disposable PostgreSQL schemas (public, lpu_news, tickets). Synthetic fixtures have a public seller, two sale listings, a rental, a service and an unpublished listing. Production Firebase, Razorpay and Cloudinary credentials are not supplied to this build. Browser network routing blocks external origins. The test runner is pinned Python Playwright/Chromium, installed separately from app dependencies.

Coverage: 24 page/viewport combinations (home/search/login across 320, 360, 390, 430, 768, 1024, 1440, 1920 px); short landscape mobile posting dialog and Escape/focus restoration; actual fixture search, sort, invalid page and empty results; rental, quote and report dialogs at 320px; guest redirects for sell/admin/chat; nine public section routes; public API input validation, anonymous write denial, cron authentication and unpublished product access. Captures uncaught page exceptions, local 5xx responses, screenshots and traces on failures. Artifacts contain only disposable fixtures. Tests fail rather than treating missing coverage as success.

Run via the Validate Next.js app workflow. Local manual run requires matching loopback database and app, EXOWN_BROWSER_TEST=1, Playwright 1.51.0 and Chromium. No auth bypass added to application. Browser test results pending CI; source-only preparation is not a browser pass.

Not covered: real sign-in/profile completion, authenticated listing creation/edit, wishlist writes, chat sending/read receipts/phone grant and revoke, notifications, real media uploads, payment/recurring/refund behavior, authenticated admin, Safari/Firefox, complete accessibility checks, performance/memory profiling. Those require isolated provider emulators or test-mode credentials and a separate authenticated fixture suite. Do not reuse production credentials. Existing payment/transaction/privacy follow-ups remain open.
