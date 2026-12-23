# Chroma delivery gates

Seven controlled phases over roughly two days. Scope and verification determine completion. Stop after each phase for explicit approval. Later items are plans.

## 1. Foundation and mechanical specification
Git, Vite, React, strict TypeScript, CSS tokens, a static shell and five project documents. Complete when development serves the shell, production builds, type checking passes, skills remain intact and both faces are specified.

## 2. 3D wheel and physical interactions
**Implemented.** Four thin extruded sheets share a rivet. The bonded base drives both hue rings. The two masks rotate independently and have true openings. The front has ten grayscale steps. The rear registration artwork was replaced by generated variations and diagrams in Phase 4.

Drag a mask to turn it. Drag the exposed rim or a window to turn the carrier. Inspect routes dragging or arrow keys to tilt. Reset view restores framing without changing alignment. With a rotation button focused, use left/right arrows for 30° steps or Shift plus an arrow for 1° with Snap off. The color menu exposes the same samples as the wheel. Flat mode uses the same plates and interaction controller. WebGL loss switches to flat mode until reload.

Verification on Windows with Node 24 and headless Edge

- `npm test` passed nine Vitest cases. `npm run build` passed strict app type checking and production bundling.
- After building, run `npm run test:e2e` with Playwright Chromium installed or set `CHROMA_BROWSER=msedge` for installed Edge. Five journeys passed, including all rim hits, rotation across north on both faces, camera reset at maximum zoom, state persistence, interruption, cancellation, keyboard, reduced motion, no WebGL and context loss.
- Reviewed front, rear and tilted screenshots. Checked 320–1366 px widths, emulated touch and pen, and stepped through snap and flip at 0.1×. Fixed a toolbar overlap at high zoom and a snap interrupted by flipping. A settled scene issued zero WebGL draw calls over a 5.5 second observation.
- Real iPhone, iPad, pen hardware and sustained 60 FPS remain unverified. The lazy 3D chunk triggers Vite's size advisory (~246 KB gzip). React Three Fiber emits a Three.Clock deprecation warning. No page or console errors in the passing journeys.

## 3. Front-side mixing engine
**Implemented.** The front wheel uses calculated print tracks for Artistic RYB, Additive RGB light and Approximate pigment. The global ratio defaults to 50%. The mixing inspector identifies base and added colors, shows the result in sRGB and copies its HEX or RGB value. The engine exposes tint, tone, shade and arbitrary opaque color mixing. See [model and color-space conventions](WHEEL_SPEC.md#phase-3-mixing-models).

- `npm test` passed 18 unit tests, including the five front apertures at each of the 12 stops, wraparound, endpoints, neutral values and conversions.
- `npm run build` passed TypeScript checks and bundling. Vite reports its existing size advisory for the lazy 3D chunk.
- Seven Playwright journeys passed in Edge, covering rendered 3D and flat colors, model and ratio changes, clipboard, flipping, fallback and a 320px inspector. Real mobile hardware remains unverified.

## 4. Rear-side harmony engine
**Implemented. Awaiting approval for Phase 5.** Nine relationships drive real rear apertures, a focused or reference diagram and a live palette. RYB and digital HSL-based RGB use separate color families with the same 30° mechanics. The rear inspector supports key selection, relationship spacing, custom offsets, variation strength, and palette or selected-color copying as HEX, RGB or HSL. See the [reverse print conventions](WHEEL_SPEC.md#reverse-print-and-mask).

- `npm test` passed 25 unit tests. `npm run build` passed type checking and production output with the existing Vite size advisory.
- Nine Playwright journeys passed in Edge with no page or console errors. Checks include live key changes during drag, 3D variation pixels against selected hex values, flat-mode picking, palette and individual copying, clipboard denial, phone and tablet reflow, and independent state through flips.
- Captured complementary, triadic and tetradic screenshots and reviewed phone and tablet layouts. Real mobile hardware remains unverified.

## 5. Professional workspace and copying
Integrate model and face controls, reset, orientation, flat and fullscreen views, themes, responsive inspector and live palette. Complete when all exposed samples can be inspected and copied individually, palettes follow motion in order, whole-set copy works, denial is recoverable and lighting never changes codes.

## 6. Additional color tools and exports
Add local saved palettes, image extraction, eyedropper, grayscale comparison, contrast checking, color vision deficiency simulation, 60-30-10 previews, typography and branding previews and palette exports. Complete when selections round-trip through local saves and exports, supported tools work on shared data and unavailable browser APIs have explicit alternatives.

## 7. Design refinement, performance and testing
Refine typography, materials, alignment, motion and accessibility. Complete when Vitest and Playwright cover the core flows, production builds cleanly, idle rendering stops, resource use stays stable and desktop, iPhone and iPad checks cover drag, flip, copying, keyboard, reduced motion, zoom and WebGL loss. Record actual measurements and outstanding device gaps.
