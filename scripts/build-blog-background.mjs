// Blog hero background + emblem cut-out (2026-11-27). Run from fxlyf-next-source:  node scripts/build-blog-background.mjs
// 1) Background: the owner's emerald page-fold artwork (fxlyf-blog-background-8k.zip -> design/fx-bg-blog/background/
//    fxlyf-blog-8k.png, 7680x4320; per its README a Lanczos upscale of the 1672x941 source.png). Written to
//    hashgraphvc-local/fx-bg/blog/ as blog-bg-1920 / -3840 / -7680 (.avif + .webp), all scaled from the 8K master.
//    blog-hero.css picks one per screen (image-set 1x/2x per width tier): only very large / high-DPI screens load 8K.
// 2) Emblem: the owner's F emblem (assets/images/blog-f-emblem.png, opaque, pure-black surround with its glow painted in)
//    as a cut-out with transparency, so it sits on the green artwork without a black square: black -> transparent,
//    "colour to alpha" against black (a = max(r,g,b)^0.6, colour un-premultiplied), so composited on pure black it gives
//    back the original picture and on the green the glass lets the background through like real glass.
// v2 (2026-11-27, review against the owner's mockup): (a) the supplied artwork is ~15-30 % lighter in the greens than the
//    owner's mockup; a tone curve out = 255 * (in / 255)^1.15 (fitted on 6 matched regions: fold face, right edge, shadow
//    under the fold, stats row, top-right highlight) brings it to the mockup. Files renamed blog-bg2-* (images are cached
//    a day). (b) the emblem: only the black SURROUND becomes transparent (flood fill from the picture's border through
//    pixels darker than 40/255), the F's own dark glass faces stay solid as in the mockup; the soft outer glow keeps the
//    colour-to-alpha fade. File blog-f-emblem-cut2. SKIP_BG=1 rebuilds only the emblem.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const LOCAL = path.resolve('../hashgraphvc-local');
const MASTER = 'design/fx-bg-blog/background/fxlyf-blog-8k.png';
const OUT = path.join(LOCAL, 'fx-bg/blog');
const log = (...a) => console.log(...a);

