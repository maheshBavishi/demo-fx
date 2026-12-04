// Renders the Forex page hero background from the owner's artwork (design/fx-bg-forex/forex-source.png, 1654x951,
// sent 2026-11-24 as fxlyf-forex-background.zip: dotted world map, trade-route arcs, candle chart along the bottom)
// as a real 8K master (7680x4416) and the responsive files cut from it, into
//   public/fx-bg/forex/  and  ../hashgraphvc-local/fx-bg/forex/
// and writes the artwork's measured features to lib/fx-bg/forex-art-data.ts (used by the animation layer).
//
// Why not just upscale (2026-11-25, owner: "the background must come in 8K"): the source is 1654 px wide. A plain
// 2x Lanczos upscale (the earlier forex-bg.webp, 3308x1902) is soft on 4K / high-DPI screens and anything larger
// is blur. The artwork's fine detail is made of two things that can be redrawn exactly at any size:
//   - ~10 000 map dots: each one is found (local maximum of the detail layer, isolated from lines), measured
//     (sub-pixel centre from its 3x3 light, colour and total light per channel) and redrawn as a round, crisp dot
//     with the same light (energy-preserving: sum of the redrawn dot = sum of the original);
//   - the candle chart: each candle (body + wick) is found as a connected shape and redrawn with hard edges
//     (pixel-exact geometry, nearest-neighbour), so bodies and 1 px wicks stay sharp rectangles;
// everything else (the smooth glow, haze, grid, arcs and city flares) is soft by nature and is upscaled with
// Lanczos from the source with those features taken out ("base"). Check: the 8K master scaled back to 1654 wide
// matches the source (PSNR printed below).
//
// Files (responsive; ForexHeroBackground.tsx <picture> and the local fx-bg/forex/forex-hero.css + .js pick the same
// one with the same media queries, see FOREX_TIERS in lib/fx-bg/forex-canvas.ts):
//   forex-bg-1920.avif/.webp   1920x1104  screens up to ~2000 device px wide (1x laptops / desktops)
//   forex-bg-3840.avif/.webp   3840x2208  high-DPI laptops, 2K-4K device px
//   forex-bg-7680.avif/.webp   7680x4416  only when the screen is wider than ~4000 device px (5K/6K/8K, 4K at 2x)
//   forex-bg-portrait.avif     right-hand slice (aspect .62) for phones / small tablets <= 540 px
//   forex-bg-portrait-narrow.avif  right-hand slice (aspect .50) for phones <= 430 px, 2944 px tall (3x phones)
//   forex-bg.webp              = the 3840 WebP (old name, kept for anything that still links it)
// Usage (from fxlyf-next-source):  node scripts/build-forex-background.mjs      (~2-4 min, ~1.5 GB RAM)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

sharp.concurrency(2);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'design', 'fx-bg-forex', 'forex-source.png');
const outs = [path.join(root, 'public', 'fx-bg', 'forex'), path.join(root, '..', 'hashgraphvc-local', 'fx-bg', 'forex')];
const dataFile = path.join(root, 'lib', 'fx-bg', 'forex-art-data.ts');
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, N = W * H;
const MW = 7680, K = MW / W, MH = Math.round(H * K); // 7680 x 4416
const S = [0, 1, 2].map((c) => { const a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = data[i * 3 + c]; return a; });
const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;

// ---- background estimate: horizontal opening (removes anything narrower than 13 px: dots, candles, wicks), then a
// small vertical opening and a light blur. Only used under the features that get redrawn.
function open1d(a, r, horizontal) {
  const t = new Float32Array(N), o = new Float32Array(N);
  const at = (x, y) => (horizontal ? y * W + Math.min(W - 1, Math.max(0, x)) : Math.min(H - 1, Math.max(0, y)) * W + x);
  for (const [src2, dst, fn] of [[a, t, Math.min], [t, o, Math.max]]) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let v = src2[y * W + x];
      for (let k = -r; k <= r; k++) v = fn(v, src2[horizontal ? at(x + k, y) : at(x, y + k)]);
      dst[y * W + x] = v;
    }
  }
  return o;
}
function blur3(a) {
  const o = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H) { v += a[yy * W + xx]; n++; } }
    o[y * W + x] = v / n;
  }
  return o;
}
const B = S.map((a) => blur3(open1d(open1d(a, 6, true), 1, false)));
const D = S.map((a, c) => { const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = a[i] - B[c][i]; return o; });
const L = new Float32Array(N); for (let i = 0; i < N; i++) L[i] = lum(D[0][i], D[1][i], D[2][i]);
log('background estimated');

