# Phase 5 — Media uploads

Stacked on Phase 4 commit 0a825229dd4d338370267ca38157a9bf9277a85a. Not included in the earlier production approval.

- Standardize listing creation, API creation and update limits at 1–10 HTTPS image URLs; retain 5MB JPG/PNG/WebP client limits (8MB chat, 5 chat/exchange attachments).
- Central upload pipeline for sell, edit, exchange, profile completion, settings and chat: fail on any unsuccessful upload, validate returned Cloudinary account/URL, reuse known successful uploads on retry, sign once per batch where possible, timeout and abort on session/route cleanup. No automatic network retry after ambiguous upload failure. A successful upload followed by navigation or a failed database mutation can still leave an orphaned asset.
- Release preview object URLs for listing, chat and exchange forms, including closed exchange modal; lock concurrent submits and prevent settings success before DB save.
- Validate Cloudinary connection settings and rate-limit signature issuance per authenticated account. Existing local limiter gets a bounded fallback. Signatures are still replayable within Cloudinary's provider validity window; configure provider-side upload restrictions, quotas and a test Cloudinary account. Client size limits are not provider-side byte enforcement.
- Deliver resized ordinary Cloudinary card/thumbnail images, preserve original fallback and fullscreen image. Existing public URLs remain unchanged.
- Eight added mock/unit regression tests. Pending CI, actual Cloudinary test-mode uploads, browser/slow-network/route-change tests and measurements. Private student documents and chat attachment access control, orphan asset lifecycle and distributed quota enforcement require a separate review; no change to existing media privacy or database schema.
