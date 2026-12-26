<p align="center">
  <img src="public/chroma.svg" width="64" height="64" alt="Chroma segmented wheel mark">
</p>
<h1 align="center">Chroma</h1>
<p align="center"><strong>A physical color wheel for the digital creative workspace.</strong></p>
<p align="center">
  <a href="#features">Features</a> · <a href="#usage">Usage</a> · <a href="#installation">Installation</a> · <a href="#contributing">Contributing</a>
</p>

![Chroma’s Mixing workspace with five windows, a grayscale arc, a green mix in the inspector and five results in the palette tray](docs/images/mixing-wheel.jpg)

## About

Chroma is a browser-based color exploration and design application inspired by traditional double-sided artist’s color wheels. Turn a layered disc to reveal mixtures through windows, then flip the wheel to align a key hue with its harmonies. Inspect the color you see, copy its numeric value, or build a palette around it.

The wheel and its companion tools support graphic and brand designers, artists, illustrators and developers. Chroma is independently developed and has no affiliation with the manufacturer of the reference wheel.

## Features

### Physical wheel and color mixing

- Rotate the rim and each face’s mask independently. Flip, tilt and zoom the 3D wheel, snap to 30° stops or switch to a flat SVG view. Use a mouse, touch, pen or keyboard controls.
- Five mixing windows reveal the results of adding red, yellow, blue, white or black. Adjust how much color is added and compare the result against the ten-step grayscale on the front.
- **Artistic RYB** follows traditional artist-wheel relationships with representative sRGB colors. **Additive RGB light** sums contributions in linear RGB. **Approximate pigment** models optical density with three linear RGB channels.

### Harmony and inspection

![Reverse wheel showing a triadic relationship, its variation windows and three generated swatches](docs/images/harmony-wheel.jpg)

- Choose traditional **RYB** or digital **RGB** harmony sectors. Explore complementary, split complementary, double split complementary, analogous, triadic, tetradic, square, monochromatic and custom relationships.
- Inspect pure hues, tints, tones and shades through the reverse windows. Adjust variation strength and switch between a focused diagram and the traditional reference layout.
- Inspect and copy **HEX, RGB, HSL, HSV, OKLCH, CIELAB and approximate CMYK**. Preview edits in the inspector. Copy a single swatch or the whole generated palette. If clipboard access fails, Chroma presents selectable text.

### Color tools

![Tools directory with a still-life photograph and previews of contrast, vision simulation, color distribution, design proofs and color theory](docs/images/tools-directory.jpg)

| Tool | What you can do |
| --- | --- |
| Image colors | Open an image, extract a palette, sample an exact pixel and save colors or find the nearest harmony key. |
| Contrast checker | Compare text and background colors, check WCAG contrast thresholds and try a suggested foreground. |
| Color vision simulation | Compare the original palette with approximate protanopia, deuteranopia, tritanopia and grayscale views. |
| Color distribution | Assign dominant, secondary and accent colors and explore a 60–30–10 starting point. |
| Design previews | Apply palette roles to editorial, poster, brand identity, website and light/dark proofs. |
| Color theory | Explore interactive examples of mixing, harmony, simultaneous contrast and other color concepts. |

### Palettes, workspace and offline use

- Save generated palettes or create your own. Search, rename or duplicate saved palettes, reorder and lock their swatches, and undo or redo changes during the session.
- Export palettes as **ASE, GPL, SVG, PNG, Chroma JSON, CSS custom properties, or HEX, RGB and HSL text**. Export the wheel as editable SVG, flat PNG or a rendered 3D PNG. Import Chroma JSON and back up or restore your local palette library.
- Collapse either dock or the palette tray into edge handles, use fullscreen focus mode, and choose a dark or light theme. Palette data and workspace preferences persist in the browser.
- Image processing runs locally. Chroma requires no account. With a supported browser, the production build becomes available offline after the service worker finishes caching. Browser storage belongs to the site origin, so export a backup before switching sites or clearing site data.

<details>
<summary>More screenshots</summary>

**Compact workspace**

![Expanded wheel stage with collapsed Controls, Color and Triadic tray handles](docs/images/compact-workspace.jpg)

**Light theme, inspector and generated palette**

![Light Harmony workspace with a selected red swatch, numeric readouts in the inspector and a triadic palette along the bottom](docs/images/light-workspace.jpg)

**Image colors**

![Color extraction workspace showing the demo still life and colors sampled from the image](docs/images/image-colors.jpg)

**Contrast checker**

![Text and background preview above a contrast ratio and WCAG threshold results](docs/images/contrast-checker.jpg)

</details>

## Usage

