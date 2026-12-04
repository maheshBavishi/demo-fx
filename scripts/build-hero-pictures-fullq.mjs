// Full-quality hero pictures for the local site (2026-11-27, owner: "hero visual (3D emblem art) ... full 8K quality, and
// on the phone also full quality"). Run from fxlyf-next-source:  node scripts/build-hero-pictures-fullq.mjs
// The server (hashgraphvc-local/server.mjs) answers every request for a hero PNG - direct, srcset and /_next/image - with
// its pre-made WebP twin in _optimized/ when the browser accepts WebP. Those twins were lossy (PSNR 32-38 dB against the
// originals) and three of them were shrunk to 1100 px (Metals from 1728, Indices from 1536, Commodities from 1254).
// Now every twin is the ORIGINAL picture at its full original size, on every device (phones included):
//   - 256-colour originals (Forex, Stock, Crypto, Account Types, Company, Partners): lossless WebP = exactly the original;
//   - full-colour originals (Metals, Indices, Commodities): near-lossless WebP (>= 50 dB, visually identical);
//   - the Blog emblem cut-out: WebP q95 / alpha 100 (50 dB).
// "8K" is not possible from these files: the originals are 754-1728 px; enlarging cannot add detail. Each is shown at
// about 300-610 CSS px, so the originals already cover 2x laptops and 3x phones (except Partners' 754 px banner).
// The previous twins are kept as *.bak-before-fullq.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const L = path.resolve('../hashgraphvc-local');
const LIST = [
  ['forex_3d_transparent.png', 'lossless'], ['stock_3d_transparent.png', 'lossless'], ['crypto_3d_transparent.png', 'lossless'],
  ['execution-coin.png', 'lossless'], ['company/hero-phoenix-3d-transparent.png', 'lossless'], ['introducingBroker/Rebate-banner.png', 'lossless'],
  ['commodities-img.png', 'near'], ['metals-img.png', 'near'], ['indices_3d_transparent.png', 'near'],
  ['blog-f-emblem-cut2.png', 'q95'],
];
const OPT = { lossless: { lossless: true, effort: 6 }, near: { nearLossless: true, quality: 60, effort: 6 }, q95: { quality: 95, alphaQuality: 100, effort: 6, smartSubsample: true } };
async function psnr(png, buf) {
  const A = await sharp(png).ensureAlpha().raw().toBuffer(), B = await sharp(buf).ensureAlpha().raw().toBuffer();
  let se = 0, n = 0;
  for (let i = 0; i < A.length; i += 4) { const a1 = A[i + 3] / 255, a2 = B[i + 3] / 255; for (let c = 0; c < 3; c++) { const d = A[i + c] * a1 - B[i + c] * a2; se += d * d; n++; } }
  return se ? (10 * Math.log10(65025 / (se / n))).toFixed(1) + ' dB' : 'exact';
}
for (const [f, mode] of LIST) {
  const png = path.join(L, 'assets/images', f), twin = path.join(L, '_optimized/assets/images', f + '.webp');
  const buf = await sharp(png).webp(OPT[mode]).toBuffer();
  const m = await sharp(buf).metadata(), o = await sharp(png).metadata();
  if (m.width !== o.width || m.height !== o.height) throw new Error('size changed for ' + f);
  if (fs.existsSync(twin) && !fs.existsSync(twin + '.bak-before-fullq')) fs.copyFileSync(twin, twin + '.bak-before-fullq');
  fs.writeFileSync(twin + '.tmp', buf); fs.renameSync(twin + '.tmp', twin);
  console.log(f.padEnd(42), `${m.width}x${m.height}`, mode.padEnd(8), `${Math.round(buf.length / 1024)} KB`, await psnr(png, buf));
}
