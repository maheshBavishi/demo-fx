// Renders the Stock page hero from the owner's artwork (fxlyf-stock-background-8k.zip, sent 2026-11-24: a dark trading
// floor with glass panels, blue candlesticks on the walls and a reflective floor; design/fx-bg-stock/). The zip's
// 7680x4320 PNG (stock-8k.png) is a Lanczos enlargement of the 1672x941 original (stock-source.png).
//
// 1) The backdrop picture, responsive: AVIF + WebP at 960 / 1672 / 2560 / 3344 / 5120 / 7680 px wide, made from the
//    8K file. Browsers pick by screen size and density (srcset), so a phone gets ~60 KB and only an 8K-class screen
//    ever loads the 7680 file.
// 2) Light masks for the animation (alpha = where light may show), in artwork coordinates:
//      stock-candles.webp  the blue candlesticks + light dashes on the panels (2x: candles are thin)
//      stock-panels.webp   bright detail on the glass panels (edges, ceiling light strips)
//      stock-floor.webp    the blue reflections on the floor
// 3) The page's own emblem picture (stock_3d_transparent.png: chart card + Apple, NVIDIA, Microsoft, Amazon, Tesla)
//    split into a base layer (card + currency symbols) and one cut-out per emblem, so each emblem can float on its own.
//    Where an emblem lies in front of the card, only the emblem's own pixels (by colour) go into its layer and the
//    card underneath is filled in from its surroundings, so nothing tears when an emblem moves a few pixels.
//    Also stock-arrow.webp: the neon green arrow only (mask for its glow pulse and energy spark).
//    Layer boxes go to lib/fx-bg/stock-art-data.ts and ../hashgraphvc-local/fx-bg/stock/stock-art-data.js.
// Outputs: public/fx-bg/stock/ and ../hashgraphvc-local/fx-bg/stock/. Animation: components/backgrounds/
// StockHeroBackdrop.tsx + styles/fx-stock-hero.css (local: fx-bg/stock/stock-hero.css/.js).
// Usage (from fxlyf-next-source):  node scripts/build-stock-background.mjs   [--skip-bg: keep the backdrop files, rebuild the rest]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'design', 'fx-bg-stock');
const src8k = path.join(dir, 'stock-8k.png');
const artSrc = path.join(dir, 'stock-art-source.png');
const W = 1672, H = 941;
const outs = [path.join(root, 'public', 'fx-bg', 'stock'), path.join(root, '..', 'hashgraphvc-local', 'fx-bg', 'stock')];
const files = {};
const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- 1) backdrop picture ----------
const WIDTHS = [960, 1672, 2560, 3344, 5120, 7680];
const pic = (w) => sharp(src8k, { limitInputPixels: false }).removeAlpha()
  .resize({ width: w, height: Math.round(w * H / W), kernel: 'lanczos3', fit: 'fill' });
const SKIP_BG = process.argv.includes('--skip-bg'); // reuse the backdrop files already in public/fx-bg/stock/
for (const w of SKIP_BG ? [] : WIDTHS) {
  // above the original's own size a light sharpen keeps the upscale crisp
  const p = () => (w > W ? pic(w).sharpen({ sigma: 0.6, m1: 0.4, m2: 1.2 }) : pic(w));
  files[`stock-bg-${w}.webp`] = await p().webp({ quality: w >= 5120 ? 82 : 88, effort: 6, smartSubsample: true }).toBuffer();
  files[`stock-bg-${w}.avif`] = await p().avif({ quality: w >= 5120 ? 55 : 62, effort: 4, chromaSubsampling: '4:4:4' }).toBuffer();
}

