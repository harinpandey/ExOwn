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
