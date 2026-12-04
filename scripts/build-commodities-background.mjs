// Renders the Commodities page hero background from the owner's artwork (fxlyf-commodities-background-8k.zip, sent
// 2026-11-24: copper-lit field contours under a smoky blue sky). The zip's 7680x4320 PNG (design/fx-bg-commodities/
// commodities-8k.png) is a Lanczos enlargement of the 1672x941 original (commodities-source.png), so it carries no
// more detail than the original: the page gets it at 2x (high-density / 4K screens) and 1x (phones and tablets), which
// look the same as 8K on screen at a fraction of the weight. Besides the picture, the animation needs two cut-outs:
//   com-lines.webp  the glowing copper contour lines only (alpha = line strength): light runs along exactly these
//   com-haze.webp   the blue smoke in the sky (alpha = how blue/smoky): drifts on its own, over the still sky
// Outputs go to public/fx-bg/commodities/ and ../hashgraphvc-local/fx-bg/commodities/.
// Usage (from fxlyf-next-source):  node scripts/build-commodities-background.mjs   [--skip-bg: keep the com-bg-<width> set]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'design', 'fx-bg-commodities');
const src8k = path.join(dir, 'commodities-8k.png');
const W = 1672, H = 941;                 // artwork coordinates (the animation layer's SVG uses these)
const outs = [path.join(root, 'public', 'fx-bg', 'commodities'), path.join(root, '..', 'hashgraphvc-local', 'fx-bg', 'commodities')];
const files = {};

// the picture: from the 8K file (already 16:9-fitted by the owner's script), down to 2x and 1x of the original
const pic = (w) => sharp(src8k).removeAlpha().resize({ width: w, height: Math.round(w * H / W), kernel: 'lanczos3', fit: 'fill' });
files['com-bg.webp'] = await pic(W * 2).sharpen({ sigma: 0.6, m1: 0.4, m2: 1.2 }).webp({ quality: 90, effort: 6, smartSubsample: true }).toBuffer();
files['com-bg-1x.webp'] = await pic(W).webp({ quality: 88, effort: 6, smartSubsample: true }).toBuffer();
// Responsive set for the animated layer's <picture> (2026-11-25, owner: "background coming with 8K"): AVIF + WebP at
// 960 / 1672 / 2560 / 3344 / 5120 / 7680 px wide, made from the 8K file (Lanczos; a light sharpen above the original's
// 1672 px). srcset/sizes pick by screen size and density: a phone gets ~100-160 KB, only 8K-class screens load 7680.
// --skip-bg keeps these (slow to encode) and rebuilds the rest.
const COM_WIDTHS = [960, 1672, 2560, 3344, 5120, 7680];
if (!process.argv.includes('--skip-bg')) {
  for (const bw of COM_WIDTHS) {
    const p = () => (bw > W ? pic(bw).sharpen({ sigma: 0.6, m1: 0.4, m2: 1.2 }) : pic(bw));
    files[`com-bg-${bw}.webp`] = await p().webp({ quality: bw >= 5120 ? 82 : 88, effort: 6, smartSubsample: true }).toBuffer();
    files[`com-bg-${bw}.avif`] = await p().avif({ quality: bw >= 5120 ? 55 : 62, effort: 4, chromaSubsampling: '4:4:4' }).toBuffer();
  }
}

// raw pixels at 2x for the cut-outs
const { data: rgb, info } = await pic(W * 2).raw().toBuffer({ resolveWithObject: true });
const w = info.width, h = info.height, ch = info.channels;
const lum = new Uint8Array(w * h);
for (let i = 0; i < w * h; i++) lum[i] = Math.max(rgb[i * ch], rgb[i * ch + 1], rgb[i * ch + 2]);
const blurLum = async (sigma) => sharp(Buffer.from(lum), { raw: { width: w, height: h, channels: 1 } })
  .blur(sigma).extractChannel(0).raw().toBuffer();                     // one channel (sharp returns 3 otherwise)
