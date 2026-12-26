# Chroma mechanical specification

This is a construction plan for Phases 2–5. The static illustration in Phase 1 is schematic. Dimensions, color samples and defaults below are original design choices, subject to physical and readability tests.

## What turns

A given window is a hole in a moving sheet. Its position determines which printed patch is visible. The patches belong to the underlying disc. Selecting a patch changes the inspector only. Rotating both layers by the same amount preserves every result. A single hue cursor, continuous spectrum or shared selected base would break this invariant.

Use a common origin with front normal +Z and local up +Y. Start with radius R = 100 model units. The two base prints form a bonded carrier. The two masks rotate freely on the same pin.

| Assembly child | Center Z | Thickness | Radius | Attached detail |
| --- | ---: | ---: | ---: | --- |
| Front mixing mask | +0.57 | 0.30 | 84 | Additions, leaders, holes, value scale |
| Front base | +0.18 | 0.36 | 100 | Hue names, ticks and five mixture tracks |
| Rear variations | −0.18 | 0.36 | 100 | Hue names, ticks and four variation tracks |
| Rear harmony mask | −0.57 | 0.30 | 84 | Key marker, windows and diagram |
| Pivot | 0 | Through stack | 3 bore | Fixed shaft and two metallic caps of radius 5 |

Each mask clears the carrier by 0.06. Omit hidden coplanar faces. Parent print and semantic hit regions to the sheet that owns them. Use thin matte coated board, softly lit edges, restrained contact shadows, a brushed metal fastener and no thick bevels. Generate arcs and hole contours procedurally. Extrude with inner walls, or use matching stencil and hit exclusion paths if mobile cost requires. Use original vector lettering and marks. Keep the rim exposed. Verify that an oblique view sees the lower sheet through each hole.

## Coordinates and state

Measure degrees clockwise from twelve as viewed squarely from the active face. In local XY use (r sin θ, r cos θ). Three.js local Z rotation is −θ in radians. Mount the rear group with a 180° local Y rotation and print facing outward. A root Y flip then restores readable rear text. Never mirror texture coordinates.

Store carrier angle B in front coordinates, mask angles F and H in their own face coordinates, active face, inspection pose and snap preference. Viewed from front use (b,m) = (B,F), from rear (−B,H). A positive rear rim drag decreases B. The physical carrier couples the two prints. Flipping alone changes none of B, F or H. Keep model, harmony choice, digital options and semantic selection separate from pose.

Let wrap(x,n) return the nonnegative remainder. Sector zero centers on top at rest. A mask aperture at offset a sees local base angle t = wrap(m + a − b, 360). Its center index is floor(wrap(t + 15, 360) / 30). Half-open sectors assign an exact boundary clockwise. Use the same function for both faces. Snapshot all windows from one pose per update. Never store independently mutable result colors.

## Traditional print master

These sRGB anchors define Chroma's first digital edition. A step is 30° of paper rotation. No step implies an HSL hue angle.

| Index | Family | HEX |
| ---: | --- | --- |
| 0 | Yellow | #FFD329 |
| 1 | Yellow-orange | #FFA126 |
| 2 | Orange | #F77820 |
| 3 | Red-orange | #EF4927 |
| 4 | Red | #D82E3D |
| 5 | Red-violet | #AF396F |
| 6 | Violet | #753F9A |
| 7 | Blue-violet | #514DA9 |
| 8 | Blue | #2867B5 |
| 9 | Blue-green | #138D98 |
| 10 | Green | #399454 |
| 11 | Yellow-green | #95BC38 |

## Front print and mask

Keep radii 84–100 visible for pure hues. Five adjacent 30° mask sectors center on the following offsets. Each carries an addition swatch near radius 79, a short label and a fine arrow from the aligned rim toward an annular slot spanning ±11°. Stagger the slots radially like the physical tool.

| Label | Offset | Slot radii | Resting base |
| --- | ---: | ---: | --- |
| Add red | −60° | 66–74 | Green |
| Add yellow | −30° | 56–64 | Yellow-green |
| Add blue | 0° | 46–54 | Yellow |
| Add white | +30° | 36–44 | Yellow-orange |
| Add black | +60° | 26–34 | Orange |

Print a full 12-cell track under each slot radius, one cell for each base combined with that track's addition. Let the ink extend beyond the aperture to cover oblique views. The model and ratio define the 60 cells. Turning changes exposure by moving the layers. At F − B = 30° the bases in order become 11, 0, 1, 2, 3. At 90° the white slot sees red. Artistic RYB at equal parts gives green for blue over yellow, a lighter red for white over red and a darker orange for black over orange.

