# FXLYF graphite footer background — 8K

## Run on Windows
1. Extract the ZIP.
2. Double-click **index.html** to preview. No npm, installation, API key or internet needed.
3. The ready-made **fxlyf-footer-8k.png** is 7680 × 4474, matching the reference proportions. Use the UHD export button for 7680 × 4320.

## Put it on your website
Copy `fxlyf-footer-background.svg` and `background.css` to the same public directory. Load the stylesheet and add `fxlyf-footer` to your existing footer:

```html
<link rel="stylesheet" href="/background.css">
<footer class="fxlyf-footer">
  <!-- Keep your existing footer columns, legal text and newsletter form here. -->
</footer>
```

The artwork is background only: no screenshot, flattened text, fake company information or broken form. The content stays selectable and accessible.

For Next.js / React, place both files in `public/`, import the CSS globally (or copy its rules to your stylesheet), and change the CSS URL to `/fxlyf-footer-background.svg`. Example:

```jsx
<footer className="fxlyf-footer">{children}</footer>
```

The pseudo-element does not intercept clicks. Avoid a second existing `::before` decoration on the footer; merge its rules or use another wrapper. The existing footer controls its own height.

## Appearance and precision
This is a hand-coded vector recreation of the supplied reference background, not a pixel-identical extraction. Curves and metallic texture may differ slightly. The center stays dark; brushed graphite ribbons frame the upper-left, right and lower edges. Lime accents are explicitly grouped at **opacity="0.20"** in the SVG, leaving foreground content unaffected. This is a fully opaque background with faint decorative light, not a transparent cutout.

SVG is resolution independent: 8K output is rendered from vector paths, not an enlarged screenshot. The included PNG is a raster render of that SVG. Fine brushed strokes are deterministic vectors and remain crisp at larger resolutions. No motion or animation is enabled.

`background-size: 100% 100%` keeps the corner positions at arbitrary footer sizes but stretches shapes on very tall mobile footers. Use `background-size: cover` to preserve shape proportions with cropping, or use `background-position: bottom center; background-size: auto 100%` on narrow layouts. Preview the choice with your real footer content.

## File list
- `index.html`: runnable preview and PNG exporter.
- `fxlyf-footer-background.svg`: editable resolution-independent source.
- `background.css`: integration rules.
- `fxlyf-footer-8k.png`: ready-to-use 7680 × 4474 PNG.
- `README.md`: instructions.

## Quality settings
Change the neon group's opacity in the SVG to tune decorative edge visibility. Do not apply `opacity: .2` to your footer or background image because it also fades the graphite shading (and, on the footer, the text).

## Verification
The SVG was rendered and visually inspected. The bundled PNG was decoded and verified at 7680 × 4474. The actual exporter JavaScript was exercised with a native Canvas harness for both export sizes and the SVG image is embedded into the HTML to avoid file-origin image-loading issues. A real Chromium browser test could not run in this workspace because its executable was unavailable; browser interaction remains unverified here.
