# Chroma workspace specification

**Production workspace.** The [product brief](PRODUCT.md) defines the audience, the [wheel specification](WHEEL_SPEC.md) covers mechanics and color, and the [roadmap](ROADMAP.md) records verification.

## Color Tools pages

Tools opens a page directory from the wheel toolbar. The directory leads with a large sample photograph alongside smaller contrast, simulation, proportion and poster specimens. Links use the specimen and its attached caption as one target. The shell uses the wheel’s neutral tokens in both themes, with content color reserved for samples.

Each tool has a title, a compact tool index and a workbench. The main column holds the specimen and its interactive controls. The palette rail offers the studio example, wheel colors, working palette and saved palettes. Below 49rem, the rail stacks beneath the specimen and mobile inputs use 16px text. Numeric readouts use tabular figures. Secondary disclosures hold coordinate entry or swatch comparisons.

At 64rem and above the theory entry pairs the simultaneous contrast example and caption across the final row. On the three-column tablet grid it completes the row alongside Distribution and Design previews. Keep the six tool links on one horizontally scrollable line. Reveal the active link within that line without scrolling the page. Preserve its underline, inset focus indicator and native link behavior.

Use one field legend for each contrast color and keep the picker and HEX input aligned. Associate incomplete edits with the inline error and restore the last valid value when focus leaves. Keep the image target stationary while sampling. Show the loaded file name once and place sampling feedback below the preview.

The still-life asset was generated for Chroma with ImageGen and is served locally. The route mounts the existing tool functions and leaves the wheel renderer unmounted until the user returns to the instrument.

Keep the wheel controls and semantic readouts available with Flat mode when WebGL 2 fails. Retain the polite unavailable status and preserve selection and alignment. If a route or application module fails to load, show a reload action. The application may restore a session from saved preferences after reload. The wheel pose belongs to the current session.

## Direction

Operate mode. An illustrator turns the mask to compare mixtures. A designer selects a tint and transfers its exact value. A teacher flips the same object to explain a triad. In each case the eye should move from **setting → physical evidence → digital value**, with the current set directly below the wheel.

Keep the printed paper, central rivet and colored rim as the focal point. Use the existing segmented Chroma mark in one ink. Carry the wheel's fine registration marks into the software with a short centered tick above the selected palette label. Align toolbar groups, panel edges and the palette origin to the same vertical guides. Let the instrument move against a still, uninterrupted ground.

Keep the settings, sample list and digital values in separate regions. The first view demonstrates the link between the top window, the highlighted palette entry and the inspector with Yellow + Blue at 50% Artistic RYB. Use the exposed sample itself so changes to the model or ratio stay synchronized. Clear hidden picks.

## Layout contract

Dimensions are CSS pixels at a 16px root. Use rem for type, spacing, breakpoints and control minima. Measure the available workspace inside safe-area insets. Use a continuous panel surface for the toolbar, strip and docks. Only the stage uses the canvas color.

```text
 Chroma       │ Mixing  Harmony                  View controls
──────────────┼────────────────────────────────┬──────────────
 Face settings│                                │ Color
 Model        │                                │ Sample list
 Parameters   │         Physical wheel         │ Flat preview
              │                                │ Values + copy
 Rotation     │                                │ Context
──────────────┼────────────────────────────────┴──────────────
 Set + copy   │ Connected swatches with names, HEX and copy
```

| Available size | Arrangement |
| --- | --- |
| Width ≥ 1200, height ≥ 640 | Full-height grid. Columns 248 / remaining / 288. Rows 52 / remaining / 96. At 1440 × 900 the stage is 904 × 752 and the resting disc is about 684 px across. |
| Width 960–1199, height ≥ 640 | Compact desktop and landscape iPad. Columns 224 / remaining / 256. Same rows. At 1024 × 768 the stage is 544 × 620. Use 12px dock padding and icon-only view actions with names. |
| Width 680–959, height ≥ 640 | Portrait tablet and split view. One 52px toolbar, full-width stage of height `min(100vw, 56svh)`, then the 96px strip. Below, split settings and inspector equally with a single vertical rule. Let the page scroll. At 820 × 1180 the stage is about 661px high and both panel heads fit below the palette. |
| Width < 680 **or** height < 640 | Compact single column described below. Use this rule first. Short landscape screens keep a usable wheel and scroll vertically. |

