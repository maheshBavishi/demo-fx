// Renders the home hero background from the owner's background image (design/fx-bg-hero/hero-source.webp, sent
// 2026-11-24: black, graphite waves with a lime highlight, no grid and no chart ghosts) into
//   public/fx-bg/hero/hero-base.webp  painted by CSS on the hero's ::before (pinned to the bottom, cover)
// at 2x its size (Lanczos + a light sharpen) for high-density screens. The same file is copied to the local reference
// site (../hashgraphvc-local/fx-bg/hero/). The earlier artwork (design/fx-bg-trading/) is no longer used: its textures
// carried ghosts of its old candle chart (the "shadows" the owner saw).
// True 8K detail needs a source at 8K: replace hero-source.webp with it and set SCALE so the output stays ~8K wide.
// Usage (from fxlyf-next-source):  node scripts/build-hero-background.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SCALE = 2;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'design', 'fx-bg-hero', 'hero-source.webp');
const outs = [path.join(root, 'public', 'fx-bg', 'hero'), path.join(root, '..', 'hashgraphvc-local', 'fx-bg', 'hero')];

const { width, height } = await sharp(src).metadata();
const W = width * SCALE, H = height * SCALE;
const rendered = await sharp(src)
  .resize({ width: W, height: H, kernel: 'lanczos3' })
  .sharpen({ sigma: 0.8, m1: 0.6, m2: 1.2 })
  .raw()
  .toBuffer({ resolveWithObject: true });
const encode = (img) => img.webp({ quality: 88, effort: 6, smartSubsample: true }).toBuffer();
const webp = await encode(sharp(rendered.data, { raw: rendered.info }));
// Phones (2026-11-25): on screens up to 540px wide the hero is at most 0.57 as wide as it is tall (measured 320-540px),
// so "cover" scales the picture by its HEIGHT and shows only a centred slice. The portrait file is exactly that slice
// (centred, full height, aspect PORTRAIT_ASPECT with a safety margin), cut from the same rendered pixels before encoding:
// on those screens it is drawn at the same scale and position as the full file - same detail, same crop, ~1/3 the bytes.
// Only the rebuild uses it (styles/fxlyf-enhancements.css, @media (max-width: 540px); preloaded by app/page.tsx).
const PORTRAIT_ASPECT = 0.62;
const pw = Math.round(H * PORTRAIT_ASPECT), left = Math.round((W - pw) / 2);
const portrait = await encode(sharp(rendered.data, { raw: rendered.info }).extract({ left, top: 0, width: pw, height: H }));
const same = (file, buf) => fs.existsSync(file) && Buffer.compare(fs.readFileSync(file), buf) === 0;
for (const dir of outs) {
  fs.mkdirSync(dir, { recursive: true });
  if (!same(path.join(dir, 'hero-base.webp'), webp)) fs.writeFileSync(path.join(dir, 'hero-base.webp'), webp);
}
fs.writeFileSync(path.join(outs[0], 'hero-base-portrait.webp'), portrait);
console.log('hero-base.webp', `${W}x${H}`, (webp.length / 1024).toFixed(0) + ' KB', '| hero-base-portrait.webp', `${pw}x${H}`, (portrait.length / 1024).toFixed(0) + ' KB');
