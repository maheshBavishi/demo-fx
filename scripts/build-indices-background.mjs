// Builds everything the Indices page hero background needs, for the rebuild AND the local reference site.
// Source: the owner's backdrop (fxlyf-indices-background-8k.zip, 2026-11-24): design/fx-bg-indices/indices-source.png,
// 1672x941, dark emerald fog, two glowing price lines, flowing floor waves. (The ZIP's 7680x4320 PNG is a plain
// Lanczos upscale of this same file, so it adds no detail; the sharp "8K" part is the canvas light layer, drawn at the
// screen's own pixel density by lib/fx-bg/indices-scene.ts.)
// Writes, into public/fx-bg/indices/ and ../hashgraphvc-local/fx-bg/indices/:
//   indices-bg-1x.webp   1672x941   ordinary screens, phones
//   indices-bg.webp      3344x1882  2x: high-density laptops, 4K desktops (Lanczos + light sharpen)
//   indices-globe.webp, indices-card-1..3.webp   the page's globe picture split into a globe layer and three card
//                                   layers (1536x1024 each, transparent elsewhere): the cards float on their own
//   indices-arrow-mask.png          where the lime arrow (and the globe rim's lime glints) are in the page's globe
//                                   picture: mask for the arrow glow and the energy spark
// and, local site only (generated, do not edit there):
//   indices-scene.js     lib/fx-bg/indices-scene.ts transpiled (same code as the rebuild)
//   indices-hero.css     styles/fx-indices-hero.css with ".fx-indices-hero" → the Indices-only hero selector,
//                        after a header that paints the still picture before any script runs
// The local loader is hashgraphvc-local/fx-bg/indices/indices-hero.js (hand-written, small).
// Usage (from fxlyf-next-source):  node scripts/build-indices-background.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const local = path.join(root, '..', 'hashgraphvc-local');
const src = path.join(root, 'design', 'fx-bg-indices', 'indices-source.png');
const globe = path.join(local, 'assets', 'images', 'indices_3d_transparent.png'); // 1536x1024, the largest copy
const outs = [path.join(root, 'public', 'fx-bg', 'indices'), path.join(local, 'fx-bg', 'indices')];

// ---- backdrop
const { width, height } = await sharp(src).metadata();
const big = await sharp(src).removeAlpha()
  .resize({ width: width * 2, height: height * 2, kernel: 'lanczos3' })
  .sharpen({ sigma: 0.7, m1: 0.5, m2: 1.4 })
  .webp({ quality: 90, effort: 6, smartSubsample: true }).toBuffer();
const small = await sharp(src).removeAlpha().webp({ quality: 88, effort: 6, smartSubsample: true }).toBuffer();

// ---- arrow mask: lime pixels of the globe picture, left of the cards (x < 60%), softened a little
const g = await sharp(globe).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: gw, height: gh } = g.info;
const alpha = Buffer.alloc(gw * gh);
for (let y = 0; y < gh; y++) for (let x = 0; x < gw * 0.6; x++) {
  const i = (y * gw + x) * 4, r = g.data[i], gg = g.data[i + 1], b = g.data[i + 2], a = g.data[i + 3];
  if (a > 60 && gg > 150 && r > 100 && gg > b + 70 && r > b + 40) alpha[y * gw + x] = Math.min(255, (gg - b) * 2);
}
const maskAlpha = await sharp(alpha, { raw: { width: gw, height: gh, channels: 1 } })
  .blur(2.2).resize({ width: 768, height: 512 }).extractChannel(0).raw().toBuffer();
