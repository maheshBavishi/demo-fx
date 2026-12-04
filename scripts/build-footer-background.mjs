// Footer background (2026-12-02, owner's artwork fxlyf-footer-background-8k.zip -> design/fx-bg-footer/): graphite ribbons
// with lime edge lines, rendered from the owner's VECTOR source (so every size up to 8K is a real render, not an
// enlargement). The owner's reference screenshot shows the lime edge lines clearly, while the zip's SVG keeps them at
// opacity .20 (its README: "change the neon group's opacity to tune decorative edge visibility") - rendered at NEON.
// Outputs AVIF + WebP at 1920 / 3840 / 7680 px wide (aspect 1643:957) into ../hashgraphvc-local/fx-bg/footer/.
// Usage (from fxlyf-next-source):  node scripts/build-footer-background.mjs [--only 1920] [--neon 0.45]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const NEON = arg('--neon', '0.45');
const WIDTHS = arg('--only', '1920,3840,7680').split(',').map(Number);
const out = path.join(root, '..', 'hashgraphvc-local', 'fx-bg', 'footer');
fs.mkdirSync(out, { recursive: true });
let svg = fs.readFileSync(path.join(root, 'design', 'fx-bg-footer', 'fxlyf-footer-background.svg'), 'utf8');
if (!svg.includes('<g opacity="0.20" fill="none"')) throw new Error('neon group not found');
svg = svg.replace('<g opacity="0.20" fill="none"', `<g opacity="${NEON}" fill="none"`);
const VW = 1643, VH = 957;
// phone / tablet pieces (the footer there is tall and narrow, so the frame is stacked): the upper-left ribbon corner
// (+ the top of the right ribbon) and the bottom ribbon band with the bottom-right corner, each 1080 px wide
const PIECES = { top: [0, 0, 1643, 560], bottom: [0, 600, 1643, 357] };
if (!process.argv.includes('--no-pieces')) {
  for (const [name, [x, y, cw, ch]] of Object.entries(PIECES)) {
    const W2 = 1440, k = W2 / cw;
    const full = await sharp(Buffer.from(svg), { density: 72 * k, limitInputPixels: false }).resize({ width: Math.round(VW * k), height: Math.round(VH * k), fit: 'fill' }).removeAlpha().png().toBuffer();
    const piece = () => sharp(full).extract({ left: Math.round(x * k), top: Math.round(y * k), width: Math.min(Math.round(cw * k), Math.round(VW * k) - Math.round(x * k)), height: Math.min(Math.round(ch * k), Math.round(VH * k) - Math.round(y * k)) });
    await piece().webp({ quality: 86, effort: 6 }).toFile(path.join(out, `footer-m-${name}.webp`));
    await piece().avif({ quality: 62, effort: 4 }).toFile(path.join(out, `footer-m-${name}.avif`)).catch(() => {});
    console.log('wrote piece', name);
  }
}
for (const w of WIDTHS) {
  const h = Math.round(w * VH / VW);
  const img = () => sharp(Buffer.from(svg), { density: 72 * w / VW, limitInputPixels: false }).resize({ width: w, height: h, fit: 'fill' }).removeAlpha();
  await img().webp({ quality: 88, effort: 6, smartSubsample: true }).toFile(path.join(out, `footer-bg-${w}.webp.tmp`));
  let ok = false;
  for (const o of [{ quality: 66, effort: 4, bitdepth: 10, chromaSubsampling: '4:4:4' }, { quality: 66, effort: 4, chromaSubsampling: '4:4:4' }, { quality: 58, effort: 3, chromaSubsampling: '4:2:0' }]) {
    try { await img().avif(o).toFile(path.join(out, `footer-bg-${w}.avif.tmp`)); ok = true; break; } catch { /* next */ }
  }
  if (!ok) throw new Error('avif ' + w);
  for (const e of ['webp', 'avif']) fs.renameSync(path.join(out, `footer-bg-${w}.${e}.tmp`), path.join(out, `footer-bg-${w}.${e}`));
  console.log('wrote', w, 'x', h);
}
