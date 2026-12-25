# Phase 2 identity and payment integrity

- Require verified Firebase email for legacy account linking and configured admin assignment; retry concurrent user creation by UID first. Do not accept client email as identity evidence or store unverified emails for new accounts.
- Privileged access requires verified email; existing privileged accounts need an owner-led role/identity review.
- Subscription/boost callbacks require authenticated ownership, a configured HMAC secret, a captured gateway payment, correct order/payment identity, currency and amount. Use canonical database user IDs.
- Both one-time payment webhook routes now share conditional capture/failure transactions. Capture replay cannot reset an ACTIVE/EXPIRED/CANCELLED subscription; late failure cannot overwrite SUCCESS or REFUNDED. Remove signature values from error logs.
- Checkout also checks gateway order and INR currency.

Tests: npm run test:stability (four additional pure regression tests). Pending isolated Firebase/DB tests, Razorpay test-mode verification, concurrent callback tests and full commerce review. No real payment or production database mutation performed. Legacy recurring subscription events, refunds, orphaned paid orders after checkout replacement, prior role assignments and migration of historical unverified emails require separate review. Chat pagination remains pending.