const rgba = Buffer.alloc(768 * 512 * 4, 255);
for (let i = 0; i < 768 * 512; i++) rgba[i * 4 + 3] = maskAlpha[i];
const mask = await sharp(rgba, { raw: { width: 768, height: 512, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();

// ---- the globe picture split into layers (same canvas size, transparent elsewhere), so the cards can float on
// their own and every layer keeps its own complete shadow and glow. The globe ends at x 910, the cards start at 940;
// the cards sit in bands with clear gaps (rows 122-343, 382-603, 643-865).
const CUT_X = 925, BANDS = [[0, 362], [362, 623], [623, gh]];
const layer = async (keep) => {
  const d = Buffer.from(g.data);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (!keep(x, y)) d[(y * gw + x) * 4 + 3] = 0;
  return sharp(d, { raw: { width: gw, height: gh, channels: 4 } }).webp({ quality: 92, alphaQuality: 100, effort: 6 }).toBuffer();
};
const layers = { 'indices-globe.webp': await layer((x) => x < CUT_X) };
for (let i = 0; i < 3; i++) {
  const [y0, y1] = BANDS[i];
  layers[`indices-card-${i + 1}.webp`] = await layer((x, y) => x >= CUT_X && y >= y0 && y < y1);
}

for (const out of outs) {
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'indices-bg.webp'), big);
  fs.writeFileSync(path.join(out, 'indices-bg-1x.webp'), small);
  fs.writeFileSync(path.join(out, 'indices-arrow-mask.png'), mask);
  for (const [name, buf] of Object.entries(layers)) fs.writeFileSync(path.join(out, name), buf);
}

// ---- local site: scene JS + CSS
const banner = (what) => `/* GENERATED by fxlyf-next-source/scripts/build-indices-background.mjs from ${what}. Do not edit here. */\n`;
const tsSrc = fs.readFileSync(path.join(root, 'lib', 'fx-bg', 'indices-scene.ts'), 'utf8');
const js = ts.transpileModule(tsSrc, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ES2020, removeComments: false } }).outputText;
fs.writeFileSync(path.join(local, 'fx-bg', 'indices', 'indices-scene.js'), banner('lib/fx-bg/indices-scene.ts') + js);

const HERO = 'html .marketHeroBanner-module-scss-module__3M-mGG__marketHeroSection:has(img[src*="/indices_3d"])';
const css = fs.readFileSync(path.join(root, 'styles', 'fx-indices-hero.css'), 'utf8').replaceAll('.fx-indices-hero', HERO);
const header = `${banner('styles/fx-indices-hero.css')}/* Linked from indices/index.html, and loaded by fxlyf-site.js when the Indices hero appears after in-app navigation.
   Everything is scoped to the market hero that shows the Indices globe picture (Metals, Commodities, Crypto and Stock
   reuse the same hero class). "html" + !important: outranks fxlyf-perf.css "flatten page surfaces".
   1) the still picture is painted at once by the section's ::before (no script needed, also the reduced-motion frame
      and the fallback if scripts fail); 2) indices-hero.js adds the animated layers after React has hydrated. */
${HERO}::before {
  content: "" !important; position: absolute !important; inset: 0 !important; z-index: 0 !important; pointer-events: none;
  background: image-set(url(/fx-bg/indices/indices-bg-1x.webp) 1x, url(/fx-bg/indices/indices-bg.webp) 2x) 100% 50% / cover no-repeat, #040806 !important;
  display: block !important; opacity: 1 !important;
}
/* the backdrop carries its own price lines and floor: no live WebGL floor chart on this page */
${HERO} > .fx-bg { display: none !important; }
${HERO} > [class*="__contentAlignment"] { z-index: 2; }
/* --- shared (same as the rebuild) --- */
`;
fs.writeFileSync(path.join(local, 'fx-bg', 'indices', 'indices-hero.css'), header + css);

console.log('indices-bg.webp', `${width * 2}x${height * 2}`, (big.length / 1024).toFixed(0) + ' KB;',
  'indices-bg-1x.webp', `${width}x${height}`, (small.length / 1024).toFixed(0) + ' KB;',
  'mask', (mask.length / 1024).toFixed(0) + ' KB; local indices-scene.js + indices-hero.css written');