const GAMMA = 1.15;
if (!process.env.SKIP_BG) {
const meta = await sharp(MASTER, { limitInputPixels: false }).metadata();
if (meta.width !== 7680 || meta.height !== 4320) throw new Error('unexpected master size ' + meta.width + 'x' + meta.height);
const toned = await sharp(MASTER, { limitInputPixels: false }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
{ const lut = new Uint8Array(256); for (let v = 0; v < 256; v++) lut[v] = Math.round(255 * Math.pow(v / 255, GAMMA));
  for (let i = 0; i < toned.data.length; i++) toned.data[i] = lut[toned.data[i]]; }
const files = [];
for (const w of [1920, 3840, 7680]) {
  const h = Math.round(w * 9 / 16);
  const img = () => sharp(toned.data, { raw: toned.info, limitInputPixels: false }).resize(w, h, { kernel: 'lanczos3' });
  // dark, smooth gradients: AVIF 4:4:4 at a high-ish quality (no banding), WebP fallback near-lossless-looking
  const avif = await img().avif({ quality: w === 7680 ? 72 : 80, effort: 6, chromaSubsampling: '4:4:4' }).toBuffer();
  const webp = await img().webp({ quality: w === 7680 ? 84 : 90, effort: 6, smartSubsample: true }).toBuffer();
  fs.writeFileSync(path.join(OUT, `blog-bg2-${w}.avif`), avif); fs.writeFileSync(path.join(OUT, `blog-bg2-${w}.webp`), webp);
  files.push(`blog-bg2-${w}.avif ${(avif.length / 1024).toFixed(0)} KB`, `blog-bg2-${w}.webp ${(webp.length / 1024).toFixed(0)} KB`);
}
log('background:', files.join(', '));
}

// ---- emblem cut-out
const SRC = path.join(LOCAL, '_optimized/assets/images/blog-f-emblem.png.webp');   // the owner's file, byte copy
const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, N = W * H, T = 40;
// the surround: everything darker than T reachable from the border (4-neighbour flood fill)
const bg = new Uint8Array(N), q = new Int32Array(N); let qh = 0, qt = 0;
const dark = (k) => Math.max(data[k * 3], data[k * 3 + 1], data[k * 3 + 2]) <= T;
for (let x = 0; x < W; x++) for (const y of [0, H - 1]) { const k = y * W + x; if (!bg[k] && dark(k)) { bg[k] = 1; q[qt++] = k; } }
for (let y = 0; y < H; y++) for (const x of [0, W - 1]) { const k = y * W + x; if (!bg[k] && dark(k)) { bg[k] = 1; q[qt++] = k; } }
while (qh < qt) { const k = q[qh++], x = k % W, y = (k / W) | 0;
  for (const n of [x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1, y > 0 ? k - W : -1, y < H - 1 ? k + W : -1]) if (n >= 0 && !bg[n] && dark(n)) { bg[n] = 1; q[qt++] = n; } }
const inside = Buffer.alloc(N); for (let k = 0; k < N; k++) inside[k] = bg[k] ? 0 : 255;
const soft = await sharp(inside, { raw: { width: W, height: H, channels: 1 } }).blur(2.5).extractChannel(0).raw().toBuffer();   // (blur returns 3 channels otherwise)
let solid = 0; for (let k = 0; k < N; k++) if (!bg[k]) solid++;
log('emblem: solid (not surround)', (100 * solid / N).toFixed(1) + ' % of the picture');
// solidness: everything inside the emblem's outline is solid (its dark glass faces, as in the mockup), fading out over a
// wide soft band (~25 px of the 1600 px picture) towards the surround, so the outer green glow melts into the background
// instead of ending in an edge
const wide = await sharp(inside, { raw: { width: W, height: H, channels: 1 } }).blur(10).extractChannel(0).raw().toBuffer();
const solidB = Buffer.alloc(N);
for (let k = 0; k < N; k++) { const s0 = wide[k] / 255; solidB[k] = bg[k] ? 0 : Math.round(255 * (s0 <= 0.5 ? 0 : s0 >= 0.95 ? 1 : ((t) => t * t * (3 - 2 * t))((s0 - 0.5) / 0.45))); }
const out = Buffer.alloc(N * 4);
for (let i = 0, j = 0, k = 0; i < data.length; i += 3, j += 4, k++) {
  const r = data[i], g = data[i + 1], b = data[i + 2], m = Math.max(r, g, b) / 255;
  const a = Math.max(m <= 0.004 ? 0 : Math.pow(m, 0.6), bg[k] ? 0 : solidB[k] / 255);
  out[j] = a ? Math.min(255, Math.round(r / a)) : 0; out[j + 1] = a ? Math.min(255, Math.round(g / a)) : 0; out[j + 2] = a ? Math.min(255, Math.round(b / a)) : 0;
  out[j + 3] = Math.round(a * 255);
}
const cut = () => sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } });
const NAME = 'blog-f-emblem-cut2';
await cut().png({ compressionLevel: 9 }).toFile(path.join(LOCAL, 'assets/images', NAME + '.png'));
await cut().webp({ quality: 75, alphaQuality: 70, effort: 6 }).toFile(path.join(LOCAL, '_optimized/assets/images', NAME + '.png.webp'));
// check: the cut-out over pure black must give back the original picture
{
  const back = await cut().flatten({ background: '#000000' }).raw().toBuffer();
  let se = 0; for (let i = 0; i < back.length; i++) { const d = back[i] - data[i]; se += d * d; }
  log('emblem cut-out over black vs original: PSNR', (10 * Math.log10((255 * 255) / (se / back.length))).toFixed(1), 'dB');
}
log('emblem:', NAME + '.png', (fs.statSync(path.join(LOCAL, 'assets/images', NAME + '.png')).size / 1024).toFixed(0) + ' KB,',
  NAME + '.png.webp', (fs.statSync(path.join(LOCAL, '_optimized/assets/images', NAME + '.png.webp')).size / 1024).toFixed(0) + ' KB');
