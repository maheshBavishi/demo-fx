// Renders the Crypto page hero background from the owner's artwork (design/fx-bg-crypto/crypto-source.png, 1671x941,
// sent 2026-11-30 as fxlyf-crypto-background-8k.zip: a silver-and-mint particle stream over dark graphite, a mint haze
// at the top right) as a real 8K master (7680x4325) and the responsive files cut from it, into
//   ../hashgraphvc-local/fx-bg/crypto/
//
// The zip's own "8K" PNG is a plain 4.6x Lanczos upscale (every particle becomes a 5-9 px blur). Here:
//   - Lanczos to 8K, then sharpened at 8K scale;
//   - every particle of the stream (local brightness peaks of the source's detail map) is drawn again at 8K as a crisp
//     light point with its own colour and strength (soft halo + hard core), so a 1:1 crop of the 8K file shows sharp
//     particles instead of blur; scaled back to the source size it still matches the source (PSNR printed);
// Files (picked per screen by the media queries in fx-bg/crypto/crypto-hero.css and crypto-hero.js):
//   crypto-bg-1920 / -3840 / -7680 .avif + .webp, crypto-bg-portrait .avif + .webp (right-hand slice for phones).
// Usage (from fxlyf-next-source):  node scripts/build-crypto-background.mjs   (~1-2 min, ~1.5 GB RAM; run alone)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

sharp.concurrency(2);
sharp.cache(false);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'design', 'fx-bg-crypto', 'crypto-source.png');
const out = path.join(root, '..', 'hashgraphvc-local', 'fx-bg', 'crypto');
fs.mkdirSync(out, { recursive: true });
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

const meta = await sharp(src).metadata();
const W = meta.width, H = meta.height;
const MW = 7680, K = MW / W, MH = Math.round(H * K);
const srcRaw = await sharp(src).removeAlpha().raw().toBuffer();

// 1) particles of the stream on the source: local maxima of (image - blur) above a threshold
const grey = await sharp(src).removeAlpha().greyscale().raw().toBuffer();
const soft = await sharp(grey, { raw: { width: W, height: H, channels: 1 } }).blur(3).raw().toBuffer();
const parts = [];
for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
  const i = y * W + x, d = grey[i] - soft[i];
  if (d < 26 || grey[i] < 48) continue;   // real stream particles only (not the haze grain)
  let peak = true;
  for (let yy = -1; yy <= 1 && peak; yy++) for (let xx = -1; xx <= 1; xx++) if ((xx || yy) && grey[i + yy * W + xx] > grey[i]) { peak = false; break; }
  if (!peak) continue;
  // sub-pixel centre (brightness-weighted 3x3) and colour of the peak
  let sx = 0, sy = 0, sw = 0;
  for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) { const w = Math.max(0, grey[i + yy * W + xx] - soft[i]); sx += (x + xx) * w; sy += (y + yy) * w; sw += w; }
  const c = i * 3;
  parts.push({ x: sx / sw + 0.5, y: sy / sw + 0.5, d, r: srcRaw[c], g: srcRaw[c + 1], b: srcRaw[c + 2] });
}
log('particles found', parts.length);

// 2) Lanczos to 8K, sharpened at 8K scale
const up = await sharp(src).removeAlpha().resize(MW, MH, { kernel: 'lanczos3' })
  .sharpen({ sigma: 1.8, m1: 0.5, m2: 1.4, x1: 1.5, y2: 10, y3: 20 })
  .raw().toBuffer();
log('upscaled', MW, MH);

// 3) crisp particle points drawn into the 8K pixels (screen blend: never darker, never clipping colour)
const px = up;
for (const p of parts) {
  const cx = p.x * K, cy = p.y * K;
  const s = Math.min(1, (p.d - 22) / 60);              // strength from the particle's contrast in the source
  const core = 1.1 + 1.6 * s, halo = core * 2.6;        // 8K px
  // brighter, slightly whitened version of the particle's own colour
  const cr = Math.min(255, p.r * 0.8 + 70 * s + 20), cg = Math.min(255, p.g * 0.8 + 80 * s + 30), cb = Math.min(255, p.b * 0.8 + 70 * s + 25);
  const R = Math.ceil(halo + 1);
  for (let yy = Math.floor(cy - R); yy <= Math.ceil(cy + R); yy++) {
    if (yy < 0 || yy >= MH) continue;
    for (let xx = Math.floor(cx - R); xx <= Math.ceil(cx + R); xx++) {
      if (xx < 0 || xx >= MW) continue;
      const dd = Math.hypot(xx + 0.5 - cx, yy + 0.5 - cy);
      let a = dd < core ? 1 : Math.exp(-((dd - core) ** 2) / (2 * (halo * 0.38) ** 2)) * 0.55;
      a *= 0.22 + 0.4 * s;
      if (a < 0.01) continue;
      const o = (yy * MW + xx) * 3;
      px[o] = 255 - (255 - px[o]) * (1 - a * cr / 255);
      px[o + 1] = 255 - (255 - px[o + 1]) * (1 - a * cg / 255);
      px[o + 2] = 255 - (255 - px[o + 2]) * (1 - a * cb / 255);
    }
  }
}
log('particles drawn');

// 4) check: scaled back to the source size, how close is it to the source?
const back = await sharp(px, { raw: { width: MW, height: MH, channels: 3 } }).resize(W, H, { kernel: 'lanczos3' }).raw().toBuffer();
let se = 0; for (let i = 0; i < back.length; i++) se += (back[i] - srcRaw[i]) ** 2;
log('PSNR vs source at source size', (10 * Math.log10(255 * 255 / (se / back.length))).toFixed(1), 'dB');

// 5) files
const master = sharp(px, { raw: { width: MW, height: MH, channels: 3 } });
const masterPng = await master.png({ compressionLevel: 6 }).toBuffer();
const save = async (img, name) => {
  await img.clone().avif({ quality: 58, effort: 5, chromaSubsampling: '4:4:4' }).toFile(path.join(out, name + '.avif'));
  await img.clone().webp({ quality: 84, effort: 5, smartSubsample: true }).toFile(path.join(out, name + '.webp'));
  log('wrote', name, fs.statSync(path.join(out, name + '.avif')).size, fs.statSync(path.join(out, name + '.webp')).size);
};
for (const w of [7680, 3840, 1920]) await save(sharp(masterPng).resize(w, Math.round(MH * w / MW), { kernel: 'lanczos3' }), `crypto-bg-${w}`);
// phones: the right-hand part of the artwork (the rising stream and the upper light node), portrait .62
const sliceW = Math.round(MH * 0.62);
await save(sharp(masterPng).extract({ left: MW - sliceW, top: 0, width: sliceW, height: MH }).resize(1080, Math.round(MH * 1080 / sliceW), { kernel: 'lanczos3' }), 'crypto-bg-portrait');
log('done ->', out);
