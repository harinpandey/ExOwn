# Integrated 3D artwork — dark-only experience

The earlier object studio, 3D/8K navigation entry, separate demo buttons, example product-detail illustrations, and standalone textbook story have been removed at the user's request. The previous 22-model geometry library and renderer remain reusable source assets; no public 8K export interface or dedicated object page is presented.

## Current experience
- Homepage campaign photo keeps its actual marketplace discovery hotspots and subtle pointer perspective. The original image is 640 × 340, not native 8K.
- Existing housing, roommate, rental, ticket and news hero illustrations are directly interactive; desktop pointer movement, drag, touch and keyboard change the view in place. Tapping or Enter changes the articulated model state where WebGL is available. Static fallback remains if rendering fails. No extra modal or standalone section.
- Existing category links have subtle dimensional styling; actual seller photographs are not replaced by generic 3D models. Messaging and listing forms remain focused on their actual tasks.
- Desktop live rendering is visibility-gated and respects reduced-motion, data saver and reported memory; touch devices explicitly interact to load a model. There is no continuous render loop, and resources are disposed offscreen.
- Dark burgundy/charcoal is the sole theme: dark HTML class and forced theme from first paint, legacy light preference ignored, theme controls removed. Status colors and accessibility retained.

## Release checks
The prior 3D-studio build passed CI, but it is superseded by this simplified design. Updated browser tests check forced dark appearance even when localStorage and system preference say light, absence of object-studio UI, direct service artwork interaction on touch and desktop, and existing marketplace flows. The new design still requires combined CI and actual visual/physical-device review. Production remains unchanged.