const near = await blurLum(6), wide = await blurLum(30);
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// copper lines: thin, bright, warm ridges (brighter than their own surroundings). Hard thresholds, no gamma boost:
// the old mask lifted faint texture (the water ripples on the plain, the grain between the field lines), so the light
// sweeping over it showed grey blotches. Weak detail is now dropped, and the plain's broad glow is left out.
const raw = new Uint8Array(w * h);
for (let i = 0; i < w * h; i++) {
  const r = rgb[i * ch], b = rgb[i * ch + 2];
  const warm = ss(15, 70, r - b);
  const ridge = ss(5, 26, lum[i] - near[i]);
  const bright = ss(45, 120, lum[i]);
  const plain = ss(60, 120, wide[i]);
  raw[i] = Math.round(255 * ridge * warm * bright * (1 - plain * 0.85));
}
// box blur (one channel, edges clamped)
const box = (src, r) => {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h), n = 2 * r + 1;
  for (let y = 0; y < h; y++) { let acc = 0; const o = y * w;
    for (let x = -r; x <= r; x++) acc += src[o + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) { tmp[o + x] = acc / n; acc += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) { out[y * w + x] = acc / n; acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
  return out;
};
// no specks: a real line runs on, so it fills a good part of the 15 x 15 box around it; the grain of the ridges and
// the sand only leaves small isolated dots (which lit up as sparkly smudges when the light went over them)
const on = Float32Array.from(raw, (v) => (v > 40 ? 1 : 0));
const density = box(on, 7);
for (let i = 0; i < w * h; i++) raw[i] = Math.round(raw[i] * ss(0.035, 0.085, density[i]));
const lines = Buffer.alloc(w * h * 4);
// a soft halo around each line (three box blurs of the clean lines, radius 2 at 2x): when light runs along a line,
// the line itself glows a little wider, like a lit filament, and never touches the texture between the lines
const halo = box(box(box(raw, 2), 2), 2);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const i = y * w + x;   // a light 3x3 soften on the core: smooth edges, no stair steps when the light runs along a line
  const core = x && y && x < w - 1 && y < h - 1 ? (raw[i] * 4 + raw[i - 1] + raw[i + 1] + raw[i - w] + raw[i + w]) / 8 : 0;
  lines[i * 4] = 255; lines[i * 4 + 1] = 214; lines[i * 4 + 2] = 160; lines[i * 4 + 3] = Math.round(Math.min(255, Math.max(core, halo[i] * 1.9)));
}
files['com-lines.webp'] = await sharp(lines, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 88, alphaQuality: 95, effort: 6 }).toBuffer();

// blue smoke: the sky's cool, lighter wisps, cut from the top right (x 52-100 %, y 0-62 %), soft on all four sides
// (the copies drift and scale, so every edge comes into view: a hard edge would show as a line in the sky), at 1x
const hx0 = Math.round(w * 0.52), hy1 = Math.round(h * 0.62), hw = w - hx0;
const haze = Buffer.alloc(hw * hy1 * 4);
for (let y = 0; y < hy1; y++) for (let x = 0; x < hw; x++) {
  const i = (y * w + x + hx0) * ch, o = (y * hw + x) * 4;
  const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2];
  const cool = Math.min(1, Math.max(0, (b - r - 8) / 50)) * Math.min(1, Math.max(0, (b - 28) / 70));
  const edge = ss(0, 1, x / (hw * 0.25)) * ss(0, 1, (hy1 - y) / (hy1 * 0.3)) * ss(0, 1, (hw - x) / (hw * 0.12)) * ss(0, 1, y / (hy1 * 0.14));
  haze[o] = r; haze[o + 1] = g; haze[o + 2] = b; haze[o + 3] = Math.round(255 * cool * edge);
}
files['com-haze.webp'] = await sharp(haze, { raw: { width: hw, height: hy1, channels: 4 } })
  .resize({ width: Math.round(hw / 2) }).webp({ quality: 82, alphaQuality: 80, effort: 6 }).toBuffer();

for (const d of outs) {
  fs.mkdirSync(d, { recursive: true });
  for (const [name, buf] of Object.entries(files)) fs.writeFileSync(path.join(d, name), buf);
}
for (const [name, buf] of Object.entries(files)) console.log(name, (buf.length / 1024).toFixed(0) + ' KB');