// ---------- 2) light masks ----------
const maskOut = (w, h, alpha, rgb) => {
  const buf = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) { buf[i * 4] = rgb[0]; buf[i * 4 + 1] = rgb[1]; buf[i * 4 + 2] = rgb[2]; buf[i * 4 + 3] = alpha[i]; }
  return sharp(buf, { raw: { width: w, height: h, channels: 4 } });
};
{
  const { data: px, info } = await pic(W * 2).raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height, ch = info.channels;
  const lum = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = Math.max(px[i * ch], px[i * ch + 1], px[i * ch + 2]);
  const blur = (await sharp(Buffer.from(lum), { raw: { width: w, height: h, channels: 1 } }).blur(10).extractChannel(0).raw().toBuffer());
  const candles = new Uint8Array(w * h), panels = new Uint8Array(w * h), floor = new Uint8Array(w * h);
  const floorY = 0.615 * h; // the floor line (panels' feet) in the artwork
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, r = px[i * ch], b = px[i * ch + 2];
    const detail = lum[i] - blur[i];
    const blue = smooth(30, 90, b - r) * smooth(90, 200, b);
    const up = 1 - smooth(floorY - 30, floorY + 10, y);
    candles[i] = Math.round(255 * blue * smooth(4, 26, detail) * up);
    panels[i] = Math.round(255 * Math.pow(smooth(6, 40, detail) * smooth(60, 200, lum[i]), 0.8) * up);
    floor[i] = Math.round(255 * smooth(floorY - 6, floorY + 40, y) * smooth(45, 170, b) * smooth(10, 60, b - r));
  }
  files['stock-candles.webp'] = await maskOut(w, h, candles, [150, 205, 255]).webp({ quality: 85, alphaQuality: 90, effort: 6 }).toBuffer();
  files['stock-panels.webp'] = await maskOut(w, h, panels, [205, 228, 255]).resize({ width: W }).webp({ quality: 80, alphaQuality: 85, effort: 6 }).toBuffer();
  files['stock-floor.webp'] = await maskOut(w, h, floor, [120, 180, 255]).resize({ width: W }).webp({ quality: 80, alphaQuality: 85, effort: 6 }).toBuffer();
}

// ---------- 3) emblem picture split ----------
// polygons in the 1024x1024 picture's pixels; kept clear of the currency symbols around the card
const EMBLEMS = {
  apple: [[60, 150], [302, 150], [306, 330], [272, 405], [60, 412]],
  nvidia: [[388, 26], [652, 26], [652, 250], [604, 283], [420, 283], [388, 250]],
  microsoft: [[714, 104], [996, 104], [996, 362], [800, 368], [714, 300]],
  amazonCoin: [[48, 455], [262, 455], [262, 592], [48, 592]],
  amazon: [[84, 628], [286, 628], [286, 800], [318, 830], [318, 906], [84, 906]],
  teslaCoin: [[845, 398], [1012, 398], [1012, 580], [856, 580], [850, 552], [800, 532], [800, 470], [828, 445], [836, 424]],
  tesla: [[772, 604], [978, 604], [978, 900], [726, 900], [726, 808], [772, 790]],
};
// the chart card (glass panel) in front of / behind which the emblems sit
const CARD = [[262, 333], [790, 260], [802, 770], [243, 810]];
// inside the card, which pixels belong to the emblem (by colour)
const silver = (r, g, b, l) => smooth(100, 150, l) * (1 - smooth(30, 60, Math.max(r, g, b) - Math.min(r, g, b)));
const bluish = (r, g, b) => smooth(15, 40, b - r) * smooth(80, 120, b);
const OWN = { apple: silver, tesla: silver, microsoft: bluish, amazon: (r, g, b, l) => Math.max(silver(r, g, b, l), bluish(r, g, b)) };

