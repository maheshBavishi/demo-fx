// Renders the Company page hero background from the owner's artwork (design/fx-bg-company/company-source.png,
// 1672x941, sent 2026-11-26 as fxlyf-company-background-8k.zip: faceted graphite walls, an emerald lit plane, glowing
// edges, a wet floor with green reflections) as a real 8K master (7680x4322) and the responsive files cut from it:
//   public/fx-bg/company/  and  ../hashgraphvc-local/fx-bg/company/
//
// The zip's own "8K" PNG is a plain 4.6x Lanczos upscale (soft: every edge is a 5-px blur at 8K). Here:
//   - the upscale is Lanczos, then sharpened at 8K scale (edges and the stone grain get their contrast back);
//   - the artwork's lit edges (measured on the picture: straight ridges, least-squares fit to the brightest
//     pixels, see EDGES; the animation layer uses the same lines) are drawn again as thin, crisp light cores on top
//     of their own soft glow;
//   - a fine stone grain (2 octaves of value noise, 1-3 px at 8K) is added to the graphite surfaces only, scaled by
//     how bright and textured the surface already is (the dark left side under the text stays clean);
// so a 1:1 crop of the 8K file shows hard edges and surface detail instead of blur. Scaled back to the source size it
// still matches the source (PSNR printed).
// Files (picked per screen by COMPANY_TIERS in lib/fx-bg/company-canvas.ts, same queries in the local CSS / JS):
//   company-bg-1920 / -3840 / -7680 .avif + .webp, company-bg-portrait.avif (right-hand slice for phones).
// Usage (from fxlyf-next-source):  node scripts/build-company-background.mjs   (~2-3 min, ~1.5 GB RAM; run alone)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

sharp.concurrency(2);
sharp.cache(false);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'design', 'fx-bg-company', 'company-source.png');
const outs = [path.join(root, 'public', 'fx-bg', 'company'), path.join(root, '..', 'hashgraphvc-local', 'fx-bg', 'company')];
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

// lit edges of the artwork (source px, measured; keep in step with EDGES in lib/fx-bg/company-canvas.ts):
// x1, y1, x2, y2, strength 0-1
export const EDGES = [
  [1516, 359, 1637.8, 34.5, 1],  // the bright diagonal at the top right (below the corner)
  [1636.6, 40.8, 1659.8, 2.9, 0.9], // ... and its short piece above the corner (a kink: two lines, not one)
  [1236.3, 250.6, 1631.8, 47.5, 0.75], // top edge of the emerald plane
  [835.2, 518.6, 1147.1, 655.7, 1],   // lower-left lit edge
  [1529.4, 481.2, 1668.5, 384.8, 0.9], // right edge
  [856.4, 404.4, 1136.5, 121.5, 0.45], // graphite fold
];

const meta = await sharp(src).metadata();
const W = meta.width, H = meta.height;
const MW = 7680, K = MW / W, MH = Math.round(H * K);
const srcRaw = await sharp(src).removeAlpha().raw().toBuffer();

// 1) Lanczos to 8K, sharpened at 8K scale
let up = await sharp(src).removeAlpha().resize(MW, MH, { kernel: 'lanczos3' })
  .sharpen({ sigma: 2.0, m1: 0.6, m2: 1.6, x1: 1.5, y2: 12, y3: 22 })
  .raw().toBuffer({ resolveWithObject: true });
log('upscaled', MW, MH);
let px = up.data;

// 2) stone grain on the graphite surfaces
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
};
// texture of the source (local contrast in 5x5), so grain goes where the artwork already has stone texture
const sl = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) sl[i] = 0.3 * srcRaw[i * 3] + 0.59 * srcRaw[i * 3 + 1] + 0.11 * srcRaw[i * 3 + 2];
const tex = new Float32Array(W * H);
for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
  let s = 0, s2 = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const v = sl[(y + dy) * W + x + dx]; s += v; s2 += v * v; }
  tex[y * W + x] = Math.sqrt(Math.max(0, s2 / 25 - (s / 25) ** 2));
}
for (let y = 0; y < MH; y++) {
  const sy = Math.min(H - 1, Math.floor(y / K));
  for (let x = 0; x < MW; x++) {
    const i = (y * MW + x) * 3;
    const l = 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2];
    if (l < 12) continue;
    const t = tex[sy * W + Math.min(W - 1, Math.floor(x / K))];
    const amp = Math.min(1, (l - 12) / 30) * Math.min(1, t / 3) * (l > 120 ? Math.max(0, 1 - (l - 120) / 60) : 1) * 5.5;
    if (amp < 0.3) continue;
    const n = 0.62 * vnoise(x / 1.6, y / 1.6) + 0.38 * vnoise(x / 3.4 + 91, y / 3.4 + 37) - 0.5;
    const d = n * 2 * amp;
    for (let c = 0; c < 3; c++) px[i + c] = Math.max(0, Math.min(255, Math.round(px[i + c] + d * (c === 1 ? 1 : 0.92))));
  }
}
log('grain');

