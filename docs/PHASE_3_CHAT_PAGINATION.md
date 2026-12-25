# Phase 3 chat history

- Chat room uses authenticated keyset pagination with (createdAt, id) ordering; newest 50 messages initially, at most 50 new messages per poll, older messages loaded with a button. Each DB query reads at most 51 rows to determine whether more exist. All pages retain participant scoping.
- Only returned unread messages are acknowledged; older unread messages remain unread until fetched. Older pages preserve the existing message anchor. Empty and duplicate polls preserve the current array.
- Historical live-location cards stop their countdown timers once disabled, stopped or expired.
- Existing full-history server action retained for compatibility; no schema migration made. Inspect existing database indexes and query plans; add indexes only after staging validation.
- Unit tests: pagination direction, boundary and deduplication helpers. Pending two-account browser test, scroll and attachment regression, large-message fixture and network/memory measurements. Concurrent out-of-order inserts/clock skew, further context polling optimization, and legacy full-history callers remain follow-up.
