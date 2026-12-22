# Chroma design system

## Direction

Operate mode. The first screen is a working surface for looking closely at color. Borrow Swiss alignment and the material cues of a precision paper instrument. A single fine leader connects an indicator to its sample, repeated in the assembly drawing and later on the wheel. The workspace stays still while the object turns.

Phase 2 replaces the static assembly diagram with the physical view. Keep the test controls compact and the sample readout explicit. Registration colors are for alignment checks only.

## Foundations

Use lightweight CSS custom properties in src/styles/tokens.css. Introduce future roles when consumed. Keep product color data separate from theme variables.

| Role | Dark | Optional light |
| --- | --- | --- |
| Canvas | #191919 | #EAEAEA |
| Toolbar and inspector | #202020 | #F6F6F6 |
| Decorative rule | #383838 | #D3D3D3 |
| Primary ink | #EFEFEF | #191919 |
| Secondary ink | #ABABAB | #555555 |

Use solid achromatic surrounds for color judgment. Theme changes leave sample bytes untouched. Reserve saturated color for the instrument and actual samples. Mark selection with a double light/dark outline and a name. Use 1px separators for persistent regions. Reserve subtle shadows for sheet separation and temporary overlays. Square workspace edges, 4px control corners and 6px popovers.

Use Segoe UI, Helvetica Neue and system sans fallbacks. At default scale use 18px/600 for Chroma, 16px/600 for section titles, 14px/600 for labels, 14px/400 for values and 13px/400 for captions. Set in rem, 1.5 line height for reading and 1.25 for short headings. Use tabular numerals for values and degrees, selectable text and 16px mobile inputs. Keep print concise and orient it to the reader on each face.

Space on a 4px grid. Use 8px within groups, 16px between groups and 16–32px outer gutters. Prefer whitespace to extra lines. Use consistent 16–20px Lucide icons with visible labels for ambiguous actions.

## Workspace contract

- Start with a roughly 56px header. Lead with Chroma, then Mixing and Harmony as face choices, then RYB or RGB. Place orientation, reset, flat view, fullscreen and theme at the trailing edge. Face selection and flip share one state.
- Center the wheel in the remaining stage, fitted to its shorter dimension with room for tilt. Keep the entire rim reachable. Indicate draggable surfaces with a grab cursor and clear touch alternatives. Fullscreen retains an exit and essential manipulation controls.
- Dock a 288–320px contextual inspector on the right when space allows. Show a flat preview, name, HEX, RGB and HSL with aligned copy actions. Disclose further formats below. Follow with the base, addition and result or key and relationship. Explain clipboard denial next to selectable text.
- Place a compact live strip below the stage. One swatch per result in mechanical order, two for complements and three for triads. Keep each swatch's selection separate from copying. Give the set one copy action.
- Move the inspector below the stage when it would leave less than 480px for the wheel. On phones wrap toolbar groups, keep face switching visible and group secondary commands in a menu. Allow vertical scrolling, safe-area insets and wrapped swatches. Keep tools in contextual views rather than permanent extra rails.

## Access and restraint

Target WCAG 2.2 AA. Require 4.5:1 for normal text and 3:1 for large text, meaningful boundaries and focus. Provide visible 2px focus rings with offset, system colors in forced contrast, native buttons, named controls, logical focus order and a DOM equivalent of every exposed patch. Aim for 44px touch targets. Test 320px reflow, 200% zoom, keyboard-only operation and screen readers. See WHEEL_SPEC.md for gesture alternatives.

Direct manipulation follows the pointer. No idle motion. Reduced motion skips spatial transitions. Never rely on animation, hover or hue alone to convey state. Maintain a fully usable flat view.

Avoid decorative blue or purple gradients, translucent glass, floating card grids, dashboard containers, badges, status ornaments, excessive pills, emoji, marketing headlines, filler instructions and gratuitous transitions. No landing page, placeholder buttons or copied reference artwork.
