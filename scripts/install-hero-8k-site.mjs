// Installs the AI-upscaled hero pictures (design/hero-8k/<name>-site.png, made by scripts/upscale-hero-8k.mjs) on the
// local site. Run from fxlyf-next-source:  node scripts/install-hero-8k-site.mjs [name-filter]
// - main pictures: the WebP twin the server sends for the PNG URL (_optimized/assets/images/<path>.webp), 2048 px on the
//   long side, WebP q92 / alpha 100 (the PNG itself, the fallback for browsers without WebP, stays the original);
// - Stock / Indices animated layers: fx-bg/stock|indices/<layer>.webp (local site and the rebuild's public/), 2x their
//   original size - they are drawn at 100 % of their boxes, so a larger file changes nothing in the layout.
// Every replaced file is kept once as <file>.bak-before-8k.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { PICS } from './upscale-hero-8k.mjs';

const LOCAL = path.resolve('../hashgraphvc-local');
const PUB = path.resolve('public');
const filter = process.argv[2] ? new RegExp(process.argv[2]) : null;
const keep = (f) => { if (fs.existsSync(f) && !fs.existsSync(f + '.bak-before-8k')) fs.copyFileSync(f, f + '.bak-before-8k'); };
const put = (f, buf) => { keep(f); fs.writeFileSync(f + '.tmp', buf); fs.renameSync(f + '.tmp', f); };
for (const [name, srcRel] of PICS) {
  if (filter && !filter.test(name)) continue;
  const site = path.join('design', 'hero-8k', `${name}-site.png`);
  if (!fs.existsSync(site)) { console.log('not upscaled yet:', name); continue; }
  const buf = await sharp(site).webp({ quality: 92, alphaQuality: 100, effort: 6, smartSubsample: true }).toBuffer();
  const m = await sharp(buf).metadata();
  const targets = [];
  if (srcRel.startsWith('assets/')) targets.push(path.join(LOCAL, '_optimized', srcRel + '.webp'));
  else { const rel = srcRel.replace(/\.bak-before-fullq$/, ''); targets.push(path.join(LOCAL, rel)); const pub = path.join(PUB, rel.replace(/^fx-bg\//, 'fx-bg/')); if (fs.existsSync(pub)) targets.push(pub); }
  for (const t of targets) put(t, buf);
  console.log(name.padEnd(22), `${m.width}x${m.height}`, `${Math.round(buf.length / 1024)} KB`, '->', targets.map((t) => path.relative(path.resolve('..'), t)).join(', '));
}
