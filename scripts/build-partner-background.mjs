// Partners hero picture: responsive AVIF/WebP sizes of the 8K remaster, for both sites.
//   1. python scripts/remaster-partner-8k.py    -> design/fx-bg-partner/partner-8k.png (7680x4325, 16-bit master, not
//                                                  in git: regenerate it) + lib/fx-bg/partner-geometry.ts
//   2. node scripts/build-partner-background.mjs -> public/fx-bg/partner-bg/ and ../hashgraphvc-local/fx-bg/partner-bg/:
//        partner-8k-<w>.avif / .webp    full picture, w = 1920 2560 3840 5120 7680 (the 8K one only for 4K-at-2x /
//                                      8K screens; styles/fx-partner-bg.css picks the size by viewport + density)
//        partner-8k-m-<w>.avif / .webp  phones (<= 768 px): only the right part the phone hero shows (from x = 760 of
//                                      1671), w = 720 1440 2160, so phones never download the wide picture
// AVIF is 10-bit (no banding in the dark gradients); WebP is the fallback for browsers without AVIF.
// Usage (from fxlyf-next-source):  node scripts/build-partner-background.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const master = path.join(root, 'design', 'fx-bg-partner', 'partner-8k.png');
const outs = [path.join(root, 'public', 'fx-bg', 'partner-bg'), path.join(root, '..', 'hashgraphvc-local', 'fx-bg', 'partner-bg')];
if (!fs.existsSync(master)) throw new Error('run python scripts/remaster-partner-8k.py first');

sharp.concurrency(1); sharp.cache(false); // low-memory PC
const ONLY = process.argv.slice(2); // optional: only these output names (e.g. partner-8k-5120)
const { width: MW, height: MH } = await sharp(master).metadata();
const CROP_X = Math.round((760 / 1671) * MW); // phones: right part of the picture
const FULL = [1920, 2560, 3840, 5120, 7680];
const PHONE = [720, 1440, 2160];
// quality per size: the large files keep the brushed-metal grain, the small ones are mostly smooth light
const q = (w) => (w >= 5120 ? 56 : w >= 3840 ? 58 : 62);

const jobs = [
  ...FULL.map((w) => ({ name: `partner-8k-${w}`, w, crop: null })),
  ...PHONE.map((w) => ({ name: `partner-8k-m-${w}`, w, crop: { left: CROP_X, top: 0, width: MW - CROP_X, height: MH } })),
];
for (const j of jobs.filter((x) => !ONLY.length || ONLY.includes(x.name))) {
  const base = () => {
    let s = sharp(master, { limitInputPixels: false });
    if (j.crop) s = s.extract(j.crop);
    return s.resize({ width: j.w, kernel: 'lanczos3' });
  };
  const avif = await base().avif({ quality: q(j.w), effort: 5, bitdepth: 10, chromaSubsampling: j.w >= 5120 ? '4:2:0' : '4:4:4' }).toBuffer();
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