const inPoly = (poly, x, y) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
// Repairs first (owner's reference shows both words whole): the picture fades out at its edges through transparency,
// which half-hid "AMAZON" (its colours are intact under the fade: shown again) and "TESLA", whose last letter is mostly
// gone: its fragment is removed and a "Λ" is drawn in the same silver 3D letter style, size and slant as "TESL".
// 2026-11-25 (owner: "some parts make mistakes"): the first "A" of AMAZON was never whole in the picture (its left side is
// cut off), so rebuilding it from the faded colours gave a broken "▲MAZON"; it is now a copy of the word's clean third
// letter, moved along the word's slant. The drawn "Λ" was a quarter too tall for "TESL" and the faded foot of the "L"
// came back cyan-green: the "Λ" now has the letters' height and slant, and the foot gets the letters' silver.
const repaired = await (async () => {
  const { data, info } = await sharp(artSrc).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const AMAZON = [[116, 812], [312, 786], [320, 860], [122, 888]], TESLA = [[728, 812], [870, 812], [872, 884], [728, 872]];
  // the clean third letter of AMAZON (outline in picture px), taken from the untouched colours before any repair
  const A3 = [[203.5, 826], [212, 826], [228, 858], [227.5, 870], [212, 871], [207.5, 864], [201.5, 865], [198, 872], [193.5, 872]];
  const A1_SHIFT = [-62, 10.5], A1_SCALE = 0.97, A1_ABOUT = [206, 850];
  const original = Buffer.from(data);
  // the broken first glyph: its colour becomes the navy the letters sit on (its fade stays), so nothing of it comes back
  const OLD_A = [[100, 834], [158.5, 834], [161.5, 846], [168, 876], [164, 884], [100, 898]];
  for (let y = 830; y < 900; y++) for (let x = 98; x < 172; x++) {
    if (!inPoly(OLD_A, x + 0.5, y + 0.5)) continue;
    const i = (y * w + x) * 4; data[i] = 8; data[i + 1] = 26; data[i + 2] = 62;
  }
  for (let y = 780; y < 900; y++) for (let x = 100; x < 940; x++) {
    const i = (y * w + x) * 4, l = Math.max(data[i], data[i + 1], data[i + 2]);
    // fully transparent pixels carry leftover colour: only pixels with a trace of the faded letters come back
    if (data[i + 3] >= 3 && (inPoly(AMAZON, x, y) || inPoly(TESLA, x, y))) data[i + 3] = Math.max(data[i + 3], Math.round(255 * smooth(60, 140, l)));
    if (x >= 869 && x < 914 && y >= 834 && y < 884) data[i + 3] = 0; // the fragment of the old "A"
  }
  // "AM": here the fade reaches full transparency, so the letters are found by their light-blue colour (then smoothed)
  const AM = [[108, 826], [182, 812], [186, 884], [114, 896]], am = new Uint8Array(w * info.height);
  for (let y = 800; y < 900; y++) for (let x = 100; x < 190; x++) {
    const i = (y * w + x) * 4, r = data[i], b = data[i + 2], l = Math.max(r, data[i + 1], b);
    if (inPoly(AM, x, y)) am[y * w + x] = Math.round(255 * smooth(105, 165, l) * smooth(4, 20, b - r));
  }
  const amSoft = await sharp(Buffer.from(am), { raw: { width: w, height: info.height, channels: 1 } }).blur(0.9).extractChannel(0).raw().toBuffer();
  for (let y = 800; y < 900; y++) for (let x = 100; x < 190; x++) {
    const k = y * w + x;
    if (inPoly(AM, x, y)) data[k * 4 + 3] = Math.max(data[k * 4 + 3], Math.min(255, Math.round(Math.max(am[k], amSoft[k] * 1.4))));
  }
  // and the dark navy glow the other letters sit on
  const halo = await sharp(Buffer.from(am), { raw: { width: w, height: info.height, channels: 1 } }).blur(4.5).extractChannel(0).raw().toBuffer();
  for (let y = 790; y < 910; y++) for (let x = 95; x < 200; x++) {
    const k = y * w + x, h = Math.min(1, (halo[k] / 255) * 2.2) * 0.9, a0 = data[k * 4 + 3] / 255;
    if (h <= a0 || am[k] > 60) continue;
    const t = a0 / h; // keep what is there, fill the rest with the glow colour
    data[k * 4] = Math.round(data[k * 4] * t + 8 * (1 - t)); data[k * 4 + 1] = Math.round(data[k * 4 + 1] * t + 26 * (1 - t)); data[k * 4 + 2] = Math.round(data[k * 4 + 2] * t + 62 * (1 - t));
    data[k * 4 + 3] = Math.round(255 * h);
  }
  // AMAZON's first letter: the third one, copied along the word's slant (inverse-mapped, bilinear, soft outline)
  for (let y = 820; y < 892; y++) for (let x = 110; x < 180; x++) {
    const sx = (x + 0.5 - A1_SHIFT[0] - A1_ABOUT[0]) / A1_SCALE + A1_ABOUT[0], sy = (y + 0.5 - A1_SHIFT[1] - A1_ABOUT[1]) / A1_SCALE + A1_ABOUT[1];
    let m = 0; for (const [ox, oy] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) m += inPoly(A3, sx + ox, sy + oy) ? 0.25 : 0;
    if (!m) continue;
    const x0 = Math.floor(sx - 0.5), y0 = Math.floor(sy - 0.5), fx = sx - 0.5 - x0, fy = sy - 0.5 - y0;
    const at = (xx, yy, c) => original[(yy * w + xx) * 4 + c];
    const v = [0, 1, 2, 3].map((c) => at(x0, y0, c) * (1 - fx) * (1 - fy) + at(x0 + 1, y0, c) * fx * (1 - fy) + at(x0, y0 + 1, c) * (1 - fx) * fy + at(x0 + 1, y0 + 1, c) * fx * fy);
    const o = (y * w + x) * 4, a = (v[3] / 255) * m, ad = data[o + 3] / 255, ao = a + ad * (1 - a);
    for (let c = 0; c < 3; c++) data[o + c] = Math.round(ao > 0 ? (v[c] * a + data[o + c] * ad * (1 - a)) / ao : 0);
    data[o + 3] = Math.round(255 * ao);
  }
  // the foot of TESLA's "L": its colour under the fade is cyan-green, the letters are silver (keep its light and shade)
  const L_FOOT = [[838, 858], [868, 860], [868, 878], [836, 878]];
  for (let y = 852; y < 882; y++) for (let x = 832; x < 872; x++) {
    if (!inPoly(L_FOOT, x + 0.5, y + 0.5)) continue;
    const i = (y * w + x) * 4, l = Math.max(data[i], data[i + 1], data[i + 2]) / 255;
    data[i] = Math.round(78 + 160 * l); data[i + 1] = Math.round(86 + 156 * l); data[i + 2] = Math.round(96 + 150 * l);
    if (data[i + 3] >= 3) data[i + 3] = Math.max(data[i + 3], Math.round(255 * smooth(30, 95, l * 255))); // as solid as the stem
  }
  // front face, and the same shape shifted down-left as the letter's darker depth (like the other letters): as tall as
  // the "L" (about 30 px) and on the word's slant (the word runs slightly downhill to the right)
  const face = 'M871 874 L881 844.2 L889.5 843.6 L901 871.6 L894 872.2 L885.4 852.8 L878.2 874 Z';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${info.height}">
    <defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f9fb"/><stop offset=".55" stop-color="#d9e0e6"/><stop offset="1" stop-color="#a9b3bd"/></linearGradient></defs>
    <path d="${face}" transform="translate(-2.4 4.4)" fill="#4f575f"/>
    <path d="${face}" transform="translate(-1.6 3)" fill="#69727b"/>
    <path d="${face}" transform="translate(-.8 1.5)" fill="#8a949e"/>
    <path d="${face}" fill="url(#f)" stroke="#eef3f7" stroke-width=".5" stroke-linejoin="round"/></svg>`;
  return sharp(data, { raw: { width: w, height: info.height, channels: 4 } }).composite([{ input: Buffer.from(svg) }]).raw().toBuffer({ resolveWithObject: true });
})();
const { data: art, info: ai } = repaired;
const AW = ai.width, AH = ai.height, N = AW * AH;
const cardM = new Uint8Array(N);
for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) cardM[y * AW + x] = inPoly(CARD, x + 0.5, y + 0.5) ? 1 : 0;
const owner = new Float32Array(N); // total emblem membership per pixel
const layers = {};
for (const [name, poly] of Object.entries(EMBLEMS)) {
  const m = new Float32Array(N);
  let x0 = AW, y0 = AH, x1 = 0, y1 = 0;
  for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) {
    const i = y * AW + x;
    if (!inPoly(poly, x + 0.5, y + 0.5)) continue;
    const r = art[i * 4], g = art[i * 4 + 1], b = art[i * 4 + 2];
    let v = 1;
    if (cardM[i]) v = OWN[name] ? OWN[name](r, g, b, Math.max(r, g, b)) : 0;
    m[i] = v;
    if (v > 0 && art[i * 4 + 3] > 0) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  }
  // soften the membership a little (no hard cut lines) but keep it inside the polygon
  const soft = await sharp(Buffer.from(Uint8Array.from(m, (v) => Math.round(v * 255))), { raw: { width: AW, height: AH, channels: 1 } })
    .blur(1.2).extractChannel(0).raw().toBuffer();
  for (let i = 0; i < N; i++) if (m[i] > 0) m[i] = soft[i] / 255;
  const pad = 4; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(AW - 1, x1 + pad); y1 = Math.min(AH - 1, y1 + pad);
  const lw = x1 - x0 + 1, lh = y1 - y0 + 1, buf = Buffer.alloc(lw * lh * 4);
  for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
    const i = (y + y0) * AW + x + x0, o = (y * lw + x) * 4;
    buf[o] = art[i * 4]; buf[o + 1] = art[i * 4 + 1]; buf[o + 2] = art[i * 4 + 2]; buf[o + 3] = Math.round(art[i * 4 + 3] * m[i]);
    owner[i] = Math.max(owner[i], m[i]);
  }
  layers[name] = { rect: [x0, y0, lw, lh], buf }; // shadows are added once the base is known (below)
}
// base: the picture without the emblems; under an emblem that lies on the card, the card is filled in from around
// Normalised convolution, one channel at a time (a 1-band sharp blur is kept to 1 band with extractChannel(0), and
// 1-band images are not premultiplied by sharp): known = pixels not covered by an emblem; PC_c = colour * alpha * known.
// fill colour = B(PC_c) / B(PA) (un-premultiplied), fill alpha = B(PA) / B(known), at the smallest blur that reaches.
const plane = (fn) => Buffer.from(Uint8Array.from({ length: N }, (_, i) => Math.round(Math.min(255, Math.max(0, fn(i))))));
const known = plane((i) => (owner[i] > 0.02 ? 0 : 255));
const PC = [0, 1, 2].map((c) => plane((i) => (owner[i] > 0.02 ? 0 : art[i * 4 + c] * art[i * 4 + 3] / 255)));
const PA = plane((i) => (owner[i] > 0.02 ? 0 : art[i * 4 + 3]));
const blur1 = (buf, sigma) => sharp(buf, { raw: { width: AW, height: AH, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer();
const fill = new Float32Array(N * 4), filled = new Uint8Array(N);
for (const sigma of [2, 4, 8, 16, 32]) {
  const [kb, pa, pr, pg, pbl] = await Promise.all([blur1(known, sigma), blur1(PA, sigma), ...PC.map((p) => blur1(p, sigma))]);
  if (kb.length !== N) throw new Error('blur returned ' + kb.length + ' values, expected ' + N);
  for (let i = 0; i < N; i++) {
    if (known[i] || filled[i] || kb[i] < 30) continue;
    const a = pa[i];
    fill[i * 4 + 3] = (255 * a) / kb[i];
    if (a > 0) { fill[i * 4] = (255 * pr[i]) / a; fill[i * 4 + 1] = (255 * pg[i]) / a; fill[i * 4 + 2] = (255 * pbl[i]) / a; }
    filled[i] = 1;
  }
}
const base = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
  const m = owner[i];
  const a0 = art[i * 4 + 3];
  // outside the card an emblem's place becomes empty; on the card it gets the filled-in card
  const fa = cardM[i] ? Math.min(255, fill[i * 4 + 3]) : 0;
  const a = a0 * (1 - m) + fa * m;
  base[i * 4 + 3] = Math.round(a);
  for (let c = 0; c < 3; c++) {
    const fc = fa > 0 ? Math.min(255, fill[i * 4 + c]) : art[i * 4 + c];
    base[i * 4 + c] = Math.round(a > 0 ? (art[i * 4 + c] * a0 * (1 - m) + fc * fa * m) / a : art[i * 4 + c]);
  }
}
// The page shows the picture with filter: drop-shadow(0 25px 45px #000000bf) drop-shadow(0 0 35px #c5ed5147) at 600 CSS px
// (= 1024 picture px). The base keeps that CSS filter (it never moves); the emblems get the same shadows baked in, so
// moving them costs no filter work per frame.
// Each emblem's shadows are drawn only where the base picture is transparent: with the CSS filter on the whole picture
// the shadows fell behind the card, never on it.
async function withShadow([x0, y0, lw, lh], buf) {
  const P = 120, k = 1024 / 600, pw = lw + 2 * P, ph = lh + 2 * P;
  const alpha = await sharp(buf, { raw: { width: lw, height: lh, channels: 4 } }).extend({ top: P, bottom: P, left: P, right: P, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extractChannel(3).raw().toBuffer();
  const shade = async (sigma, rgb, op, dy = 0) => {
    const bl = await sharp(alpha, { raw: { width: pw, height: ph, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer();
    const out = Buffer.alloc(pw * ph * 4);
    for (let i = 0; i < pw * ph; i++) {
      const j = i - dy * pw; // shifted down by dy rows
      const gx = x0 - P + (i % pw), gy = y0 - P + Math.floor(i / pw);
      const under = gx >= 0 && gy >= 0 && gx < AW && gy < AH ? base[(gy * AW + gx) * 4 + 3] / 255 : 0;
      out[i * 4] = rgb[0]; out[i * 4 + 1] = rgb[1]; out[i * 4 + 2] = rgb[2]; out[i * 4 + 3] = j >= 0 ? Math.round(bl[j] * op * (1 - under)) : 0;
    }
    return sharp(out, { raw: { width: pw, height: ph, channels: 4 } }).png().toBuffer();
  };
  const glow = await shade(17.5 * k, [197, 237, 81], 0.28), drop = await shade(22.5 * k, [0, 0, 0], 0.75, Math.round(25 * k));
  const layer = await sharp(buf, { raw: { width: lw, height: lh, channels: 4 } }).png().toBuffer();
  const out = await sharp({ create: { width: pw, height: ph, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: glow, left: 0, top: 0 }, { input: drop, left: 0, top: 0 }, { input: layer, left: P, top: P }])
    .raw().toBuffer();
  return { box: [x0 - P, y0 - P, pw, ph], buf: out };
}
// emblem layers lossless (2026-11-27, owner: hero visuals in full quality on every device; they were q90 / alpha 95)
const toWebp = (buf, w, h) => sharp(buf, { raw: { width: w, height: h, channels: 4 } }).webp({ lossless: true, effort: 6 }).toBuffer();
files['stock-art-base.webp'] = await toWebp(base, AW, AH);
for (const name of Object.keys(layers)) layers[name] = await withShadow(layers[name].rect, layers[name].buf);
for (const [name, l] of Object.entries(layers)) files[`stock-art-${name}.webp`] = await toWebp(l.buf, l.box[2], l.box[3]);
// A complete, static first-frame composite lets the loader show the whole original emblem while the
// individually animated layers decode in parallel. It is assembled from the same repaired base and cut-outs;
// nothing is generated or substituted, and the animated layers can take over without a pixel swap.
const compositeInputs = [{ input: await sharp(base, { raw: { width: AW, height: AH, channels: 4 } }).png().toBuffer(), left: 0, top: 0 }];
for (const l of Object.values(layers)) compositeInputs.push({
  input: await sharp(l.buf, { raw: { width: l.box[2], height: l.box[3], channels: 4 } }).png().toBuffer(),
  left: l.box[0], top: l.box[1],
});
const emblemComposite = await sharp({ create: { width: AW, height: AH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(compositeInputs).webp({ quality: 93, alphaQuality: 100, smartSubsample: true, effort: 6 }).toBuffer();
files['stock-emblem.webp'] = emblemComposite;
files['stock-emblem-mobile.webp'] = await sharp(emblemComposite).resize({ width: 440 }).webp({ quality: 84, alphaQuality: 100, effort: 6 }).toBuffer();
files['stock-emblem-mobile.avif'] = await sharp(emblemComposite).resize({ width: 440 }).avif({ quality: 52, effort: 5, chromaSubsampling: '4:4:4' }).toBuffer();
// The largest screen display is 600 CSS px. Keep up to two physical pixels per screen pixel.
for (const name of ['base', ...Object.keys(layers)]) {
  const layer = files['stock-art-' + name + '.webp'];
  const width = (await sharp(layer).metadata()).width;
  files['stock-screen-' + name + '.webp'] = await sharp(layer)
    .resize({ width: Math.min(width, Math.ceil(width * 1200 / AW)) })
    .webp({ quality: 93, alphaQuality: 100, smartSubsample: true, effort: 6 }).toBuffer();
}

// light streaks on the glossy floor under the card, placed from the owner's reference (green lights below the two
// lower glass tags): vertical reflections with fairly crisp sides, broken by the floor's tile seams, no card shapes
{
  const RW = 512, RH = 285; // half of the 1024-wide picture; the element is 100% x 55.7% of the picture, from 77% down
  // centre x and half-width (picture px), colour, strength
  const STREAKS = [
    [60, 36, [120, 175, 255], 0.55], [293, 22, [120, 220, 140], 0.4], [388, 44, [165, 245, 70], 1],
    [523, 28, [110, 185, 255], 0.7], [649, 36, [160, 240, 80], 0.9], [764, 22, [100, 215, 200], 0.4], [902, 36, [170, 205, 255], 0.6],
  ];
  const T0 = 0.12, T1 = 0.3, T2 = 0.5, T3 = 0.76; // fade in below the tags, brightest between T1 and T2, gone by T3
  const seam = (t) => 1 - 0.35 * Math.exp(-(((t - 0.33) / 0.012) ** 2)) - 0.3 * Math.exp(-(((t - 0.55) / 0.012) ** 2));
  const grain = (x) => 0.86 + 0.14 * Math.sin(x * 0.37) * Math.sin(x * 0.11 + 1.3);
  const buf = Buffer.alloc(RW * RH * 4);
  for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
    const px = x * 2, t = y / RH;
    const v = smooth(T0, T1, t) * (1 - smooth(T2, T3, t)) * seam(t);
    if (v <= 0) continue;
    let r = 0, g = 0, b = 0, sum = 0;
    for (const [cx, hw, col, k] of STREAKS) {
      const d = Math.abs(px - cx) / hw;
      const i = k * v * Math.exp(-(d ** 3)) * grain(px + cx);
      r += col[0] * i; g += col[1] * i; b += col[2] * i; sum += i;
    }
    const o = (y * RW + x) * 4;
    if (sum > 0) { buf[o] = Math.min(255, r / sum); buf[o + 1] = Math.min(255, g / sum); buf[o + 2] = Math.min(255, b / sum); }
    buf[o + 3] = Math.round(255 * Math.min(1, sum * 0.95));
  }
  files['stock-art-reflect.webp'] = await sharp(buf, { raw: { width: RW, height: RH, channels: 4 } }).blur(1.2).webp({ quality: 85, alphaQuality: 90, effort: 6 }).toBuffer();
}
// neon arrow (bright saturated green on the card) as a mask
{
  const a = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (!cardM[i]) continue;
    const r = art[i * 4], g = art[i * 4 + 1], b = art[i * 4 + 2];
    a[i] = Math.round(255 * smooth(150, 225, g) * smooth(25, 70, g - b) * smooth(-10, 30, g - r));
  }
  files['stock-arrow.webp'] = await maskOut(AW, AH, a, [200, 255, 120]).webp({ quality: 85, alphaQuality: 90, effort: 6 }).toBuffer();
}

// ---------- write ----------
const pct = (v, d) => +(100 * v / d).toFixed(3);
const data = Object.fromEntries(Object.entries(layers).map(([n, l]) => [n, { x: pct(l.box[0], AW), y: pct(l.box[1], AH), w: pct(l.box[2], AW), h: pct(l.box[3], AH) }]));
const banner = '// GENERATED by scripts/build-stock-background.mjs: emblem layer boxes in % of the 1024x1024 emblem picture.\n';
fs.writeFileSync(path.join(root, 'lib', 'fx-bg', 'stock-art-data.ts'), `${banner}export const STOCK_BG_WIDTHS = ${JSON.stringify(WIDTHS)};\nexport const STOCK_ART: Record<string, { x: number; y: number; w: number; h: number }> = ${JSON.stringify(data, null, 2)};\n`);
const PUB_SKIP = /^stock-art-(?!reflect\.)/;
for (const d of outs) {
  fs.mkdirSync(d, { recursive: true });
  for (const [name, buf] of Object.entries(files)) {
    if (d === outs[0] && PUB_SKIP.test(name)) continue;
    fs.writeFileSync(path.join(d, name), buf);
  }
}
if (SKIP_BG) for (const w of WIDTHS) for (const ext of ['webp', 'avif']) fs.copyFileSync(path.join(outs[0], `stock-bg-${w}.${ext}`), path.join(outs[1], `stock-bg-${w}.${ext}`));
fs.writeFileSync(path.join(outs[1], 'stock-art-data.js'), `${banner}export const STOCK_BG_WIDTHS = ${JSON.stringify(WIDTHS)};\nexport const STOCK_ART = ${JSON.stringify(data, null, 2)};\n`);
for (const [name, buf] of Object.entries(files)) console.log(name.padEnd(26), (buf.length / 1024).toFixed(0).padStart(6) + ' KB');

