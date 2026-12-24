# Chroma

Chroma is a browser-based color wheel and palette workspace. Turn the mixing and harmony masks independently, inspect the color in a window and copy its numerical value. The Tools pages cover image sampling, text contrast, color vision simulation, composition previews and color theory. Saved palettes, preferences and image processing stay in the browser.

## Develop locally

Use Node.js 24 and npm. Run these commands from the project directory.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Build and preview the distribution to check offline behavior.

```sh
npm run build
npm run preview
```

Vite preview is for local verification. The development server leaves the service worker disabled.

## Test

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm audit
```

The Playwright suite serves the production build. To use an installed Chromium browser such as Microsoft Edge, set `CHROMA_BROWSER=msedge` in the command environment. The suite uses Chromium-specific automation for stylus input and rendered pixels.

## Deploy statically

Publish the contents of `dist/` on a host with HTTPS. Serve JS, CSS, images, `manifest.webmanifest` and `sw.js` as files. Rewrite navigation requests for `/tools` and `/tools/*` to the app’s `index.html` so direct links and refresh work. Keep missing asset requests as 404 responses.

For a subdirectory such as `/chroma/`, build with the matching absolute base.

```sh
npm run build -- --base=/chroma/
```

Publish that output under `/chroma/` and scope the route rewrite to that directory. Serve the worker with a JavaScript MIME type. Revalidate `index.html`, the manifest and `sw.js`, and cache fingerprinted files in `assets/` as immutable. Publish the output together and retain the previous hashed assets through the deployment if the host allows it.

Offline use starts after the first successful cache install. The status is shown under **Export and backup**. When an update waits, close all Chroma tabs and installed windows, then reopen the app. Installation depends on the browser and operating system.

## Color and compatibility limits

- Artistic RYB uses representative sRGB anchors and OKLab interpolation. Approximate pigment mixing is an optical-density model based on three linear-light RGB channels. Paint depends on its pigments, medium and substrate.
- The inspector clips out-of-gamut channels to sRGB. CMYK is a profile-independent estimate. For print production, use the destination ICC profile in a color-managed application.
- Color vision simulations are approximations. The contrast checker reports the selected text pair against WCAG thresholds.
- Flat mode provides the wheel and color controls without WebGL 2. Rendered 3D PNG export depends on the graphics device and its maximum renderbuffer size. SVG and flat PNG are available independently.
- Browser storage is local to the origin and can be cleared or evicted. Export a JSON library backup before switching origins or clearing site data. Clipboard denial leaves selectable text for manual copying.
- Image extraction processes a downsampled preview. Individual picks read the decoded image. Files are limited to 20 MiB, 24 megapixels and 12,000 pixels per side.

See the [product brief](PRODUCT.md), [workspace specification](DESIGN.md), [wheel and color specification](WHEEL_SPEC.md) and [engineering verification](ROADMAP.md).
