# Phase 8 — Responsive layout and accessibility

Baseline: 1ff3b7214fbccaf38fe2c72e11591a8ec94ef028 (Phase 7). Current stylesheet defines ivory/ink/gold tokens, with legacy teal/coral utilities remapped; no palette token changes.

- Mobile post menu is a scrollable native dialog with Escape, focus restoration and inert background. Rental, quote, exchange and report use the same primitive. Payment upgrade retains its existing overlay to avoid interfering with Razorpay; only sizing/label fixes.
- Navigation has a skip link, main landmark, dropdown expanded states, Escape behavior, viewport caps and campus selector focus indication. Compare bar moves above mobile navigation/post button and is absent on chat detail and compare pages.
- Chat detail uses a flex viewport layout instead of a hard-coded header subtraction, hides global footer/bottom nav/announcement on chat detail only, keeps top header and back link, shrinks phone controls, uses accessible message composer and avoids IME Enter submission. Minimum height allows page scroll on short screens; verify mobile virtual keyboard and long offer/meetup banners.
- Report success remains visible until Done/Escape instead of an unmanaged timer. Rental date fields stack on narrow screens. Form labels and touch/focus visibility improved on targeted modals.

## Verification matrix (pending actual browser execution)
Widths 320, 360, 390, 430, 768, 1024, 1440, 1920 px. Test portrait and short landscape, 200% zoom, light/dark, keyboard Tab/Escape, focus restoration, reduced motion, message attachments and long strings, all modal submit/cancel states, comparison bar, campus selector and dropdowns. Verify no document-level horizontal overflow; intentional rails/tables may scroll locally. Test payment checkout separately in Razorpay test mode.

No claim of WCAG compliance or actual viewport pass. No browser engine or authenticated staging fixture used in this patch. Production unchanged. Full page inventory and all other dialogs remain subject to runtime verification.
