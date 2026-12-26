# Contributing to Chroma

## Report a bug or propose a change

Use the [issue tracker](https://github.com/Mohnish5/chroma-color-wheel/issues). For bugs, include steps to reproduce, expected and actual behavior, the browser and OS, and whether you were using 3D or Flat mode. For a color discrepancy, include the wheel face, model, inputs, and the values you expected and saw. Attach screenshots or sample files you can share.

For a feature proposal, describe the design task it supports and where it fits in the wheel or Tools workspace. Open an issue before undertaking a large change.

## Prepare a pull request

The project license is pending. Check the [license status](README.md#license) before forking or submitting code.

1. Fork the repository in GitHub and clone your fork. Follow the [installation guide](README.md#installation).
2. Create a focused branch such as `git switch -c fix/harmony-selection`.
3. Make the change and run `npm test` and `npm run build`. Run `npm run test:e2e` when changing browser behavior, rendering, interactions or export and offline flows.
4. Push your branch to your fork and open a pull request against the project’s default branch. Link the issue, summarize the change and list the checks you ran. For visual changes, include representative screenshots.

## Maintain the instrument

- Keep color calculations in `src/color` and derive inspector and export values from the shared color data. Check that relevant samples agree between 3D and Flat mode.
- Keep mechanical input separate from rendering and workspace UI. Give pointer interactions keyboard equivalents and preserve visible focus and reduced-motion behavior.
- Reuse the design tokens and existing controls. Verify affected desktop and narrow layouts, both themes where relevant, and the non-WebGL path when changing the wheel.
- Follow [AGENTS.md](AGENTS.md), [DESIGN.md](DESIGN.md) and [WHEEL_SPEC.md](WHEEL_SPEC.md). Preserve the installed skills and lockfile.
