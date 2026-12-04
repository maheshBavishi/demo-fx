// Footer background "same to same" as the owner's reference screenshot (2026-12-02): the reference (1643x957, design/
// fx-bg-footer/footer-reference.webp) has brighter, wider ribbons and stronger lime lines than the zip's hand-made SVG
// recreation. So the reference itself becomes the picture, with its baked-in footer TEXT removed:
//   bright pixels are labelled into connected shapes; shapes touching the picture edge (the ribbons and lime lines) or
//   very large ones are kept; every other shape (letters, logo, buttons, icons, dividers) is erased and filled from the
//   surrounding background (normalized blur), then a faint grain hides the patch.
// Sizes: 1643 (native), 3286 and 7680 wide (Lanczos upscale + light sharpen), AVIF + WebP, and the phone pieces.
// Usage (from fxlyf-next-source):  node scripts/build-footer-from-reference.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'design', 'fx-bg-footer', 'footer-reference.webp');
const out = path.join(root, '..', 'hashgraphvc-local', 'fx-bg', 'footer');
const dbg = process.argv[2];
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, N = W * H;
const lum = new Float32Array(N);
for (let i = 0; i < N; i++) { const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2]; lum[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b; }
// bright = clearly above the dark background (text is white/grey/lime on ~#070808)
const bright = new Uint8Array(N); for (let i = 0; i < N; i++) bright[i] = lum[i] > 17 ? 1 : 0;
// connected components (8-neighbour)
const lab = new Int32Array(N).fill(-1), keep = [];
const stack = new Int32Array(N);
let nc = 0;
for (let s = 0; s < N; s++) {
  if (!bright[s] || lab[s] >= 0) continue;
  let sp = 0, area = 0, edge = false, x0 = W, y0 = H, x1 = 0, y1 = 0; stack[sp++] = s; lab[s] = nc;
  while (sp) { const p = stack[--sp]; area++; const x = p % W, y = (p / W) | 0;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1) edge = true;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const q = ny * W + nx; if (bright[q] && lab[q] < 0) { lab[q] = nc; stack[sp++] = q; } } }
  keep[nc] = edge || area > 25000; nc++;
}
// the footer's centre is a smooth dark gradient: everything farther than 12 px from a kept shape (ribbons, lime lines)
// is rebuilt as that smooth background (blur of the clean background pixels only), feathered into the original
const keptM = new Uint8Array(N); for (let i = 0; i < N; i++) if (lab[i] >= 0 && keep[lab[i]]) keptM[i] = 1;
const textM = new Uint8Array(N); for (let i = 0; i < N; i++) if (lab[i] >= 0 && !keep[lab[i]]) textM[i] = 1;
// content that touches a ribbon through its glow (the logo, the two divider lines) is erased by box
const FORCE = [[116, 84, 226, 66], [124, 476, 1394, 18], [124, 834, 1394, 18]];
for (const [bx, by, bw, bh] of FORCE) for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) { const i = y * W + x;
  const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2]; if (g > r * 1.15 && g > b * 1.6 && g > 40) continue; // keep the ribbons' lime line
  textM[i] = 1; keptM[i] = 0; }
async function dilate(m, r) { // fast dilation via blur threshold
  const b = await sharp(Buffer.from(m.map((v) => v * 255)), { raw: { width: W, height: H, channels: 1 } }).blur(r / 2).extractChannel(0).raw().toBuffer();
  const o = new Uint8Array(N); for (let i = 0; i < N; i++) o[i] = b[i] > 6 ? 1 : 0; return o;
}
const nearKept = await dilate(keptM, 24), nearText = await dilate(textM, 26);
// soft weight: 1 = use smooth background (far from ribbons), 0 = keep original (on / near ribbons)
const farB = await sharp(Buffer.from(nearKept.map((v) => v ? 0 : 255)), { raw: { width: W, height: H, channels: 1 } }).blur(6).extractChannel(0).raw().toBuffer();
// smooth background field: median of the clean background pixels on a coarse grid, filled from neighbours where a cell
// is all text, then scaled up with a smooth (cubic) resize - no division by tiny weights, no holes or banding
const GX = 48, GY = 28, cw = W / GX, ch = H / GY, grid = new Float32Array(GX * GY * 3), have = new Uint8Array(GX * GY);
for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
  const vals = [[], [], []];
  for (let y = Math.floor(gy * ch); y < Math.floor((gy + 1) * ch); y++) for (let x = Math.floor(gx * cw); x < Math.floor((gx + 1) * cw); x++) {
    const i = y * W + x; if (nearText[i] || keptM[i] || nearKept[i]) continue; for (let c = 0; c < 3; c++) vals[c].push(data[i * 3 + c]); }
  if (vals[0].length > 20) { have[gy * GX + gx] = 1; for (let c = 0; c < 3; c++) { vals[c].sort((p, q) => p - q); grid[(gy * GX + gx) * 3 + c] = vals[c][vals[c].length >> 1]; } }
}
for (let pass = 0; pass < 60; pass++) { let any = false;
  for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) { const g = gy * GX + gx; if (have[g]) continue; let n = 0; const acc = [0, 0, 0];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = gx + dx, y = gy + dy; if (x < 0 || y < 0 || x >= GX || y >= GY) continue; const q = y * GX + x; if (have[q] === 1) { n++; for (let c = 0; c < 3; c++) acc[c] += grid[q * 3 + c]; } }
    if (n) { for (let c = 0; c < 3; c++) grid[g * 3 + c] = acc[c] / n; have[g] = 2; any = true; } }
  for (let g = 0; g < GX * GY; g++) if (have[g] === 2) have[g] = 1; if (!any) break; }
