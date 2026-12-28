# ExOwn 2.0 — foundation release

## Scope

This change starts the shared mobile/web backend incrementally. No new database, mobile app package, data migration, payment changes or redesign is included.

| Endpoint | Contract |
| --- | --- |
| GET /api/v1/campuses | Configured campus directory (not a guarantee of database availability) |
| GET /api/v1/listings?campus=lpu | Public live, in-stock listings for one campus; shares the existing product GET handler |
| GET /api/v1/me | Firebase ID token in Authorization: Bearer <token>; minimal account profile, never cached |

The existing GET /api/products also accepts a canonical campus slug or configured alias; when omitted, the existing campus preference cookie is used. Missing or invalid selection returns 400, a configured but unavailable campus returns 503. The cache key includes the canonical database campus ID. This is discovery scoping, not an access-control boundary for intentionally public listings. Native callers should always send a campus slug.

The existing website continues using its secure session cookie. Native callers use ID tokens verified by Firebase Admin with revocation checking and the same canonical account resolution and suspension checks as web. Native write endpoints are not exposed by this release.

## Release checklist

- Run npm run test:stability and npm run build with staging configuration.
- Verify campus A results exclude campus B, including after repeated requests and switching campuses; test unknown and missing campus values.
- Verify authenticated native account lookup, malformed/missing/expired/revoked tokens, suspended users, verified email account mapping and non-caching.
- Verify existing browser login, logout, listing creation, image upload, chat, and mobile navigation.
- Confirm external consumers of the legacy products API send campus or a valid campus cookie before rolling out the new contract.
- Review database/API performance and operational logging. Production rate limiting and data recovery need configuration verification.
- Review staging deployment and merge only once the critical flows pass.

## Next milestones

1. Expand integration and browser end-to-end tests; inventory authorization checks, moderation, privacy, and payment webhooks.
2. Extract shared listing creation, messaging and upload services behind versioned authenticated endpoints; add idempotency for writes.
3. Add PWA manifest, proper icons and a service worker with no caching of private account/chat data; test browser installability and web push.
4. Build an Expo Android pilot against these APIs; add secure mobile authentication, native camera upload, deep links and push.
5. Validate student experience at the first campus before iOS and wider rollout.

## PWA increment

- Install guide: /install; linked from the footer. Android, iOS and desktop installation use supported browser controls, not a forced install prompt.
- /manifest.webmanifest defines the standalone app, shortcuts and 192/512 PNG icons. /app-icons/180 serves an Apple touch icon. Icons reuse the existing 64 px brand asset and are rendered at the requested dimensions; a vector master is still needed for maximum fidelity.
- /exown-sw.js registers at the root only when there is no conflicting root service worker. The existing Firebase messaging worker remains unchanged. Network-first navigation serves only a static public offline fallback after network failure. No private/API responses are added to Cache Storage.
- Run npm run test:pwa to exercise service worker scope, fallback and cache isolation. Test manifest and icons over HTTPS, standalone display, offline reload, logout, browser permissions and existing messaging on real Android/iOS devices before release.

## Release validation follow-up

The earlier preview and stability/PWA suites passed. The existing browser CI job stopped at its readiness probe because the legacy URL omitted campus. The probe, API benchmarks and browser regression expectations now use the required campus parameter. Fixtures now include two universities, with tests for scope isolation and stale-cache prevention. Browser checks also verify the manifest, icon dimensions and current hero/login assets.

GET /api/v1/listings/:id?campus=lpu now returns a single live, in-stock listing using the same explicitly selected public fields as the feed. Wrong-campus, draft and unavailable listings return 404. Private contact and pickup details are excluded. The mobile detail endpoint intentionally does not include sold or reserved records at this stage. Full CI must rerun before merge.