// ---- candles: connected bright shapes in the chart band, narrow and upright
const CHART = { x0: 560, x1: W, y0: 600, y1: 905 };
const M = new Uint8Array(N);
for (let y = CHART.y0; y < CHART.y1; y++) for (let x = CHART.x0; x < CHART.x1; x++) { const i = y * W + x; if (L[i] > 7) M[i] = 1; }
const lab = new Int32Array(N); const comps = [];
for (let y = CHART.y0; y < CHART.y1; y++) for (let x = CHART.x0; x < CHART.x1; x++) {
  const i0 = y * W + x; if (!M[i0] || lab[i0]) continue;
  const st = [i0], px = []; lab[i0] = comps.length + 1;
  while (st.length) {
    const i = st.pop(); px.push(i); const cx = i % W, cy = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = cx + dx, yy = cy + dy; if (xx < CHART.x0 || xx >= CHART.x1 || yy < CHART.y0 || yy >= CHART.y1) continue;
      const j = yy * W + xx; if (M[j] && !lab[j]) { lab[j] = comps.length + 1; st.push(j); }
    }
  }
  comps.push(px);
}
const candles = [];
const candleMask = new Uint8Array(N);
for (const px of comps) {
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
  for (const i of px) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  if (h < 4 || w > 9 || w < 2 || px.length < 8) continue;
  // body = rows at least 3 px wide; wick = the brightest column
  const rows = new Map(); const cols = new Map(); let r = 0, g = 0, b = 0, n = 0;
  for (const i of px) { const x = i % W, y = (i / W) | 0; rows.set(y, (rows.get(y) || 0) + 1); cols.set(x, (cols.get(x) || 0) + L[i]); }
  const bodyRows = [...rows].filter(([, c]) => c >= 3).map(([y]) => y);
  if (bodyRows.length < 2) continue;
  const by0 = Math.min(...bodyRows), by1 = Math.max(...bodyRows);
  let bx0 = 1e9, bx1 = -1;
  for (const i of px) { const x = i % W, y = (i / W) | 0; if (y >= by0 && y <= by1) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; r += S[0][i]; g += S[1][i]; b += S[2][i]; n++; } }
  const wickX = [...cols].sort((a2, b2) => b2[1] - a2[1])[0][0];
  const warm = r / n > (g / n) * 0.78; // orange / gold candles = falling
  candles.push({ x: bx0, y: by0, w: bx1 - bx0 + 1, h: by1 - by0 + 1, wx: wickX, wt: y0, wb: y1 + 1, warm: warm ? 1 : 0, lum: lum(r / n, g / n, b / n) });
  // mask: the shape, grown by one pixel (its soft edge)
  for (const i of px) { const x = i % W, y = (i / W) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) candleMask[(y + dy) * W + x + dx] = 1; }
}
candles.sort((a, b) => a.x - b.x);
log('candles', candles.length);

// ---- dots: local maxima of the detail light that are neither part of a line (arcs, grid: two opposite neighbours
// almost as bright) nor of a broad glow (city flares: bright ring two pixels out). Every nearby pixel of positive
// detail light (within 1.6 px) is given to its nearest dot, so the whole dot - core and soft edge - is redrawn.
// the artwork's trade-route arcs (same paths as the animation layer): no dots are made within 5 px of them, so the
// thin arcs stay continuous lines (anti-aliased diagonal lines otherwise read as rows of dots)
const ARCS = [
  [[600, 374], [630, 316], [711, 280]], [[711, 280], [857, 209], [1016, 282]],
  [[824, 407], [854, 337], [925, 290], [1016, 282]], [[1016, 282], [1059, 197], [1166, 180]],
  [[1343, 235], [1392, 194], [1475, 204], [1530, 260]], [[1518, 318], [1585, 355], [1618, 406], [1572, 483]],
];
const arcMask = new Uint8Array(N);
for (const p of ARCS) for (let s = 0; s <= 400; s++) {
  const t = s / 400, u = 1 - t;
  const [x, y] = p.length === 3
    ? [0, 1].map((k) => u * u * p[0][k] + 2 * u * t * p[1][k] + t * t * p[2][k])
    : [0, 1].map((k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]);
  for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) if (dx * dx + dy * dy <= 25) {
    const xx = Math.round(x) + dx, yy = Math.round(y) + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H) arcMask[yy * W + xx] = 1;
  }
}
const dots = [];
const dotMask = new Uint8Array(N);
const owner = new Int32Array(N).fill(-1);
const OPP = [[1, 0], [0, 1], [1, 1], [1, -1]];
for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
  const i = y * W + x, v = L[i];
  if (v < 4 || candleMask[i] || arcMask[i]) continue;
  let ok = true;
  for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue;
    const u = L[i + dy * W + dx];
    if (u > v || (u === v && (dy < 0 || (dy === 0 && dx < 0)))) { ok = false; break; }
  }
  if (!ok) continue;
  if (OPP.some(([dx, dy]) => L[i + dy * W + dx] > 0.8 * v && L[i - dy * W - dx] > 0.8 * v)) continue;
  let ring = 0; for (let k = -2; k <= 2; k++) ring += L[i - 2 * W + k] + L[i + 2 * W + k] + (k > -2 && k < 2 ? L[i + k * W - 2] + L[i + k * W + 2] : 0);
  if (ring / 16 > 0.45 * v) continue;
  owner[i] = dots.length;
  dots.push({ x, y, e: [0, 0, 0], sx: 0, sy: 0, sw: 0, v });
}
for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
  const i = y * W + x; if (L[i] <= 1 || candleMask[i]) continue;
  let best = -1, bd = 2.6; // squared distance limit (1.6 px)
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const o = owner[i + dy * W + dx]; if (o < 0) continue;
    const d2 = dx * dx + dy * dy; if (d2 < bd || (d2 === bd && best < 0)) { bd = d2; best = o; }
  }
  if (best < 0) continue;
  const d = dots[best], wgt = Math.max(0, L[i]);
  for (let c = 0; c < 3; c++) d.e[c] += Math.max(0, D[c][i]);
  d.sx += (x + 0.5) * wgt; d.sy += (y + 0.5) * wgt; d.sw += wgt;
  dotMask[i] = 1;
}
for (const d of dots) { d.x = d.sx / d.sw; d.y = d.sy / d.sw; }
log('dots', dots.length);

