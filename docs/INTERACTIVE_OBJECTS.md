# ExOwn interactive object system

## Scope
22 original procedural 3D models in 22 route/category collections. Shared route navigation exposes the matching collection; public service banners include a direct interactive object trigger and desktop live previews; product categories and homepage shelves have contextual viewers. Models do not represent actual seller inventory.

## Rendering
Three.js 0.180.0 is pinned in package.json and the npm lockfile. WebGL 2 meshes use beveled geometry, physical material shading, procedural surface textures, environment lighting and shadows. No external image/model CDN, tracking or personal data. Normal viewport rendering is capped at 1.4 million pixels and DPR 2. The drawing buffer is resized only when dimensions actually change. Both articulation states are considered when fitting models; surface bump maps add close-up texture detail. GPU resources are disposed when the viewer closes or the object changes. No perpetual animation loop. Desktop inline previews require visible artwork, a fine pointer, no data-saver/reduced-motion preference and adequate reported memory; the mobile fallback remains a static illustration until the viewer is opened.

## 4K / 8K
The detail buttons render the current angle and object state at native 3840 × 2160 or 7680 × 4320 output pixels, using 1920 × 1080 or smaller GPU tiles and a temporary 2D composition canvas. JPEG encoding is cancellable between tiles; object URLs are revoked when dismissed or unmounted. 8K composition requires approximately 127 MiB of raw RGBA memory in addition to GPU/encoding memory. On devices unable to allocate the image, the viewer reports failure rather than upscaling a smaller image. These are original procedural meshes with 1024px material maps, **not photographic 8K textures or photogrammetry scans**.

## Validation
The Playwright suite verifies route-specific GPU views, actual 7680 × 4320 image dimensions, cancel behavior, focus restoration and viewport overflow, in addition to the previous responsive, accessibility and workflow regression suite. Software WebGL is allowed in the isolated Chromium runner; physical GPU and phone validation is still required. Production deployment remains subject to approval.
