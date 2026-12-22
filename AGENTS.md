# Working on Chroma

Read PRODUCT.md, DESIGN.md, WHEEL_SPEC.md and ROADMAP.md first. Implement only the explicitly approved phase. Stop at its gate and report checks and limitations. Phase 2 uses registration fixtures. Phase 3 requires explicit approval.

## Boundaries

Create modules when they have real consumers. These paths are ownership rules for future code.

- src/main.tsx mounts React. src/workspace owns layout and inspector. src/ui owns reusable accessible controls. src/styles/tokens.css owns theme roles.
- src/wheel/geometry owns pure contours and layer dimensions. src/wheel/render owns Three.js, React Three Fiber and SVG adapters. Use Drei only for a concrete need.
- src/interaction owns projection adapters, gesture state and keyboard commands. src/state coordinates shared pose and selection via Zustand when needed. Derive visible samples from a single snapshot.
- src/color owns pure TypeScript models, mixing, harmony and Culori conversions. No React, rendering or store imports. Use traditional RYB indices and semantic values. Never infer codes from lit pixels.
- Keep types with owners. Use src/types only for shared contracts. Colocate Vitest unit tests and put Playwright journeys in tests/e2e when introduced.

## Standards

Use strict types, small deterministic functions, native controls and lightweight CSS. Keep the wheel primary, chrome neutral and artwork original. Preserve flat mode, keyboard access and reduced motion. Avoid speculative dependencies, fake controls and empty scaffolding.

Use Node 24 and npm ci from the lockfile. Run npm run dev locally, npm run typecheck for diagnostics, npm run build for type checking and bundling, and npm run preview for the built site. Verify relevant screen sizes and run applicable tests before handoff.

Preserve .agents and skills-lock.json. Read the actual relevant SKILL.md before use. Use Impeccable for product and design direction. Reserve better-interface, better-layout, better-ui, better-typography, better-colors and better-accessibility for focused interface work. Use better-motion, animate, review-animations or improve-animations only for matching motion tasks. Avoid bulk skill loading and repeated audits.