// ---- base: the source with the redrawn features replaced by the background under them
const base = Buffer.alloc(N * 3);
for (let i = 0; i < N; i++) {
  const take = candleMask[i] || dotMask[i];
  for (let c = 0; c < 3; c++) base[i * 3 + c] = Math.max(0, Math.min(255, Math.round(take ? Math.min(S[c][i], B[c][i]) : S[c][i])));
}
// candle layer at 1x: the shapes' own light above the background, drawn later with hard edges
const candleLayer = Buffer.alloc(N * 3);
for (let i = 0; i < N; i++) if (candleMask[i]) for (let c = 0; c < 3; c++) candleLayer[i * 3 + c] = Math.max(0, Math.min(255, Math.round(S[c][i] - base[i * 3 + c])));

// dots as SVG circles at 8K, same light as the original (energy-preserving), round and crisp
const R0 = 0.72; // source px (the artwork's dots are about 1.3-1.5 px across)
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${MW}" height="${MH}" viewBox="0 0 ${MW} ${MH}"><rect width="100%" height="100%" fill="#000"/>`;
for (const d of dots) {
  const peak = Math.max(...d.e);
  let r = R0; let area = Math.PI * r * r;
  if (peak / area > 255) { area = peak / 255; r = Math.sqrt(area / Math.PI); }
  const col = d.e.map((v) => Math.min(255, Math.round(v / area)));
  svg += `<circle cx="${(d.x * K).toFixed(1)}" cy="${(d.y * K).toFixed(1)}" r="${(r * K).toFixed(2)}" fill="rgb(${col.join(',')})"/>`;
}
svg += '</svg>';
log('svg', (svg.length / 1e6).toFixed(1), 'MB');

// ---- 8K master = Lanczos(base) + hard-edged candles + crisp dots (additive)
const raw = (buf) => sharp(buf, { raw: { width: W, height: H, channels: 3 } });
const baseUp = await raw(base).resize(MW, MH, { kernel: 'lanczos3' }).sharpen({ sigma: 2.2, m1: 0.5, m2: 1.2 }).png({ compressionLevel: 1 }).toBuffer();
const candleUp = await raw(candleLayer).resize(MW, MH, { kernel: 'nearest' }).png({ compressionLevel: 1 }).toBuffer();
const dotsUp = await sharp(Buffer.from(svg), { limitInputPixels: false, density: 72 }).removeAlpha().png({ compressionLevel: 1 }).toBuffer();
log('layers rendered');
const master = await sharp(baseUp, { limitInputPixels: false })
  .composite([{ input: candleUp, blend: 'add' }, { input: dotsUp, blend: 'add' }])
  .removeAlpha().raw().toBuffer({ resolveWithObject: true });
log('master composed', master.info.width, master.info.height);
const M8 = () => sharp(master.data, { raw: { width: MW, height: MH, channels: 3 }, limitInputPixels: false });

