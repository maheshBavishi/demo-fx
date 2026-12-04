// AVIF copies of the hero pictures that are the Largest Contentful Paint on phones (2026-11-25, mobile first-screen
// round), encoded from the original PNGs next to them:
//   public/assets/images/forex_3d_transparent.png.avif   Forex 3D globe   (components/sections/ForexBanner.tsx)
//   public/assets/images/execution-coin.png.avif         Account Types coin (components/sections/Block.tsx)
// The quality is the lowest whose error against the PNG is no worse than the shipped WebP's on every measure
// (composited over the hero's near-black and over mid grey: SSIM, PSNR, 99th and 99.9th percentile error):
//   globe  WebP 225 KB: SSIM .9861 PSNR 36.6 p99 15 p99.9 23  ->  AVIF q68 194 KB: .9883 37.5 13 21
//   coin   WebP 144 KB: SSIM .9882 PSNR 37.7 p99 13 p99.9 21  ->  AVIF q66  78 KB: .9884 38.0 13 20
// On a throttled phone these pictures share the line with the scripts and (Forex) the world map, so fewer bytes bring
// them on screen sooner. Browsers without AVIF keep the WebP (<picture><source type="image/avif">). Chrome's decode
// time measured the same within a few ms (4x CPU). Never overwrites a file whose content differs from what it would
// write unless it is one of these .avif outputs.  Usage (from fxlyf-next-source):  node scripts/build-hero-avif.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'public', 'assets', 'images');
const JOBS = [
  { src: 'forex_3d_transparent.png', quality: 68 },
  { src: 'execution-coin.png', quality: 66 },
];
for (const { src, quality } of JOBS) {
  const out = path.join(dir, src + '.avif');
  const buf = await sharp(path.join(dir, src)).avif({ quality, effort: 9, chromaSubsampling: '4:4:4' }).toBuffer();
  if (!fs.existsSync(out) || Buffer.compare(fs.readFileSync(out), buf) !== 0) fs.writeFileSync(out, buf);
  console.log(path.basename(out), (buf.length / 1024).toFixed(0) + ' KB', '(WebP', (fs.statSync(path.join(dir, src + '.webp')).size / 1024).toFixed(0) + ' KB)');
}
