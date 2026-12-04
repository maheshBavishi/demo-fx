// Renders the Contact page hero background from the owner's artwork (fxlyf-contact-background-8k.zip, 2026-11-24:
// graphite with a deep-blue glow at the top right and a jade glow at the bottom right; design/fx-bg-contact/). The zip's
// 7680x4320 PNG (contact-8k.png) is a Lanczos enlargement of the 1672x941 original (contact-source.png).
//
// 1) The backdrop, responsive: AVIF (10-bit: the encoder adds no banding of its own to the very dark, smooth
//    gradients) + WebP at 960 / 1672 / 2560 / 3344 / 5120 / 7680 px wide, from the 8K file. srcset/sizes pick by screen
//    size and density; only 8K-class screens load the 7680 file. The artwork is soft blur, so the files are small.
// 2) The two glows cut out as their own layers (colour + alpha), for the "living aurora" animation:
//      contact-blue.webp   the blue glow (blue above green), top right
//      contact-jade.webp   the jade/teal glow (green above blue), lower right
//    and contact-glow-mask.webp (both glows, alpha only) that masks the aurora curtains. The glows have no fine detail,
//    so these are made at half the original size (the browser's upscale of a blur stays a blur).
// 3) contact-grain.png: a small tile of fine neutral noise. Shown over the backdrop at low opacity, it breaks up the
//    steps (banding) that 8-bit dark gradients show on big, sharp screens.
// Outputs: public/fx-bg/contact/ and ../hashgraphvc-local/fx-bg/contact/. Animation: components/backgrounds/
// ContactHeroBackground.tsx + styles/fx-contact-hero.css (local: fx-bg/contact/contact-hero.css/.js).
// Usage (from fxlyf-next-source):  node scripts/build-contact-background.mjs   [--skip-bg: keep the backdrop files]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'design', 'fx-bg-contact');
const src8k = path.join(dir, 'contact-8k.png');
const src = path.join(dir, 'contact-source.png');
const W = 1672, H = 941;
const WIDTHS = [960, 1672, 2560, 3344, 5120, 7680];
const outs = [path.join(root, 'public', 'fx-bg', 'contact'), path.join(root, '..', 'hashgraphvc-local', 'fx-bg', 'contact')];
const files = {};
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- 1) backdrop ----------
if (!process.argv.includes('--skip-bg')) {
  const pic = (w) => sharp(src8k, { limitInputPixels: false }).removeAlpha()
    .resize({ width: w, height: Math.round(w * H / W), kernel: 'lanczos3', fit: 'fill' });
  // AVIF: 10-bit 4:4:4 where the encoder manages it; it fails on some sizes here (odd heights, and the largest sizes
  // when memory is short), then 8-bit 4:4:4, then a lighter 8-bit 4:2:0 (a soft blur looks the same with it)
  const avif = async (w) => {
    const tries = [{ quality: 70, effort: 4, bitdepth: 10, chromaSubsampling: '4:4:4' }, { quality: 70, effort: 4, chromaSubsampling: '4:4:4' }, { quality: 60, effort: 3, chromaSubsampling: '4:2:0' }, { quality: 52, effort: 0, chromaSubsampling: '4:2:0' }];
    for (const [k, o] of tries.entries()) {
      try { const b = await pic(w).avif(o).toBuffer(); if (k) console.log(`contact-bg-${w}.avif: fallback ${k}`); return b; } catch { /* next */ }
    }
    throw new Error('AVIF encoding failed for ' + w);
  };
  for (const w of WIDTHS) {
    files[`contact-bg-${w}.webp`] = await pic(w).webp({ quality: 90, effort: 6, smartSubsample: true }).toBuffer();
    // 10-bit where the encoder manages it (it can fail on the largest sizes for lack of memory): then 8-bit
    files[`contact-bg-${w}.avif`] = await avif(w);
  }
}

// ---------- 2) glow layers ----------
{
  const LW = Math.round(W / 2), LH = Math.round(H / 2);
  const { data: px } = await sharp(src).removeAlpha().resize({ width: LW, height: LH, kernel: 'lanczos3', fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  const blue = Buffer.alloc(LW * LH * 4), jade = Buffer.alloc(LW * LH * 4), mask = Buffer.alloc(LW * LH * 4);
  for (let i = 0; i < LW * LH; i++) {
    const r = px[i * 3], g = px[i * 3 + 1], b = px[i * 3 + 2];
    // how much of this pixel is the blue glow / the jade glow (the background graphite is about 10,10,14)
    const lum = Math.max(g, b) - 12;
    const ab = smooth(2, 70, b - g) * smooth(10, 90, lum);
    const aj = smooth(0, 45, g - b) * smooth(10, 80, lum);
    // a teal blend (both channels high, nearly equal) belongs half to each
    const teal = smooth(30, 90, Math.min(g, b)) * (1 - smooth(10, 40, Math.abs(g - b)));
    const A = Math.min(1, ab + teal * 0.5), J = Math.min(1, aj + teal * 0.5);
    // colours a little brighter than the artwork: the layer's job is to add light where the glow already is
    blue[i * 4] = Math.min(255, r * 1.1); blue[i * 4 + 1] = Math.min(255, g * 1.25 + 4); blue[i * 4 + 2] = Math.min(255, b * 1.35 + 8); blue[i * 4 + 3] = Math.round(255 * A);
    jade[i * 4] = Math.min(255, r * 1.1); jade[i * 4 + 1] = Math.min(255, g * 1.35 + 8); jade[i * 4 + 2] = Math.min(255, b * 1.25 + 4); jade[i * 4 + 3] = Math.round(255 * J);
    mask[i * 4] = mask[i * 4 + 1] = mask[i * 4 + 2] = 255; mask[i * 4 + 3] = Math.round(255 * Math.min(1, A + J));
  }
  const enc = (buf) => sharp(buf, { raw: { width: LW, height: LH, channels: 4 } }).blur(2).webp({ quality: 82, alphaQuality: 85, effort: 6 }).toBuffer();
  files['contact-blue.webp'] = await enc(blue);
  files['contact-jade.webp'] = await enc(jade);
  files['contact-glow-mask.webp'] = await enc(mask);
}

// ---------- 3) grain tile ----------
{
  const T = 192, buf = Buffer.alloc(T * T * 4);
  let seed = 20261126;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < T * T; i++) {
    const n = (rand() + rand()) / 2;                 // triangular: fewer extreme dots
    const v = n > 0.5 ? 255 : 0;                       // light or dark speck
    buf[i * 4] = buf[i * 4 + 1] = buf[i * 4 + 2] = v; buf[i * 4 + 3] = Math.round(Math.abs(n - 0.5) * 2 * 255);
  }
  files['contact-grain.png'] = await sharp(buf, { raw: { width: T, height: T, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
}

if (process.argv.includes('--skip-bg')) {
  for (const w of WIDTHS) for (const ext of ['webp', 'avif']) {
    const f = path.join(outs[0], `contact-bg-${w}.${ext}`);
    if (fs.existsSync(f)) { fs.mkdirSync(outs[1], { recursive: true }); fs.copyFileSync(f, path.join(outs[1], `contact-bg-${w}.${ext}`)); }
  }
}
for (const d of outs) {
  fs.mkdirSync(d, { recursive: true });
  for (const [name, buf] of Object.entries(files)) fs.writeFileSync(path.join(d, name), buf);
}
for (const [name, buf] of Object.entries(files)) console.log(name.padEnd(24), (buf.length / 1024).toFixed(0).padStart(6) + ' KB');