// fidelity: the master scaled back to the source size vs the source
{
  const back = await M8().resize(W, H, { kernel: 'lanczos3' }).raw().toBuffer();
  let se = 0; for (let i = 0; i < back.length; i++) { const d2 = back[i] - data[i]; se += d2 * d2; }
  log('fidelity vs source at 1654 wide: PSNR', (10 * Math.log10((255 * 255) / (se / back.length))).toFixed(1), 'dB');
}

// ---- files
if (process.env.PREVIEW) { // quick look: crops of the master, nothing written to the sites
  const k = K, P = process.env.PREVIEW;
  await M8().extract({ left: Math.round(1150 * k), top: Math.round(150 * k), width: Math.round(150 * k), height: Math.round(100 * k) }).toFile(P + '/pv-dots.png');
  await M8().extract({ left: Math.round(1450 * k), top: Math.round(640 * k), width: Math.round(200 * k), height: Math.round(130 * k) }).resize(900).toFile(P + '/pv-candles.png');
  await M8().extract({ left: Math.round(560 * k), top: Math.round(150 * k), width: Math.round(400 * k), height: Math.round(300 * k) }).resize(1400).toFile(P + '/pv-america.png');
  process.exit(0);
}
const files = [];
const put = (name, buf, both = true) => {
  for (const dir of both ? outs : outs.slice(0, 1)) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), buf); }
  files.push(`${name} ${(buf.length / 1024).toFixed(0)} KB`);
};
const avif = (img, q = 60) => img.avif({ quality: q, effort: 5, chromaSubsampling: '4:4:4' }).toBuffer();
const webp = (img, q = 88) => img.webp({ quality: q, effort: 5, smartSubsample: true }).toBuffer();
for (const w of [1920, 3840, 7680]) {
  const h = Math.round(w * MH / MW);
  const img = () => (w === MW ? M8() : M8().resize(w, h, { kernel: 'lanczos3' }));
  put(`forex-bg-${w}.avif`, await avif(img(), w === 7680 ? 52 : 60));
  const wp = await webp(img(), w === 7680 ? 82 : 88);
  put(`forex-bg-${w}.webp`, wp);
  if (w === 3840) put('forex-bg.webp', wp);
  log('written', w);
}
// phones: right-hand slices (cover + object-position 100% shows only that part there), tall enough for 3x phones
for (const [name, aspect, h] of [['forex-bg-portrait.avif', 0.62, 2944], ['forex-bg-portrait-narrow.avif', 0.5, 2944]]) {
  const w = Math.round(h * MW / MH), sw = Math.round(h * aspect);
  put(name, await avif(M8().resize(w, h, { kernel: 'lanczos3' }).extract({ left: w - sw, top: 0, width: sw, height: h }), 56));
}
for (const old of ['forex-bg-portrait.webp']) for (const dir of outs) { const f = path.join(dir, old); if (fs.existsSync(f)) fs.renameSync(f, f + '.bak-before-forex-8k'); }

// ---- features for the animation layer (artwork coordinates, 1654x951)
const r1 = (v) => Math.round(v * 10) / 10;
const brightest = [...dots].sort((a, b) => b.v - a.v);
const spark = [];
for (const d of brightest) { if (spark.length >= 90) break; if (d.y > 600) continue; if (spark.every((s) => Math.hypot(s[0] - d.x, s[1] - d.y) > 22)) spark.push([r1(d.x), r1(d.y)]); }
const ts = `// GENERATED by scripts/build-forex-background.mjs from design/fx-bg-forex/forex-source.png. Do not edit.
// Features measured on the Forex artwork (coordinates of the 1654x951 source; the picture is drawn right-anchored cover).

/** Candles: body x, y, w, h; wick x, top, bottom; 1 = orange (falling); body brightness (0-255). Sorted left to right. */
export const FOREX_CANDLES: ReadonlyArray<readonly [number, number, number, number, number, number, number, number, number]> = [
${candles.map((c) => `  [${c.x}, ${c.y}, ${c.w}, ${c.h}, ${c.wx}, ${c.wt}, ${c.wb}, ${c.warm}, ${Math.round(c.lum)}],`).join('\n')}
];
/** The brightest map dots, at least 22 px apart (twinkles). */
export const FOREX_SPARKS: ReadonlyArray<readonly [number, number]> = [
${spark.map((s) => `[${s[0]}, ${s[1]}]`).join(', ')},
];
`;
fs.writeFileSync(dataFile, ts);
log('files:\n  ' + files.join('\n  '));
log('data:', path.relative(root, dataFile), candles.length, 'candles,', spark.length, 'sparks');