// 3) crisp light cores on the lit edges, coloured from the source ridge
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${MW}" height="${MH}"><rect width="100%" height="100%" fill="#000"/>`;
for (const [x1, y1, x2, y2, s] of EDGES) {
  // ridge colour: brightest pixels along the line
  let r = 0, g = 0, b = 0, n = 0;
  for (let k = 0; k <= 200; k++) {
    const x = Math.round(x1 + ((x2 - x1) * k) / 200), y = Math.round(y1 + ((y2 - y1) * k) / 200);
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const i = (y * W + x) * 3; r += srcRaw[i]; g += srcRaw[i + 1]; b += srcRaw[i + 2]; n++;
  }
  const col = [r / n, g / n, b / n].map((v) => Math.round(Math.min(255, v * 0.9)));
  const P = (x, y) => `${((x + 0.5) * K).toFixed(1)},${((y + 0.5) * K).toFixed(1)}`;
  // fade the core in and out along the edge, like the artwork's light
  const id = `g${Math.round(x1)}`;
  svg += `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${(x1 + 0.5) * K}" y1="${(y1 + 0.5) * K}" x2="${(x2 + 0.5) * K}" y2="${(y2 + 0.5) * K}">` +
    `<stop offset="0" stop-color="rgb(${col})" stop-opacity="0"/><stop offset=".25" stop-color="rgb(${col})" stop-opacity="${(0.55 * s).toFixed(2)}"/>` +
    `<stop offset=".75" stop-color="rgb(${col})" stop-opacity="${(0.55 * s).toFixed(2)}"/><stop offset="1" stop-color="rgb(${col})" stop-opacity="0"/></linearGradient></defs>`;
  svg += `<line x1="${P(x1, y1).split(',')[0]}" y1="${P(x1, y1).split(',')[1]}" x2="${P(x2, y2).split(',')[0]}" y2="${P(x2, y2).split(',')[1]}" stroke="url(#${id})" stroke-width="${(1.1 * K / 4.6 * 2.2).toFixed(2)}" stroke-linecap="round"/>`;
}
svg += '</svg>';
const cores = await sharp(Buffer.from(svg), { limitInputPixels: false }).removeAlpha().png({ compressionLevel: 1 }).toBuffer();
const master = await sharp(px, { raw: { width: MW, height: MH, channels: 3 }, limitInputPixels: false })
  .composite([{ input: cores, blend: 'screen' }]).removeAlpha().raw().toBuffer();
log('edges');
up = null; px = null; // free ~200 MB before the encoders start
const M8 = () => sharp(master, { raw: { width: MW, height: MH, channels: 3 }, limitInputPixels: false });
{
  const back = await M8().resize(W, H, { kernel: 'lanczos3' }).raw().toBuffer();
  let se = 0; for (let i = 0; i < back.length; i++) { const d = back[i] - srcRaw[i]; se += d * d; }
  log('fidelity vs source at', W, 'wide: PSNR', (10 * Math.log10((255 * 255) / (se / back.length))).toFixed(1), 'dB');
}
if (process.env.PREVIEW) {
  const P = process.env.PREVIEW;
  await M8().extract({ left: Math.round(1440 * K), top: Math.round(20 * K), width: Math.round(220 * K), height: Math.round(140 * K) }).resize(1400).toFile(P + '/co-edge.png');
  await M8().extract({ left: Math.round(780 * K), top: Math.round(480 * K), width: Math.round(250 * K), height: Math.round(160 * K) }).resize(1400).toFile(P + '/co-stone.png');
  await sharp(src).extract({ left: 1440, top: 20, width: 220, height: 140 }).resize(1400, null, { kernel: 'lanczos3' }).toFile(P + '/co-edge-old.png');
  process.exit(0);
}

const files = [];
const put = (name, buf) => { for (const dir of outs) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), buf); } files.push(`${name} ${(buf.length / 1024).toFixed(0)} KB`); };
// the AV1 encoder needs a lot of memory at 8K: on failure (low memory on this PC) try again with less effort
const avif = async (img, q) => { try { return await img().avif({ quality: q, effort: 5, chromaSubsampling: '4:4:4' }).toBuffer(); } catch (e) { log('avif retry:', String(e.message).slice(0, 120)); global.gc?.(); return img().avif({ quality: q, effort: 3, chromaSubsampling: '4:4:4' }).toBuffer(); } };
const webp = (img, q) => img().webp({ quality: q, effort: 5, smartSubsample: true }).toBuffer();
for (const w of [7680, 3840, 1920]) { // largest first, while the most memory is free
  const h = Math.round((w * MH) / MW);
  const img = () => (w === MW ? M8() : M8().resize(w, h, { kernel: 'lanczos3' }));
  put(`company-bg-${w}.avif`, await avif(img, w === 7680 ? 60 : 64));
  put(`company-bg-${w}.webp`, await webp(img, w === 7680 ? 84 : 88));
  log('written', w);
}
// phones: right-hand slice (aspect .62, 2944 px tall: sharp on 3x phones); cover + object-position 100% shows only this
{
  const h = 2944, w = Math.round((h * MW) / MH), sw = Math.round(h * 0.62);
  put('company-bg-portrait.avif', await avif(() => M8().resize(w, h, { kernel: 'lanczos3' }).extract({ left: w - sw, top: 0, width: sw, height: h }), 60));
}
log('files:\n  ' + files.join('\n  '));
