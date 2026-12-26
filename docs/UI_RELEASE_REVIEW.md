# ExOwn UI release review

This redesign replaces a homepage-only 3D demonstration with a coherent marketplace experience. It is on a preview branch, not production.

## Audit
- Earlier desktop/mobile design exports devoted too much space to a campaign, mock products, and an isolated 3D demo. Real marketplace navigation was delayed; service links led back to the old design.
- Previous browser run 51925730006 failed mobile 3D dragging at 320/390px and hit a duplicate sort locator. Other results from that run are not proof of the new redesign.
- Multiple overlapping legacy colour rules created inconsistent UI. The shared design system now uses one set of accessible light/dark semantic tokens and preserves semantic status colours.

## Implemented
- Compact cinematic header, service navigation and five-item mobile navigation, saved items, correctly routed ticket and rental actions.
- Real listings and category discovery first; 3D viewer optional and loaded on demand. No forced autoplay. Illustrative models are not scans of actual listings.
- Search/filter/sort layout, product cards, detail/pricing surfaces and empty states.
- Cohesive housing, roommates, rentals, tickets, news and campus living layouts, using lightweight illustrative artwork.
- Sign-in form first on mobile, listing wizard progress, profile/settings and inbox layouts, shared tokens across application routes.
- Added regression coverage for mobile filters, modal dragging/focus, requested widths, and screenshots across 20 public routes in desktop/mobile light/dark modes.

## Release gates
- Latest CI and Vercel preview must pass. Review actual screenshot artifacts; they contain synthetic browser fixtures, not production data.
- Validate all authenticated listing creation/editing, upload, chat, account, moderation and payments with test accounts and sandbox provider credentials. No production credentials or production data were used here.
- Check the live preview visually on physical iOS/Android devices and desktop, including accessibility, long listings, empty/loading/error states and responsive navigation.
- Obtain design approval, then merge and deploy. Do not declare release-ready before gates pass.