During free rotation a slot may straddle two samples. Render both clipped fragments. Use the centerline for live readouts and the actual hit angle for selecting either fragment. A selected fragment retains its identity until hidden, then clear it. Never interpolate neighboring printed cells in physical mode.

Use the lower mask arc from 105° to 255° at radii 59–75 for ten neutral chips labeled 1–10. For index i from 0 to 9 use equal sRGB channels round(255 i / 9). The chips have individual sample IDs. These steps are uniform in encoded sRGB. The inspector finds the closest step by OKLCH lightness. A separate grayscale conversion preserves relative luminance by encoding linear RGB channels all equal to that luminance.

### Phase 3 mixing models

- **Artistic RYB** defaults to 50% added color. The anchors above are Chroma's representative sRGB colors for the traditional 12-step RYB ordering. For two anchors, choose the midpoint of their shorter arc in RYB index space. A midpoint between anchors uses OKLab interpolation. Opposite anchors use a muted neutral brown midpoint (#766C58). Interpolate from base through midpoint to addition in OKLab. This gives the three traditional secondary anchors for equal primary pairs. Custom colors without an anchor use a direct OKLab interpolation.
- **Additive RGB light** decodes sRGB to linear RGB and sums the two light contributions. At fraction t the gains are min(1, 2(1 − t)) and min(1, 2t). Both lights reach full intensity at 50%. Clamp the channel sums to 1 before encoding to sRGB. This reproduces yellow, cyan and magenta from full-intensity digital RGB primaries. The wheel's RYB inks retain their representative values in this mode.
- **Approximate pigment** models the geometric mean of linear RGB channels weighted by the ratio. Add 0.01 to each channel before the mean and subtract it afterward to keep the computation finite near black. It is an artistic optical-density approximation using three channels. Physical paint depends on spectral reflectance, pigment concentration, opacity and material properties.

All three models return exact inputs at 0%, 100% and identical-color mixes. In Artistic RYB, white and black use direct OKLab interpolation for tints and shades. The tone generator interpolates toward a selectable achromatic sRGB gray in OKLab. Any ratio can be sampled for a progression. `parseColor` and `mix` support arbitrary opaque custom additions for future controls. The five physical tracks keep their labeled additions in every model.

The 3D front print keeps one vertex-color buffer attached to the carrier. Material depth and the original apertures govern what is visible. Changing settings updates all 60 cells together. Rotation only moves the existing geometry. The flat plates and semantic selection use the same table. A selected window fragment is identified by its slot and base sector.

## Reverse print and mask