1. **Mix colors.** Open **Mixing** and drag the solid mask to align the labeled additions with the rim hues. Read the exposed mixtures, adjust **Mixing model** or **Added color**, then select a window or palette swatch to inspect it. Use the **Mask** or **Rim** rotation buttons for keyboard control.
2. **Build a harmony.** Open **Harmony**, choose a **Relationship**, and turn the mask or choose a **Key color**. Explore the pure, tint, tone and shade bands, then copy or save the generated palette from the tray.
3. **Use a tool.** Open **Tools** and choose a utility. Start with the demo, then switch **Palette source** to use current wheel colors, the working palette or a saved palette.
4. **Make room for the wheel.** Collapse a panel or tray with its chevron and reopen it from its edge handle. Use **Fullscreen** for focus mode, the theme button to switch appearance, or **Reset workspace layout** to restore the panels. On narrow screens, look for these commands under **View**.
5. **Download a palette.** In the wheel workspace, open **Export and backup**. Select the live or saved palette, choose a format, then select **Download palette**.

### Try it on a project

| Project | Starting point |
| --- | --- |
| Brand identity | Build an analogous set, assign the colors to roles and try the Brand identity preview. |
| Poster | Start with a complementary pair and give the accent a smaller share in Color distribution. |
| Moodboard | Extract a palette from an image, then sample a detail and save it with the set. |
| Accessible typography | Test a foreground and background pair, then compare the suggested foreground against the target contrast ratio. |
| Design system | Use a monochromatic harmony to compare tints, tones and shades of one hue. |
| Learn color theory | Pair the interactive reference with the wheel and watch which windows open as you change relationships. |

## Installation

Install **Node.js 24**, npm and Git.

```sh
git clone https://github.com/Mohnish5/chroma-color-wheel.git
cd chroma-color-wheel
npm ci
npm run dev
```

Open the URL printed by Vite. Run the following commands to test and preview the production build.

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
```

The Playwright suite starts its own production preview. To use installed Edge for the suite, set the environment variable `CHROMA_BROWSER=msedge`. The development server leaves the service worker disabled.

### Static deployment

Publish the contents of `dist/` over HTTPS. Configure navigation fallback to `index.html` for `/tools` and `/tools/*`. Serve `sw.js`, the manifest and other assets directly. Revalidate the app shell, manifest and worker, and cache fingerprinted assets as immutable.

For a subdirectory such as `/chroma/`, build with `npm run build -- --base=/chroma/` and scope the fallback to that directory. Verify a direct Tools URL and check **Export and backup** for the offline status after deployment.

## Technology and architecture

| Area | Implementation |
| --- | --- |
| Wheel rendering | [`src/wheel`](src/wheel) uses Three.js and React Three Fiber for the on-demand WebGL scene and shared geometry for the SVG view. |
| Mechanical interaction | [`src/interaction`](src/interaction) tracks disc pose, snapping, hit testing and selection. React state coordinates the workspace around this instrument. |
| Color calculations | [`src/color`](src/color) keeps mixing, harmonies, readouts and conversions separate from rendering. Culori handles color conversions and interpolation. |
| Workspace and Tools | [`src/workspace`](src/workspace) contains the React interface, Lucide icons and dedicated tool routes. CSS tokens provide the shared design system. |
| Persistence | Browser storage holds palettes and preferences. [The service worker](scripts/worker.js) caches production assets for offline use. |
| Exports | [`src/workspace/exports`](src/workspace/exports) manages downloads and import, with format encoding in the color layer. |
| Build and tests | TypeScript, Vite, Vitest and Playwright. |

Read the [product brief](PRODUCT.md), [design specification](DESIGN.md), [wheel and color specification](WHEEL_SPEC.md) and [verification record](ROADMAP.md) for implementation details.

## Color science limits

- Traditional RYB is an artistic model. Chroma’s sRGB anchors represent traditional relationships. Real pigment results depend on the material, lighting and substrate.
- The CMYK readout is a profile-independent estimate. Print values depend on the destination ICC profile.
- Colors can appear differently across displays. Values outside sRGB are clipped when converted to display swatches.
- Color vision simulations approximate how colors may appear. The contrast checker tests a specific text and background pair. Broader accessibility depends on the rest of the design.

## Contributing

Bug reports and focused proposals are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for issue, branch and pull request guidance.

## License

The repository currently has no project license. MIT is the proposed license, pending the creator’s approval. Dependency licenses remain separate. The lockfile lists MIT, ISC and BSD-3-Clause for the runtime dependency tree, with additional terms for development tooling, including MPL-2.0 for Lightning CSS. Chroma uses system fonts and ships no font files. The project’s still-life image and screenshots are documented in the credits.

## Credits

Chroma was created by [Mohnish](https://github.com/Mohnish5). Traditional double-sided artist’s color wheels provided the mechanical inspiration. The wheel artwork and Chroma mark were designed for this project. The bundled still-life example was generated for Chroma with ImageGen. The documentation screenshots show the running production build. The interface uses system fonts and Lucide icons. The color vision previews use the Machado, Oliveira and Fernandes simulation model.
