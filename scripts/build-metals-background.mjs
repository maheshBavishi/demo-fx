// Metals page hero picture: responsive AVIF/WebP sizes of the 8K remaster, for both sites.
//   1. python scripts/remaster-metals-8k.py     -> design/fx-bg-metals/metals-8k.png (7680x4416, 16-bit master, not
//                                                  in git: regenerate it) + lib/fx-bg/metals-geometry.ts
//   2. node scripts/build-metals-background.mjs -> public/fx-bg/metals/ and ../hashgraphvc-local/fx-bg/metals/:
//        metals-8k-<w>.avif / .webp    full picture, w = 1920 2560 3840 5120 7680 (the 8K one only for 4K-at-2x /
//                                      8K screens; styles/fx-metals-hero.css picks the size by viewport + density)
//        metals-8k-m-<w>.avif / .webp  phones (<= 768 px): only the right part the phone hero shows (from x = 960 of
//                                      1654), w = 720 1440 2160, so phones never download the wide picture
// AVIF is 10-bit (no banding in the dark gradients); WebP is the fallback for browsers without AVIF.
// Usage (from fxlyf-next-source):  node scripts/build-metals-background.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const master = path.join(root, 'design', 'fx-bg-metals', 'metals-8k.png');
const outs = [path.join(root, 'public', 'fx-bg', 'metals'), path.join(root, '..', 'hashgraphvc-local', 'fx-bg', 'metals')];
if (!fs.existsSync(master)) throw new Error('run python scripts/remaster-metals-8k.py first');

sharp.concurrency(2); // low-memory PC
const { width: MW, height: MH } = await sharp(master).metadata();
const CROP_X = Math.round((960 / 1654) * MW); // phones: right part of the picture
const FULL = [1920, 2560, 3840, 5120, 7680];
const PHONE = [720, 1440, 2160];
// quality per size: the large files keep the brushed-metal grain, the small ones are mostly smooth light
const q = (w) => (w >= 5120 ? 56 : w >= 3840 ? 58 : 62);

const jobs = [
  ...FULL.map((w) => ({ name: `metals-8k-${w}`, w, crop: null })),
  ...PHONE.map((w) => ({ name: `metals-8k-m-${w}`, w, crop: { left: CROP_X, top: 0, width: MW - CROP_X, height: MH } })),
];
for (const j of jobs) {
  const base = () => {
    let s = sharp(master, { limitInputPixels: false });
    if (j.crop) s = s.extract(j.crop);
    return s.resize({ width: j.w, kernel: 'lanczos3' });
  };
  const avif = await base().avif({ quality: q(j.w), effort: 5, bitdepth: 10, chromaSubsampling: '4:4:4' }).toBuffer();
  const webp = await base().toColourspace('srgb').webp({ quality: j.w >= 3840 ? 82 : 86, effort: 5, smartSubsample: true }).toBuffer();
  for (const out of outs) {
    fs.mkdirSync(out, { recursive: true });
    for (const [ext, buf] of [['avif', avif], ['webp', webp]]) {
      const p = path.join(out, `${j.name}.${ext}`);
      fs.writeFileSync(p + '.tmp', buf); fs.renameSync(p + '.tmp', p); // second hard links elsewhere: replace, don't edit
    }
  }
  const { height } = await sharp(webp).metadata();
  console.log(`${j.name}  ${j.w}x${height}  avif ${(avif.length / 1024).toFixed(0)} KB  webp ${(webp.length / 1024).toFixed(0)} KB`);
}