**Docked layout.** Use 100dvh, zero grid gaps and minmax(0, 1fr) for flexible tracks. Side panels scroll independently. Keep Rotation at the foot of the left dock via auto top margin, after settings in normal flow when tall. Custom offsets must never push the wheel, palette or right panel. Remove the current footer and persistent instruction line. Keep the existing Viewport centered in a size container with its current fit and zoom. At 100% the full rim must clear all chrome. Clip intentional enlargement inside the stage only.

**Compact layout.** Use a single 52px toolbar, stage, selected-color row, palette, then a two-tab region labeled Controls and Color. Default to Controls. Stage height is `min(100vw, 56svh)` with a 256px minimum. Never lock page scrolling. The 52px selection row holds a 28px chip, sample name over HEX, a disclosure chevron and a separate 44px Copy HEX button. Tapping the summary opens Color and focuses the Exposed color selector. With no selection show “Choose a color” and open the exposed-color list. Picking on the disc updates the row in place without opening a panel or scrolling. Keep the current tab when flipping. Use native buttons with tab semantics, arrow navigation and one active panel. Keep redundant panel headings visually hidden in the tab layout. Include bottom safe-area padding.

At 390 × 844 the first screen should fit the toolbar, 390px stage, selection, palette, tabs and first setting. Below 480px keep the mark, both face names and View, hide the wordmark visually and retain its accessible name. Increase row heights for text enlargement. Allow long values to break and panel fields to stack. Use minimum heights for toolbar and palette tracks so larger text can expand them. Only the swatch rail may scroll horizontally inside the wheel workspace.

## Visual system

Keep CSS roles in `src/styles/tokens.css`. Dark is the first-use default. The toolbar theme button names the destination, toggles dark/light and remembers the explicit choice locally. Set the root color-scheme before paint and tolerate blocked storage. Neither theme may filter, tint or change sample bytes.

| Token | Graphite | Light | Use |
| --- | --- | --- | --- |
| `--canvas` | #191919 | #EAEAEA | Solid wheel ground |
| `--surface` | #202020 | #F6F6F6 | Toolbar, docks, palette labels, menus |
| `--field` | #191919 | #FFFFFF | Inputs and selects |
| `--rule` | #383838 | #D3D3D3 | Decorative 1px separators |
| `--edge` | #8E8E8E | #717171 | Required field boundaries and range tracks |
| `--ink` | #EFEFEF | #191919 | Text, icons, active marks, focus |
| `--secondary` | #ABABAB | #555555 | Labels, captions, units |
| `--hover` | #2E2E2E | #E6E6E6 | Pointer hover |
| `--pressed` | #404040 | #D6D6D6 | Pressed controls and selected segments |

Primary and secondary text on the panel measure 14.17:1 and 7.10:1 in graphite, 16.27:1 and 6.90:1 in light. Keep readable content on neutral surfaces. Swatches contain only the actual opaque sRGB color. Retain a fine contact shadow on the physical wheel. Use a 1px rule and a 0 4px 12px black shadow at 16% for temporary menus. All fixed surfaces are flush and square.

**Typography.** Keep one family, "Segoe UI", "Helvetica Neue", system-ui, sans-serif. Use sentence case, flush-left alignment, lining tabular numerals and fixed-width numeric columns. No display face or all-caps section labels. Keep standard color abbreviations uppercase.

| Role | Size / line height | Weight |
| --- | --- | --- |
| Chroma beside 24px mark | 18 / 24, −0.03em tracking | 600 |
| Panel heading, sample name | 16 / 20 | 600 |
| Controls, values, body | 14 / 20 | 500 controls, 400 values and body |
| Field labels, swatch captions, notes | 13 / 18 | 500 labels, 400 notes |
| Touch form values | 16 / 22 | 400 |

**Spacing and controls.** Use the 4px scale 4, 8, 12, 16, 20, 24, 32. Leave 4px from label to field, 8px between related actions, 16px between fields, 24px between sections. Default dock padding 16px, compact 12px. Use 4px control corners, 6px popovers, square swatches. Lucide icons are 18px with 1.75px strokes. Use native buttons, selects, checkboxes and ranges. Minimum target 36px square, 44px for any coarse pointer and compact layouts. Give text buttons 12px horizontal padding. Align range percentages right in a 5ch column above a 4px track with a 16px thumb.

Resting actions are transparent. Hover only on hover-capable devices. Selected segments use pressed fill, 600 weight and a 2px inner bottom rule. Reserve inverted ink/surface for Copy palette. Disabled controls use 45% ink and native disabled semantics. Give icon buttons accessible names and tooltips on hover and keyboard focus. Never substitute a tooltip for essential instructions.

