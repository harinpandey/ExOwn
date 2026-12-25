# Phase 7 — Authorization and functional security

- Notification creation removed from the public server-action module; all known trusted call sites now import a server-only helper. Internal notification links and login/profile redirects use a same-site path policy.
- Fraud recalculation helpers are no longer exported server actions. Automated recalculation cannot silently lift a manually suspended account. Admin listing moderation invalidates marketplace caches.
- Public product detail and comparison actions hide unpublished listings (DRAFT, PENDING, REJECTED, ARCHIVED, EXPIRED) from nonowners. LIVE, RESERVED and SOLD remain public. Product detail allows unsuspended administrators to inspect nonpublic listings. Existing owner operations resolve canonical DB IDs. Profile owner field checks use canonical IDs; hostel is owner-only. Existing profile image URL checks use the common HTTPS policy.
- Phone sharing validates boolean intent and verifies the grant belongs to the current listing seller.
- Three unit regression tests added (redirects, public listing states and refund classification). Pending CI and full browser/role test matrix. Existing seller ownership checks on edit UI still use Firebase UID and need follow-up for legacy accounts.

## Open security items
Recurring-subscription lifecycle, server-bound checkout intent and payment reconciliation, transaction confirmation and direct transaction creation authorization, trust score action exposure, housing phone consent, provider-side private media delivery, historical privileged-account review, session/log minimization and distributed throttling remain pending. No real user records, payments or production deployments performed.

## Commerce follow-up
Checkout rejects payments already reserved by another commerce flow, including legacy subscription/boost records, and uses actual post-decrement stock for sold status. Both webhook endpoints share a refund handler that checks gateway cumulative refund amount before atomically updating full-refund status and matching paid entitlements. Partial refunds are not marked fully refunded; a partial-refund ledger, historical refund reconciliation, fulfillment/restock policy, refund transaction integration tests, and Razorpay test-mode validation remain pending. No real refunds or payments performed.