const gridBuf = Buffer.alloc(GX * GY * 3); for (let i = 0; i < gridBuf.length; i++) gridBuf[i] = Math.round(grid[i]);
const field = await sharp(gridBuf, { raw: { width: GX, height: GY, channels: 3 } }).resize({ width: W, height: H, kernel: 'cubic' }).blur(18).raw().toBuffer();
const blurA = field, blurW = Buffer.alloc(N, 255);
const outBuf = Buffer.from(data);
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const erase = new Uint8Array(N);
for (let i = 0; i < N; i++) {
  const f = farB[i] / 255; if (f <= 0.01 && !(textM[i])) continue;
  const w = Math.max(1, blurW[i]) / 255, n = (rnd() - 0.5) * 2.0, ff = textM[i] ? 1 : f;
  if (ff > 0.5) erase[i] = 1;
  for (let c = 0; c < 3; c++) { const bg = blurA[i * 3 + c] / w + n; outBuf[i * 3 + c] = Math.max(0, Math.min(255, Math.round(data[i * 3 + c] * (1 - ff) + bg * ff))); }
}
let removed = 0; for (let i = 0; i < N; i++) removed += erase[i];
console.log('components', nc, 'erased px', removed);
const clean = sharp(outBuf, { raw: { width: W, height: H, channels: 3 } });
const cleanPng = await clean.png().toBuffer();
fs.writeFileSync(path.join(root, 'design', 'fx-bg-footer', 'footer-reference-clean.png'), cleanPng);
if (dbg) { fs.writeFileSync(path.join(dbg, 'footer-clean.png'), cleanPng); }
// sizes (native + upscales). Smooth gradients upscale cleanly; a light sharpen keeps the brushed metal crisp.
fs.mkdirSync(out, { recursive: true });
for (const w of [1643, 3286, 7680]) {
  const h = Math.round(w * H / W);
  const img = () => sharp(cleanPng).resize({ width: w, height: h, kernel: 'lanczos3' }).sharpen(w > W ? { sigma: 0.6, m1: 0.4, m2: 1.2 } : undefined);
  await img().webp({ quality: 90, effort: 6, smartSubsample: true }).toFile(path.join(out, `footer-ref-${w}.webp`));
  await img().avif({ quality: 68, effort: 4, chromaSubsampling: '4:4:4' }).toFile(path.join(out, `footer-ref-${w}.avif`)).catch(() => img().avif({ quality: 60 }).toFile(path.join(out, `footer-ref-${w}.avif`)));
  console.log('wrote', w);
}
// phone pieces (top band y 0-560, bottom band y 600-957), 1440 wide
for (const [name, [y, ch]] of Object.entries({ top: [0, 560], bottom: [600, H - 600] })) {
  const p = () => sharp(cleanPng).extract({ left: 0, top: y, width: W, height: ch }).resize({ width: 1440, kernel: 'lanczos3' }).sharpen({ sigma: 0.5 });
  await p().webp({ quality: 88, effort: 6 }).toFile(path.join(out, `footer-ref-m-${name}.webp`));
  await p().avif({ quality: 64, effort: 4 }).toFile(path.join(out, `footer-ref-m-${name}.avif`)).catch(() => {});
}
console.log('pieces done');
