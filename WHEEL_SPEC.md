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

Print a full 12-cell track under each slot radius, one cell for each base combined with that track's addition. Extend ink to the midpoint between adjacent tracks so edge views stay covered. This gives 60 fixed samples. Turning changes exposure without repainting the sheet. At F − B = 30° the bases in order become 11, 0, 1, 2, 3. At 90° the white slot sees red. Verify blue over yellow gives green, white over red raises lightness and black over orange lowers it.

During free rotation a slot may straddle two samples. Render both clipped fragments. Use the centerline for live readouts and the actual hit angle for selecting either fragment. A selected fragment retains its identity until hidden, then clear it. Never interpolate neighboring printed cells in physical mode.

Use the lower mask arc from 105° to 255° at radii 59–75 for ten neutral chips labeled 1–10. For index i from 0 to 9 use equal sRGB channels round(255 i / 9). Phase 2 identifies these samples. Later phases add copying and comparison beside a hue. These are code steps, with no claim of uniform perceived brightness.

Default to a fixed equal-parts artist approximation. In Phase 3 define a reviewed symmetric RYB pair table with primary pairs reproducing the secondary anchors. Preserve identical inputs. For digital ratios interpolate from base through midpoint to addition in a documented perceptual space with exact endpoints. White and black produce tints and shades. Offer gray and a custom sRGB addition in a separate comparison with labeled base, addition, proportion and result. Preserve all five traditional tracks when changing digital controls.

## Reverse print and mask

Repeat the permanent pure rim. Under it print four bands across all twelve sectors. Use pure at 70–80, tint at 58–68, tone at 46–56 and shade at 34–44. Start variations with equal parts hue and white, middle gray (#808080) or black respectively. Keep hue identity and variation kind in each sample. Leave two units of mask between radial openings.

Key arrow points at offset zero. For each enabled step d expose four ±11° slots at offset 30d. Derive the key k from the zero aperture and read wrap(k + d, 12). Draw the corresponding rays and polygon in the inner 32 units around the cap, with distinct line patterns and a legend in reference mode. Rotate all openings and marks with H. Changing relationships can swap a procedural mask insert while preserving H.

| Shape | Ordered offsets from key |
| --- | --- |
| Complementary | 0, 6 |
| Split complementary | 0, 5, 7 |
| Analogous | 0, 1, 11 |
| Triadic | 0, 4, 8 |
| Tetradic rectangle | 0, 2, 6, 8 |
| Square | 0, 3, 6, 9 |
| Monochromatic | 0 with its variations |
| Custom | Key first, then unique user steps modulo 12 |

Isolate one shape by default. Traditional reference shows the union of openings and all standard diagrams, retaining one active relationship for copying. Palette order follows the table for the chosen band. Monochromatic uses the four bands. Validate yellow/violet, blue/orange and red/green pairs, plus yellow/red/blue and orange/violet/green triads. Moving the key by one step advances every member together.

## Input contract

1. On primary pointer down, map client coordinates through the current camera ray onto the active sheet plane. Invert the inspection and flip transforms to get face coordinates. In SVG invert the screen transform. Freeze this frame for the gesture. Ignore extra pointers. Capture the initiating pointer and record start pose and target.
2. The rim and exposed holes drag the carrier. Solid mask, indicators and value chips drag that mask. Only visible colors can be selected. Ignore the pivot and radius below 8. Use the same contours for occlusion and picking. Restrict touch-action suppression to manipulation areas and preserve page zoom elsewhere.
3. Latch drag when maximum displacement reaches 5 CSS px for mouse or pen, 8 for touch. Start tracking from the threshold sample so there is no jump. Compute θ = atan2(x,y) in degrees. Add wrap(current − previous + 180,360) − 180 each move to the grabbed layer only. Thus 359° to 1° adds 2°. Pause inside the dead zone or on missed intersections and rebase on reentry.
4. Release after drag consumes the click even if the pointer returned. With snap enabled round m − b to the nearest 30° and solve for the moving layer only, ties clockwise in relative angle. Otherwise keep the exact pose. No inertia. On cancellation, unexpected capture loss or Escape restore the starting pose, release capture and suppress selection.
5. Below threshold, release over the same semantic patch selects it. Copy requires a separate action. A region ID includes face, print, sector and track or fixed chip. Resolve the visible set before picking. Reconcile selection on exposure changes and preserve valid selections per face.
6. A dedicated Inspect mode routes drags exclusively to object tilt, limited initially to ±35° pitch and yaw. Default near frontal at 4° pitch. Reset restores framing and tilt only. Flip rotates the entire assembly 180° around local Y. Suspend picking during transit and preserve pose. Reduced motion and flat mode switch faces immediately.
7. Provide named native controls for each layer's previous and next step, flip, view reset, inspection increments, selection and copying. Focused layer arrows step 30°, with fine 1° steps when unsnapped using Shift. Tab reaches a roving list of exposed samples. Arrows navigate, Enter or Space selects. Announce committed changes and copy success or failure. Offer selectable text on clipboard denial.

## Data and rendering parity

The pure TypeScript engine owns versioned anchors, recipes, relationship indices and conversions. Continuous artistic RYB interpolates between successive anchors including 11→0, with a separate coordinate from digital RGB mode. RGB mode can use evenly spaced HSL hue positions with its own labels and relationships. Clearly label the active model. Neither artistic model predicts pigment chemistry, paint strength or substrate.

Use Culori for supported conversions between sRGB, HSL, HSV, OKLCH and CIELAB (D50). Keep precision internally. Map out-of-gamut results to sRGB consistently before display and export. Derive HEX and integer RGB from the same rounded bytes. Document achromatic hue as undefined. Label algebraic CMYK approximate, handle pure black explicitly and make no print-profile claims. Inspector and flat SVG use opaque sRGB without filters, lighting or tone mapping. Never sample the framebuffer for a code.

Generate both Three.js and SVG from shared contour descriptors, transforms, sample IDs and state. Offer explicit flat view and switch to SVG on unsupported WebGL, initialization failure or context loss. Preserve poses, relationship, active selection and copy behavior. Omit depth-only controls there. Test identical picks and values in both views at stops, boundaries and after flips.

Use demand rendering, invalidating only on visible state, camera, asset or viewport changes and during active motion. Cache print assets, geometry and materials. Dispose replaced resources. Coalesce pointer updates to a frame, avoid React work per mesh per move and cap DPR initially at 2 desktop and 1.5 mobile. Reduce shadows and tessellation first on constrained devices. Check idle frames, memory after repeated flips and drag responsiveness on actual iPhone and iPad.