## Controls and behavior

### Toolbar and stage

Align the identity block to the left dock. Replace the side caption and separate Flip button with **Mixing | Harmony** as mutually exclusive pressed buttons. Selecting the other face calls the existing physical flip once. Keep focus on the chosen button. Preserve both masks, the shared rim, valid selections and each face's settings. Suspend sampling and edits during transit.

Right-align Tilt (existing Inspect), 3D / Flat, zoom out, percentage, zoom in, Reset view, Fullscreen and Theme in that order. Use compact icon actions for reset, fullscreen and theme. Below 960px or on short screens group all view commands in a labeled View popover. When tilt is active change the trigger text to “Tilt on” and put Exit tilt first in the popover. Route tilt arrow keys to the focused trigger while the menu is closed. The popover opens below the toolbar, fits within the screen, scrolls if needed and closes on Escape, outside press or command completion. Keep it open for repeated zoom steps.

- Preserve [input rules](WHEEL_SPEC.md#input-contract). Grab the mask or rim to rotate, tap a sample to inspect, cancel with Escape. Tilt routes dragging to the whole instrument. Show grab/grabbing for rotation and the move cursor for tilt. Keep page zoom and scrolling outside manipulation areas.
- Zoom runs 70–150% in 10% steps. Reset restores 100%, default tilt and rotation input without changing disc angles. Flat uses the same samples. While 3D loads, retain the flat plate. On WebGL loss keep Flat, omit unavailable depth actions and announce “3D unavailable. Using flat view.”
- Fullscreen expands the stage within the app, hides docks and palette, keeps the toolbar with an explicit Exit action and restores the layout and focus on Escape or exit. Use native fullscreen when available with the same in-page layout as fallback. Preserve selection and view.
- Keep the interruptible 250ms full flip. Record the projected press angle and count the entire displacement after the drag threshold. Snap only on release over 70–120ms with `cubic-bezier(.23,1,.32,1)`. Keyboard and flat flips are immediate. Use the same ease-out for the 140ms desktop grid resize. Reduced motion skips both object and layout animation. Keep palette changes, direct manipulation and handle feedback immediate.
- Show Saved palettes and Export text alongside their icons from 78rem. At narrow widths retain single-row access to both faces, Tools, saved palettes and View. Keep the edge handles at 30px wide and the collapsed tray label at 32px high with at least 44px hit areas. A dialog owns its keyboard commands, close action and icon hints. Keep its header reachable when the content scrolls.

### Left dock

Use the active face name as heading. Keep the mixing model and relationship full width. In Harmony, pair short labels and fields on one line with 8px between rows. Give the key field at least 132px. Keep the two Analogous options side by side. Use “Double split” in the relationship menu and explain both pairs once below it.

- **Mixing** shows Mixing model, then Added color with percentage and slider. Default Artistic RYB, 50%. Retain Additive RGB light and Approximate pigment with their existing short explanations. Change all five tracks immediately. Keep the 12 RYB rim labels in every mixing model.
- **Harmony** shows Color model (RYB or RGB based on HSL), Key color, Relationship, one sentence from the existing definition, conditional options, Diagram (Focused / Reference), Palette variation and Variation strength. Default to RYB, yellow at rest, Triadic, Focused, Pure, 50%. Changing the key turns the mask. Expose count and spacing for Analogous, pair spacing for Tetradic, ordered add/remove offset rows for Custom. Monochromatic always shows four bands and replaces the variation select with their names. Both percentage sliders use 0–100 in steps of one.
- **Rotation** shares a row with Snap to 30° checked by default, then Mask and Rim rows with counterclockwise button, label, angle and clockwise button. Retain arrow keys for 30° steps, Shift + arrow for 1° with Snap off and arrow tilt from the active Tilt control. Give each button a layer-specific name.

### Right dock

Use a single **Color** inspector on both faces. Place the native Exposed color select first. Group visible samples by source and identify the source in the inspector. Follow with a full-width 88px flat chip, the exact RYB match, variation strength or sample source, then HEX, RGB and HSL rows. Each row has a 40px label column, selectable value and trailing Copy button. Wrap long values at component boundaries. No truncation. With no sample, keep the selector and one line “Select a color on the wheel or palette.” Omit blank previews and copy buttons.

Below the values show only the relevant context. For mixtures show base and addition with 24px chips and names, model and added percentage. The large chip is the result. For other front samples show source and nearest value step out of ten. For rear samples show family, variation, applicable strength and relationship membership in words. Keep all visible patches inspectable, including reference-only samples. If a change hides a pick, show the empty state until the next selection.

Keep HSV, OKLCH, CIELAB and approximate CMYK under More formats. Preserve the disclosure while comparing samples. Edit color applies a separate preview. The wheel and palette keep the original sample. Clear edits on a new sample, label sRGB clipping and focus the invalid input with its error and channel hint linked.

### Connected palette

Use the bottom 96px across the full grid. Align **Mixes** or the active harmony name, copy format select and Copy palette button in the left dock width, with the two controls side by side beneath the label. On portrait tablet allocate 224px to actions. On compact screens keep the disclosure and Save action above the format and copy row. A collapsed tray shows only its disclosure, name and optional miniature colors.

The remaining width is one edge-to-edge ribbon. Each cell uses a 44px color block and 52px neutral caption with name above HEX and a separate trailing Copy icon. Use equal flexible widths, minimum 148px, fitting an integer number of complete cells. Keep front captions short (“Add blue”), rear captions use the hue name with variation in the accessible name, and monochromatic captions use band names. Show full identities in the inspector. Mark the selected cell with a black/white inset double outline, centered 8 × 2px ink tick on its caption and pressed semantics. Keep keyboard focus visibly distinct.

- **Front** always shows five centerline results in Add red, Add yellow, Add blue, Add white, Add black order. At rest Yellow + Blue at 50% Artistic RYB yields Green, #399454.
- **Rear** follows the engine's ordered active palette even in Reference. Keep one to twelve entries, including equal HEX values from distinct slots. Preserve entered custom order and double split's exclusion of the key.
- Overflow scrolls horizontally within the ribbon. Support swiping and native scrolling. Only on overflow reserve 44px at each end of the rail for previous/next buttons that scroll one cell. Disable the corresponding button at each limit. Snap to whole cells. Reveal a new pick or focused item inside the rail without moving the page. Never shift the rail during rotation.
- Selecting a block or caption inspects its centerline sample. Copying leaves selection unchanged. Match by face, slot, sector and band, never HEX. A pure rim pick may highlight the corresponding pure palette hue while retaining its rim identity. A split aperture can expose two colors. The rail follows the center while a direct pick retains the exact visible fragment. Retain independent valid picks on each face.

**Copy behavior.** Default palette format HEX. Offer all seven inspector formats and remember the choice along with theme and snapping. Individual palette actions use that format. Inspector actions always use the named row. Keep existing formatting, e.g. #399454, rgb(57, 148, 84) and HSL with up to four decimals from the same rounded bytes. Copy the ordered palette as one value per line. Immediately swap the action icon or text for a check for 1.5 seconds and announce what was copied without moving focus. On failure open an anchored popover with “Clipboard unavailable. Copy this text manually.” Focus and select the read-only value or multiline set. Escape returns focus to the trigger.

## Access and boundaries

Maintain WCAG 2.2 AA contrast, 2px ink focus with 2px offset, system colors in forced contrast and descriptive names independent of hue. Keep native keyboard access to every exposed color through the select. Use one Tab stop for the active swatch, arrows to move focus, Enter or Space to select and Tab again for its copy button. Follow visual reading order at each layout. Announce committed changes only. Keep focus visible after reflow and return it to the opener after dismissal.

Avoid decorative gradients, glass, floating cards, oversized radii, badges, emoji, filler instructions, marketing copy and fake tools. Keep saved palettes and exports in secondary dialogs and analysis tools on dedicated pages.

## Maintenance checks

1. Keep a single Viewport and Instrument across themes, panel states and breakpoints.
2. Reuse the dock contents in the phone tabs. Keep shortcuts out of editable fields. Alt+Shift with M, H, R, S and I selects Mixing, selects Harmony, resets the view, toggles snapping and opens Color respectively.
3. Derive the ribbon and inspector from the same pose, visible samples and print tables. Subscribe to sector changes through Instrument, reuse alignment helpers and harmonyPalette, and centralize formatting and clipboard fallback. Keep rendering, geometry, color math and gesture handling intact.
4. Verify both faces and themes at 1440 × 900, 1280 × 800, 1024 × 768, 820 × 1180, 390 × 844, 320 × 568 and short landscape. Check keyboard, touch, 200% zoom, 12 custom colors, split windows, flip persistence, denied clipboard, fullscreen exit and WebGL loss. Run unit tests, build and Playwright journeys. Require matching wheel, palette, inspector and clipboard values in 3D and Flat.

## Phase 7C review

Reviewed the React and TypeScript workspace, native controls, CSS tokens, Three.js wheel and flat fallback against AGENTS.md, PRODUCT.md, DESIGN.md, WHEEL_SPEC.md and ROADMAP.md. The review covered the rendered interface and its input behavior. Color calculations and physical construction stayed unchanged.

| Domain | Evidence inspected | Result |
| --- | --- | --- |
| Accessibility | Edge accessibility tree, toolbar Tab order, modal focus, HEX errors | 2 fixes |
| Layout | Both faces, tabs, collapsed handles, all six Tools pages and directory | 2 fixes |
| Writing | Image chooser, offline status and tool captions | 1 fix |
| Typography | Inspector headings, palette labels, numeric values, contrast form | 1 fix |
| Colors | Dark and light captures, printed windows against semantic samples | Existing palette and selection contrast retained |
| UI | Saved palettes, export preview, toolbar and copy feedback | 2 fixes |
| Motion | Drag, cancellation, snap, flip interruption, panel resizing and reduced motion | 2 fixes |

| Severity | Domain | Location | Before | After | Why |
| --- | --- | --- | --- | --- | --- |
| High | Motion | `src/interaction/instrument.ts:48` | First movement discarded | Track from press and suspend within the pivot | A single move could lose an entire drag |
| Medium | Accessibility | `src/workspace/Workspace.tsx:207` | Wheel shortcuts active under Saved palettes | Dialog owns keyboard input | Prevent hidden changes |
| Medium | Accessibility | `src/workspace/PaletteLibrary.tsx:94`, `tools/PaletteTools.tsx:13` | Errors detached from fields and stale invalid HEX | Associate errors, focus invalid submissions and revert incomplete contrast entries on blur | The displayed pair agrees with the preview after editing |
| Medium | Layout | `src/styles/workspace.css:415` | Toolbar wrapped at narrow and intermediate widths | Compact spacing and mark below 480px | Keep room for the disc |
| Medium | UI | `src/workspace/Tooltips.tsx:52`, `Workspace.tsx:376` | Ambiguous icons, missing tool and dialog hints | Label frequent actions on wide screens and render hints in the active layer | Make actions discoverable by mouse and keyboard |
| Medium | UI | `src/workspace/PaletteLibrary.tsx:40`, `src/styles/workspace.css:580` | Empty copy actions and scrolling close controls | Omit empty copy and pin dialog headers | Keep actions useful on short displays |
| Low | Layout | `src/workspace/tools/tools.css:24` | Three mobile navigation rows and an incomplete directory grid | One scrollable row and aligned theory specimen | Reveal the example sooner |
| Low | Typography | `src/workspace/ColorInspector.tsx:132`, `tools/PaletteTools.tsx:78` | Repeated headings above the same control | Single visible label per group | Improve scanning without losing field names |
| Low | Writing | `src/workspace/tools/ImageColors.tsx:124`, `exports/ExportPanel.tsx:76` | File chooser contradicted the demo and repeated status text | Name the loaded file once and shorten status and examples | Clarify what is being sampled or downloaded |
| Low | Motion | `src/interaction/instrument.ts:201`, `src/styles/workspace.css:536` | Up to 150ms snap and fading handles | 70–120ms ease-out and instant handle feedback | Keep repeated adjustments precise |

**Verification.** Ran `npm test`, `npm run build` and `npm run test:e2e` with CHROMA_BROWSER set to msedge. All 38 unit and 25 browser tests passed. Captured both faces at seven sizes from 320 × 568 to 1440 × 900 including 740 × 375 landscape. Checked Tools at 320, 820 and 1440px, modal scrolling layouts, the first 17 Tab stops and control names in the accessibility tree. Playwright verified keyboard and touch paths, copy confirmation and denial, flat fallback, navigation, palette persistence and exports.

The final breakpoint check found a second toolbar wrap between 400 and 450px. After extending the compact toolbar, the production rebuild and all six workspace tests passed, including added checks at 400, 430 and 480px.

**Not verified** on physical touch hardware, screen readers, non-Chromium browsers or at 200% browser zoom. No full WCAG certification or hardware frame timing. Vite still flags the 932 kB physical renderer chunk.

**Interface and motion verdict — Approve** for the reviewed scope. No high-severity finding remains.