Repeat the permanent pure rim. Under it print four bands across all twelve sectors. Use pure at 70–80, tint at 58–68, tone at 46–56 and shade at 34–44. Start variations with equal parts hue and white, middle gray (#808080) or black respectively. Keep hue identity and variation kind in each sample. Leave two units of mask between radial openings.

The key arrow points at offset zero. For each enabled step d, expose four ±11° slots at offset 30d. Derive the key k from the arrow using the nearest sector to H + B. Read wrap(k + d, 12) at the aperture center. Between snap points, two sides of a window can expose different patches. The palette follows the centerline and tapping either fragment samples the actual underlying sector. Selecting a key sets H to 30k − B. The rear model and all control settings persist when the wheel flips.

| Shape | Ordered offsets from key |
| --- | --- |
| Complementary | 0, 6 |
| Split complementary | 0, 5, 7 |
| Analogous | 0, 1, 11 by default. Three to five hues with 1- or 2-sector neighbor spacing |
| Triadic | 0, 4, 8 |
| Tetradic rectangle | 0, d, 6, 6+d with d from 1 to 5 and default 2 |
| Square | 0, 3, 6, 9 |
| Monochromatic | 0 with its variations |
| Double split complementary | 1, 5, 7, 11. Both neighbors of the key and both neighbors of its complement |
| Custom | Key first, then unique user offsets in 30° increments |

Focused mode isolates the active diagram and its openings. Traditional reference shows the union of openings and the standard diagrams, with the active relationship emphasized and used for copying. The key's four windows remain visible even in double split complementary so the arrow always has a reference. The complementary indicator is a diameter, analogous uses an arc, and monochromatic uses a radial line. Other diagrams connect their member points in circular order. Mask geometry and printed diagrams share the same generated offsets, and both turn with H. Rotating the mask keeps the mesh and artwork in place on that layer.

Digital RGB uses 12 equally spaced HSL angles, starting at red with saturation 100% and lightness 50%. Both models use discrete sectors and the same 30° mechanics. RYB offsets address traditional color indices. RGB offsets address HSL hue angles on the digital ring. Palette order starts at the key whenever the key belongs to the relationship, then follows clockwise order. Custom offsets follow the order entered. Monochromatic shows all four bands. At extreme strengths different hues can produce identical digital colors, such as all hues reaching white at 100% tint. The palette keeps the hue labels and positions so that these outcomes remain clear.

The physical reference starts with 50% variation strength and middle sRGB gray for tones. Strength changes the tint, tone and shade tracks together. Selecting a palette band changes which track the palette shows while all four tracks remain available on the wheel. Copying uses one semantic color per line in the selected format. HSL is calculated from the same 8-bit sRGB value shown in the swatch.

## Input contract

1. On primary pointer down, map client coordinates through the current camera ray onto the active sheet plane. Invert the inspection and flip transforms to get face coordinates. In SVG invert the screen transform. Freeze this frame for the gesture. Ignore extra pointers. Capture the initiating pointer and record start pose and target.
2. The rim and exposed holes drag the carrier. Solid mask, indicators and value chips drag that mask. Only visible colors can be selected. Ignore the pivot and radius below 8. Use the same contours for occlusion and picking. Restrict touch-action suppression to manipulation areas and preserve page zoom elsewhere.
3. Latch drag when maximum displacement reaches 5 CSS px for mouse or pen, 8 for touch. Start tracking from the threshold sample so there is no jump. Compute θ = atan2(x,y) in degrees. Add wrap(current − previous + 180,360) − 180 each move to the grabbed layer only. Thus 359° to 1° adds 2°. Pause inside the dead zone or on missed intersections and rebase on reentry.
4. Release after drag consumes the click even if the pointer returned. With snap enabled round m − b to the nearest 30° and solve for the moving layer only, ties clockwise in relative angle. Otherwise keep the exact pose. No inertia. On cancellation, unexpected capture loss or Escape restore the starting pose, release capture and suppress selection.
5. Below threshold, release over the same semantic patch selects it. Copy requires a separate action. A region ID includes face, print, sector and track or fixed chip. Resolve the visible set before picking. Reconcile selection on exposure changes and preserve valid selections per face.
6. A dedicated Inspect mode routes drags exclusively to object tilt, limited initially to ±35° pitch and yaw. Default near frontal at 4° pitch. Reset restores framing and tilt only. Flip rotates the entire assembly 180° around local Y. Suspend picking during transit and preserve pose. Reduced motion and flat mode switch faces immediately.
7. Provide named native controls for each layer's previous and next step, flip, view reset, inspection increments, selection and copying. Focused layer arrows step 30°, with fine 1° steps when unsnapped using Shift. Tab reaches a roving list of exposed samples. Arrows navigate, Enter or Space selects. Announce committed changes and copy success or failure. Offer selectable text on clipboard denial.

## Data and rendering parity

The pure TypeScript engine owns versioned anchors, recipes, relationship indices and conversions. Artistic RYB mixing interpolates continuous ratios between anchors and their computed midpoints. The rear RYB wheel uses discrete sectors. Digital RGB harmony uses its own HSL positions. The controls label the active model.

The engine stores opaque sRGB channels on 0–1 as floating-point values. Culori converts to HSL, HSV, OKLCH, D50 CIELAB and linear sRGB. At the sRGB boundary, clip each channel to the displayable range. Very saturated colors can shift hue under clipping. Reject invalid and translucent input. HSV and HSL leave achromatic hue undefined. Relative luminance uses the WCAG linear-sRGB coefficients. The wheel print, flat swatch, HEX and integer RGB all use the same nearest 8-bit encoding. Three.js decodes the print bytes to its linear working space and emits sRGB with tone mapping disabled for the print. The CMYK readout derives a profile-independent estimate using black extraction. A print workflow requires the destination ICC profile. The inspector always uses the engine value for copying.

Generate both Three.js and SVG from shared contour descriptors, transforms, sample IDs and state. Offer explicit flat view and switch to SVG on unsupported WebGL, initialization failure or context loss. Preserve poses, relationship, active selection and copy behavior. Omit depth-only controls there. Test identical picks and values in both views at stops, boundaries and after flips.

Use demand rendering, invalidating on visible state, camera, asset or viewport changes and during active motion. Request WebGL 2 from the visible wheel canvas. Flat mode and direct Tools visits need no WebGL context. On iPhone and iPad, start in the SVG view and keep 3D available under View. Stop the render loop while the document is hidden and complete any active snap or flip before resuming. Unmount the renderer on Tools routes and dispose replaced resources. Cap DPR at 3 and rasterize print maps to a 2D canvas at up to 2048px before uploading to WebGL. Wheel SVG export uses vector contours. Track idle frames, route cleanup and memory separately from physical-device responsiveness.
