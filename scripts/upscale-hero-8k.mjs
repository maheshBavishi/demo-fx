// 8K hero pictures (2026-11-28, owner: "give me 8K versions"). Run from fxlyf-next-source:
//   node scripts/upscale-hero-8k.mjs [name-filter]
// AI upscale with Real-ESRGAN (realesrgan-x4plus, ncnn-vulkan build, offline on this PC's GPU) from
// ../tools/realesrgan (official release v0.2.5.0, downloaded with the owner's OK).
// Transparent pictures: colour and transparency are upscaled separately - the colour premultiplied by alpha (so the
// cut-out edges get no coloured fringe), the alpha as a grey picture - then recombined and un-premultiplied.
// Outputs per picture:
//   design/hero-8k/<name>-8k.png       the 8K master: AI 4x, then resized so the longest side is 7680 px
//   design/hero-8k/<name>-site.png     the site copy: longest side 2048 px (Lanczos from the AI 4x result)
// The site copies are installed separately (install step in the same script with --install).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve('.');
const LOCAL = path.resolve('../hashgraphvc-local');
const EXE = path.resolve('../tools/realesrgan/realesrgan-ncnn-vulkan.exe');
const MODELS = path.resolve('../tools/realesrgan/models');
const OUT = path.join(ROOT, 'design', 'hero-8k');
const WORK = path.join(process.env.TEMP || '.', 'fx-hero-8k-work');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(WORK, { recursive: true });
sharp.cache(false);

// [name, source file]  (sources: the owner's originals; Stock / Indices animated layers too)
export const PICS = [
  ['forex', 'assets/images/forex_3d_transparent.png'], ['stock', 'assets/images/stock_3d_transparent.png'],
  ['crypto', 'assets/images/crypto_3d_transparent.png'], ['account', 'assets/images/execution-coin.png'],
  ['company', 'assets/images/company/hero-phoenix-3d-transparent.png'], ['partners', 'assets/images/introducingBroker/Rebate-banner.png'],
  ['commodities', 'assets/images/commodities-img.png'], ['metals', 'assets/images/metals-img.png'],
  ['indices', 'assets/images/indices_3d_transparent.png'], ['blog', 'assets/images/blog-f-emblem-cut2.png'],
  ...['base', 'apple', 'nvidia', 'microsoft', 'amazonCoin', 'amazon', 'teslaCoin', 'tesla'].map((n) => [`stock-art-${n}`, `fx-bg/stock/stock-art-${n}.webp.bak-before-fullq`]),
  ...['globe', 'card-1', 'card-2', 'card-3'].map((n) => [`indices-${n}`, `fx-bg/indices/indices-${n}.webp.bak-before-fullq`]),
];

function esrgan(inPng, outPng) {
  execFileSync(EXE, ['-i', inPng, '-o', outPng, '-n', 'realesrgan-x4plus', '-s', '4', '-m', MODELS, '-f', 'png'], { stdio: 'pipe' });
}

async function upscale(name, srcRel) {
  // stock / indices layers: rebuilt lossless (current files) or their q90 backups - use the lossless current ones
  let src = path.join(LOCAL, srcRel);
  if (srcRel.endsWith('.bak-before-fullq')) src = src.replace(/\.bak-before-fullq$/, '');
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info, N = W * H;
  let opaque = true; for (let k = 0; k < N; k++) if (data[k * 4 + 3] !== 255) { opaque = false; break; }
  const rgb = Buffer.alloc(N * 3), al = Buffer.alloc(N * 3);
  for (let k = 0; k < N; k++) { const a = data[k * 4 + 3] / 255;
    for (let c = 0; c < 3; c++) rgb[k * 3 + c] = Math.round(data[k * 4 + c] * a);
    al[k * 3] = al[k * 3 + 1] = al[k * 3 + 2] = data[k * 4 + 3]; }
  const fRgb = path.join(WORK, name + '-rgb.png'), fAl = path.join(WORK, name + '-a.png');
  const oRgb = path.join(WORK, name + '-rgb-x4.png'), oAl = path.join(WORK, name + '-a-x4.png');
  await sharp(rgb, { raw: { width: W, height: H, channels: 3 } }).png({ compressionLevel: 1 }).toFile(fRgb);
  esrgan(fRgb, oRgb);
  if (!opaque) { await sharp(al, { raw: { width: W, height: H, channels: 3 } }).png({ compressionLevel: 1 }).toFile(fAl); esrgan(fAl, oAl); }
  const W4 = W * 4, H4 = H * 4, N4 = W4 * H4;
  const R = await sharp(oRgb).removeAlpha().raw().toBuffer();
  const A = opaque ? null : await sharp(oAl).removeAlpha().extractChannel(0).raw().toBuffer();
  const out = Buffer.alloc(N4 * 4);
  for (let k = 0; k < N4; k++) {
    const a = A ? A[k] : 255;
    for (let c = 0; c < 3; c++) out[k * 4 + c] = a ? Math.min(255, Math.round(R[k * 3 + c] * 255 / a)) : 0;
    out[k * 4 + 3] = a;
  }
  const x4 = () => sharp(out, { raw: { width: W4, height: H4, channels: 4 }, limitInputPixels: false });
  const long = Math.max(W4, H4);
  const k8 = 7680 / long, k2 = 2048 / long;
  await x4().resize(Math.round(W4 * k8), Math.round(H4 * k8), { kernel: 'lanczos3' }).png({ compressionLevel: 6 }).toFile(path.join(OUT, `${name}-8k.png`));
  // site copy: 2048 on the long side for the big pictures; layers keep their share (same 2x factor as the picture)
  const siteW = Math.round(W * (srcRel.startsWith('fx-bg/') ? 2 : 2048 / Math.max(W, H))), siteH = Math.round(H * siteW / W);
  await x4().resize(siteW, siteH, { kernel: 'lanczos3' }).png({ compressionLevel: 6 }).toFile(path.join(OUT, `${name}-site.png`));
  for (const f of [fRgb, fAl, oRgb, oAl]) try { fs.unlinkSync(f); } catch (e) {}
  return { name, src: `${W}x${H}`, k8: `${Math.round(W4 * k8)}x${Math.round(H4 * k8)}`, site: `${siteW}x${siteH}`, opaque };
}

// (runs only when started directly - install-hero-8k-site.mjs imports PICS from here)
const direct = !!process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
const filter = process.argv[2] && !process.argv[2].startsWith('--') ? new RegExp(process.argv[2]) : null;
if (direct) for (const [name, src] of PICS) {
  if (filter && !filter.test(name)) continue;
  const t = Date.now(); const r = await upscale(name, src);
  console.log(JSON.stringify(r), `${((Date.now() - t) / 1000).toFixed(0)} s`);
}
