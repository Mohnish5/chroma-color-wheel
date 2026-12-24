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
**Implemented.** Nine relationships drive real rear apertures, a focused or reference diagram and a live palette. RYB and digital HSL-based RGB use separate color families with the same 30° mechanics. The rear inspector supports key selection, relationship spacing, custom offsets, variation strength, and palette or selected-color copying as HEX, RGB or HSL. See the [reverse print conventions](WHEEL_SPEC.md#reverse-print-and-mask).

- `npm test` passed 25 unit tests. `npm run build` passed type checking and production output with the existing Vite size advisory.
- Nine Playwright journeys passed in Edge with no page or console errors. Checks include live key changes during drag, 3D variation pixels against selected hex values, flat-mode picking, palette and individual copying, clipboard denial, phone and tablet reflow, and independent state through flips.
- Captured complementary, triadic and tetradic screenshots and reviewed phone and tablet layouts. Real mobile hardware remains unverified.

## 5. Professional workspace and copying
**Implemented.** The two faces share the responsive workspace, themed controls, flat and fullscreen views, editable inspector and connected palette. All seven formats support individual and ordered palette copying. Edits preview separately from the instrument. Clipboard denial exposes the text for manual copying. See [workspace decisions](DESIGN.md).

### Phase 5 review

Scope covers Mixing and Harmony from wheel interaction to clipboard, across both themes. The review followed AGENTS.md, PRODUCT.md, DESIGN.md and WHEEL_SPEC.md. The changes stay in the React workspace, native controls and CSS tokens. The Three.js assembly, mechanical controller and color engine are unchanged.

| Domain | Evidence inspected | Result |
| --- | --- | --- |
| Accessibility | Palette keyboard order, editor errors, focus and copy fallback | 2 fixed |
| Layout | Edge desktop, portrait and landscape tablet, phone screenshots | 2 fixed |
| Writing | Relationship description and inspector context | 1 fixed |
| Typography | HSL, OKLCH and CIELAB line breaks in the inspector | 1 fixed |
| Color | Both themes, flat chips and rendered window checks against semantic values | Clear |
| UI | First selection, disclosure state, panel direction and tooltip behavior | 2 fixed |
| Motion | Copy feedback, reduced motion, flip reversal and snap interruption | 1 fixed |

Locations below are relative to `src/`.

| Severity | Domain | Location | Before | After | Why |
| --- | --- | --- | --- | --- | --- |
| High | Layout | `workspace/Palette.tsx:79` | 168px cells clipped a copy button at 390px and left picks offscreen | Fit whole cells, snap and reveal the chosen cell in the rail | Keep the sample and its action together without scrolling the page |
| Medium | Layout | `styles/workspace.css:173`, `workspace/Workspace.tsx:235` | Stacked Harmony fields pushed both steppers below the fold at 1366 × 768 | Pair short fields with labels and put Snap beside Rotation | Expose both layers while preserving target sizes |
| Medium | Accessibility | `workspace/Palette.tsx:124` | Tab visited every copy action and front names omitted the caption | Tab reaches the active swatch and its copy action, arrows move between named swatches | Avoid up to twelve redundant stops |
| Medium | Accessibility | `workspace/ColorInspector.tsx:77` | Invalid input described only the hint and focus stayed on Apply | Focus the input and link error and hint | Make correction possible immediately |
| Medium | UI | `workspace/Workspace.tsx:67`, `workspace/ColorInspector.tsx:57` | Blank initial inspector and More formats closed between samples | Inspect the real top mix on entry and preserve disclosure state | Make the relationship between wheel and readout visible during comparison |
| Medium | Motion | `styles/workspace.css:280` | 100ms crossfade even for repeated keyboard copies | Immediate check and status for 1.5s | Confirm success without delaying frequent actions |
| Low | Writing | `workspace/HarmonyInspector.tsx:86`, `workspace/ColorInspector.tsx:19` | Repeated relationship, recipe and HEX | One explanation, contextual chip heading and one result row | Distinguish inputs from output |
| Low | Typography | `styles/workspace.css:234` | Long values wrapped tightly against rules | Balance with vertical padding | Keep wrapped components readable |
| Low | UI | `styles/workspace.css:161`, `workspace/Tooltips.tsx:9` | Up arrows for horizontal panels and lingering mouse labels | Directional chevrons and focus-aware dismissal | Show which edge moves and keep nearby fields clear |

The wheel remains the focal point. Keep the single neutral stage and connected strip free of decorative cards, gradients and status badges.

### Verification and verdict

- `npm test` passed 29 unit tests. `npm run build` passed strict TypeScript and production bundling. The lazy 3D chunk still triggers Vite's size advisory (246 KB gzip). Development still logs the Three.Clock deprecation.
- `$env:CHROMA_BROWSER='msedge'` followed by `npm run test:e2e` passed all 12 Playwright journeys against preview. These cover touch and pen emulation, rendered samples, keyboard access, clipboard denial, validation, interrupted turns and flips, reduced motion, fallback and webglcontextlost. Two focus-tooltip failures in the first run were corrected and the full suite rerun.
- In Edge, inspected both faces at 1366 × 768, 820 × 1180, 390 × 844 and 320 × 568. Checked Analogous at 1024 × 768 and short landscape at 640 × 400. The 390px rail shows two complete cells. At 1024px all five Analogous swatches and both rotation rows fit. Extra settings and shortcut help can still scroll within the dock. Added all eleven custom offsets, selected the twelfth color with End and Enter, then entered and exited fullscreen. The final swatch was visible and focus returned to Fullscreen.
- **Not verified** on physical iPhone, iPad, pen hardware or a screen reader. A narrow viewport exercises reflow but does not establish browser zoom or assistive technology behavior.

**Motion review — Approve.** The copy transition was removed. The existing interruptible 75–150ms snap and up-to-250ms flip in `src/interaction/instrument.ts:191–210` preserve direct manipulation and immediate keyboard and reduced-motion behavior.

**Interface review — Approve.** No high-impact findings remain in the reviewed scope. Phase 5 is complete. Phase 6 requires separate approval.

## 6. Additional color tools and exports

### 6A. Workspace layout and saved palettes

The two docks and the Mixing and Harmony trays open independently. Compact trays keep miniature swatches and a copy action. The expanded Mixing tray includes base, addition and result chips. Section disclosures and the layout reset apply to the workspace chrome. Fullscreen temporarily hides that chrome and restores the current arrangement on exit.

Harmony has a separate Advanced disclosure for diagram, palette variation and variation strength. It starts open and remembers its state independently of Harmony settings. Collapsing it keeps the key color and relationship controls available.

Save a live palette as a snapshot or create a custom palette in the toolbar library. Saved colors use the engine's HEX validation and copy formats. Search, rename, duplicate, delete, add, remove, lock, randomize and reorder in the library. Drag handles and move buttons share the same order. Undo and redo cover the current session. Saved palettes and the working palette selection persist locally. Loading a saved palette replaces the tray until Show live is pressed.

**Verified.** 29 unit tests and all 14 Edge browser tests passed. After correcting library clipping at 320px, rebuilt production and reran both Phase 6A journeys successfully. They cover independent collapse, reclaimed wheel space, reset, fullscreen and reload, and mobile palette creation, drag reordering, locking, undo and redo, search, loading and deletion. Checked both themes and saved Harmony snapshots in Edge at 1024, 820, 390 and 320px, with a narrow RTL check. Vite still reports the existing 3D chunk size advisory. Physical mobile hardware and browser zoom at 200% remain unverified.

The Advanced disclosure follow-up passed all 29 unit tests, the production build and all 14 Edge browser tests. Keyboard disclosure and reflow also passed at 1440, 1024, 820, 390 and 320px across both themes, including RTL at 390px. The layout journey verifies that Advanced stays collapsed after reload and leaves the key color available.

### 6B. Secondary color tools

The toolbar opens a lazy-loaded tools dialog with independent disclosures. It reads the loaded saved palette or the current live tray. Image imports stay in the browser. Extraction ranks sRGB buckets from a preview downsampled to at most 192 pixels on the long edge. Pointer and keyboard coordinate sampling read the original decoded bitmap. Images are limited to 20 MiB, 24 megapixels and 12,000 pixels per side. Alpha is composited over white, and fully transparent pixels are skipped. Save an extracted set or single sample locally. The Harmony key action chooses the nearest existing sector in OKLab for the active RYB or RGB wheel model.

The contrast checker applies the [W3C WCAG text contrast formula and thresholds](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html) and [enhanced thresholds](https://www.w3.org/WAI/WCAG21/Understanding/contrast-enhanced.html). Pass and fail use unrounded ratios. Foreground suggestions move toward black or white and are checked again after HEX quantization. Preview simulations use severity 1.0 matrices from [Machado, Oliveira and Fernandes (2009)](https://pubmed.ncbi.nlm.nih.gov/19834201/) in linear sRGB, with relative-luminance grayscale. Simulations are approximate and leave the source palette intact.

The distribution tool constrains the three roles to 100%, with an area preview, role swapping and 60–30–10 reset. Five design proofs use live background, text and accent assignments. The interactive reference covers eight color theory topics, including traditional RYB, light mixing and the limits of screen previews for CMYK.

**Verified.** 33 unit tests and 16 Edge browser tests passed. The production build succeeded and emitted the tools as a separate load-on-demand chunk. Two browser journeys covered image errors, drop and upload, original pixel sampling, clipboard, local palette save, Harmony key transfer, contrast thresholds, simulations, composition controls and keyboard focus return. A focused Edge review checked the rendered contrast pair and dialog at 1280, 820, 390 and 320px across both themes. Physical mobile devices, screen readers, 200% browser zoom and a full automated accessibility audit remain unverified. Vite still reports the existing 3D bundle size advisory.

### 6C. Exports, backup and offline use

**Export and backup** in the workspace view controls opens the format-specific dialog. It exports the live generated set or a saved palette as ASE, GPL, SVG, PNG, Chroma JSON, CSS custom properties, and HEX, RGB or HSL text. The palette preview and raster export share the same swatch geometry and canonical color bytes. Editable wheel SVG uses the existing carrier and mask paths, rotation and text. Flat PNG rasterizes that artwork. Rendered 3D PNG captures the current assembly and tilt at the requested resolution, subject to the graphics device’s limits.

Chroma JSON validates every palette and swatch before import. A palette file adds a saved set. A library backup restores names, swatch order, locks and the loaded palette after explicit confirmation. Library replacement can be undone in the current session.

Production builds generate a versioned service worker from all emitted assets, including the deferred 3D wheel and tool bundles. Offline use begins after the initial cache is complete. A new version waits for existing Chroma windows to close before activation. The manifest uses original Chroma icons and supports browser installation where offered. Preferences and palettes remain in local browser storage.

The Edge checks downloaded each palette format, parsed SVG as editable XML, and sampled the expected sRGB bytes from the 4096px palette PNG. They checked both 2048px wheel PNG modes, binary ASE blocks and RGB floats, the [GIMP Palette format](https://developer.gimp.org/core/standards/gpl/), CSS names, JSON validation and palette persistence after an offline reload with deferred tools. A separate Edge run reported no Chromium installability errors and confirmed a simulated build update waited, activated, and removed the obsolete cache. Import into Adobe, GIMP or other native editors and installation on physical mobile devices were not verified.

**Verified.** 37 unit tests and all 19 Edge browser tests passed. The production build passed with the existing 3D bundle size advisory.

## 7. Design refinement, performance and testing
Refine typography, materials, alignment, motion and accessibility. Complete when Vitest and Playwright cover the core flows, production builds cleanly, idle rendering stops, resource use stays stable and desktop, iPhone and iPad checks cover drag, flip, copying, keyboard, reduced motion, zoom and WebGL loss. Record actual measurements and outstanding device gaps.

### 7A. Compact workspace disclosures

Collapsed docks now leave zero-width tracks and reopen from the upper edges of the wheel stage. The live tray and saved palette tray use the same bottom-leading position and reserve no row when collapsed. Mixing and Harmony keep independent preferences and show a compact name and color preview. On narrow screens, an open dock uses the available width when its counterpart is collapsed, and the stage fills the available height when both docks and the tray are collapsed.

The side handles are 30px wide, the tray handle is at least 32px tall, and all three have touch targets of at least 44px. Fullscreen temporarily removes the handles. The wheel stays mounted through layout changes and retains selection, rotation and zoom. The zoom percentage doubles as Fit View, which restores 100% fit within the current stage while preserving tilt.

**Verified.** The production build passed with the existing 3D bundle advisory. All 37 unit tests and 23 Edge browser tests passed. Six workspace tests then passed again with an explicit 3D canvas centering check after Fit View. Checked the desktop layout and touch layouts at 1024, 820, 390 and 320px, including both themes, mirrored edge placement, keyboard focus, reload persistence and fullscreen restoration. Physical touch devices and 200% browser zoom were not verified.

### 7B. Dedicated color tools

**Tools** opens a specimen directory at `/tools`. Image colors, contrast, color vision, distribution, design previews and theory each have a direct URL, with the existing wheel at `/`. Navigation keeps one wheel session in memory and unmounts its renderer while tools are open. Theme, workspace preferences and the chosen Tools palette source persist locally. The palette rail can use the studio example, current wheel, working palette or a saved set.

Tool pages lead with photographs, typeset samples or annotated comparisons. Color values and controls follow the specimens. Image processing stays local. The service worker serves the application shell on every Tools route and precaches the example image.

The bundled `public/studio-still-life.jpg` was generated for Chroma with the built-in ImageGen tool.

> Photorealistic editorial still life for Chroma's photo color extraction practice. Landscape 3:2 close composition: a blue ultramarine glazed ceramic bowl, a single coral-orange persimmon, and a folded moss-green textile against a warm limestone paper sweep. Objects separated enough for distinct regions of color. Hard late-afternoon window light with softly defined shadows, museum design-store catalog photograph, tactile material and restrained styling. No text, lettering, logo, borders or watermark.

**Verified.** The production build, all 38 unit tests and all 25 Edge browser tests passed. Browser coverage includes direct URLs, back and forward navigation, both wheel faces and their state after returning, saved-palette sharing and reload persistence, file and pixel sampling, clipboard, and offline direct loading of Image Colors with the bundled image. Reviewed light and dark layouts from 320 to 1440px, including RTL. Physical devices, 200% browser zoom and other browser engines were not verified. Vite reports the existing 3D bundle size advisory.

### Production engineering pass

The wheel uses one real WebGL context on demand. Tools routes skip context creation and release the renderer when leaving the wheel. Document visibility pauses drawing and settles an interrupted turn. The route and export bundles load on demand, while the service worker precaches the distribution for offline use. The image tool ranks colors once per decoded image, aborts a superseded example fetch and keeps pixel sampling tied to the original bitmap. A route-load failure offers reload, and WebGL failure preserves the flat workspace.

#### Measurements

Measured the production build on Windows in headless Edge at 1440 × 900 with a software WebGL renderer. Frame counts use WebGL clears after the view settled. Renderer task duration uses the DevTools process metric. Neither measures hardware GPU utilization.

| Measure | Before | After |
| --- | --- | --- |
| Settled wheel frames over 3 seconds | 0 | 0 |
| Renderer task time across the 3-second sample | 2.09 ms | 1.39 ms |
| WebGL contexts created when opening Image Colors directly | 1 probe | 0 |
| Desktop print uploads | Four 2048px textures | Four 1536px textures |
| Estimated RGBA8 mipmapped footprint of those prints | 85.3 MiB | 48.0 MiB |
| JS heap after garbage collection, entering Tools and after four round trips | 7.80 to 8.53 MB | 7.24 to 8.03 MB |
| Shared entry JS, minified and gzip | 337.73 / 109.64 kB | 323.52 / 104.85 kB |
| Deferred 3D JS, minified and gzip | 932.43 / 246.34 kB | 933.11 / 246.55 kB |

The four route trips created and released four contexts, with zero frame clears during the final two-second Tools interval. Heap measurements cover one short sequence. In a Node 24 CPU check with the demo image reduced to 192 × 128 pixels, recomputing the histogram and palette for 33 slider values took 217.18 ms. Slicing the cached ranked palette took 0.19 ms for the same values and produced identical colors. This comparison excludes the one-time extraction and browser input and paint time.

#### Verification

- Node 24.14.1. `npm test` passed 39 tests. `npm run build` passed TypeScript and bundling. `npm audit` reported zero vulnerabilities in the lockfile at review time.
- All 27 Edge Playwright tests passed. Coverage includes both faces, independent rotation, all mixing models, harmony and variations, rendered and flat colors, keyboard focus and tooltips, touch and pen emulation, reduced motion, clipboard denial, panels, palettes, invalid imports, every export, routes, state restoration and offline reopening. The suite checks layout from 320 to 1440px. The visibility regression simulates a hidden document and checks stopped frames and a redraw on return.
- Firefox 162.0.1 at 390 × 844 and Windows Playwright WebKit 27.2 using the iPhone 15 and iPad Pro 11 profiles passed targeted checks for WebGL, touch activation, keyboard rotation, image sampling and copy confirmation, direct contrast navigation and offline Tools loading. A separate Edge preview of the `/chroma/` build passed direct navigation, service worker control and offline image loading. Deployment instructions are in [README.md](README.md).
- Physical iPhone, iPad, macOS Safari, OS-level PWA installation, actual GPU utilization, extended memory soak, screen readers and 200% browser zoom remain unverified in this pass. The Vite size advisory remains for the deferred 3D bundle. See the color model limits in [WHEEL_SPEC.md](WHEEL_SPEC.md).
