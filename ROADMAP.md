# Chroma delivery gates

Seven controlled phases over roughly two days. Scope and verification determine completion. Stop after each phase for explicit approval. Later items are plans.

## 1. Foundation and mechanical specification
Git, Vite, React, strict TypeScript, CSS tokens, a static shell and five project documents. Complete when development serves the shell, production builds, type checking passes, skills remain intact and both faces are specified.

## 2. 3D wheel and physical interactions
**Implemented. Awaiting approval for Phase 3.** Four thin extruded sheets share a rivet. The bonded base drives both hue rings. The two masks rotate independently and have true openings. The front has ten grayscale steps. The rear shows five overlapping reference diagrams with the triad emphasized. All mixture and variation samples are fixed registration prints in `src/color/fixtures.ts`.

Drag a mask to turn it. Drag the exposed rim or a window to turn the carrier. Inspect routes dragging or arrow keys to tilt. Reset view restores framing without changing alignment. With a rotation button focused, use left/right arrows for 30° steps or Shift plus an arrow for 1° with Snap off. The color menu exposes the same samples as the wheel. Flat mode uses the same plates and interaction controller. WebGL loss switches to flat mode until reload.

Verification on Windows with Node 24 and headless Edge

- `npm test` passed nine Vitest cases. `npm run build` passed strict app type checking and production bundling.
- After building, run `npm run test:e2e` with Playwright Chromium installed or set `CHROMA_BROWSER=msedge` for installed Edge. Five journeys passed, including all rim hits, rotation across north on both faces, camera reset at maximum zoom, state persistence, interruption, cancellation, keyboard, reduced motion, no WebGL and context loss.
- Reviewed front, rear and tilted screenshots. Checked 320–1366 px widths, emulated touch and pen, and stepped through snap and flip at 0.1×. Fixed a toolbar overlap at high zoom and a snap interrupted by flipping. A settled scene issued zero WebGL draw calls over a 5.5 second observation.
- Real iPhone, iPad, pen hardware and sustained 60 FPS remain unverified. The lazy 3D chunk triggers Vite's size advisory (~246 KB gzip). React Three Fiber emits a Three.Clock deprecation warning. No page or console errors in the passing journeys.

## 3. Front-side mixing engine
Implement the pure color library, representative anchors, five tracks, value scale and separate digital comparisons. Complete when all 12 stops × 5 slots pass fixtures, including the three specified examples, ratio endpoints, gray and custom additions. Check both views and conversion round trips.

## 4. Rear-side harmony engine
Build variation bands, key alignment, eight relationship options and isolated or full diagrams. Complete when every key passes sector tests, primary and secondary triads and complement pairs match the spec, and both views expose the same variations through rotation.

## 5. Professional workspace and copying
Integrate model and face controls, reset, orientation, flat and fullscreen views, themes, responsive inspector and live palette. Complete when all exposed samples can be inspected and copied individually, palettes follow motion in order, whole-set copy works, denial is recoverable and lighting never changes codes.

## 6. Additional color tools and exports
Add local saved palettes, image extraction, eyedropper, grayscale comparison, contrast checking, color vision deficiency simulation, 60-30-10 previews, typography and branding previews and palette exports. Complete when selections round-trip through local saves and exports, supported tools work on shared data and unavailable browser APIs have explicit alternatives.

## 7. Design refinement, performance and testing
Refine typography, materials, alignment, motion and accessibility. Complete when Vitest and Playwright cover the core flows, production builds cleanly, idle rendering stops, resource use stays stable and desktop, iPhone and iPad checks cover drag, flip, copying, keyboard, reduced motion, zoom and WebGL loss. Record actual measurements and outstanding device gaps.
