// Re-encode the reviewed landscape masters; never upscale or overwrite the original artwork.
// Usage: node scripts/build-blog-article-images.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workspace = path.dirname(root);
const masters = path.join(workspace, 'output/blog-image-quality-20261201/masters');
const targets = [path.join(root, 'public/assets/images/blog'), path.join(workspace, 'hashgraphvc-local/assets/images/blog')];
const artwork = ['forex', 'liquidity', 'risk', 'platforms', 'metals', 'automation', 'commodities'];
const manifest = {};
for (const dir of targets) fs.mkdirSync(dir, { recursive: true });

for (const name of artwork) {
  const master = path.join(masters, `${name}.png`);
  const meta = await sharp(master).metadata();
  const widths = [...new Set([640, 1100, meta.width].filter(width => width <= meta.width))].sort((a, b) => a - b);
  const variants = [];
  for (const width of widths) {
    const filename = `${name}-hq-v1-${width}.webp`;
    // Lossless encoding preserves the dashboard's small UI text and values exactly at native width.
    const encoder = sharp(master).resize({ width, withoutEnlargement: true });
    const data = await encoder.webp(name === 'risk' ? { lossless: true, effort: 6 } : { quality: 95, effort: 6, smartSubsample: true }).toBuffer();
    for (const target of targets) fs.writeFileSync(path.join(target, filename), data);
    variants.push({ width, src: `/assets/images/blog/${filename}`, bytes: data.length });
  }
  manifest[name] = {
    src: variants.find(v => v.width === 1100)?.src ?? variants.at(-1).src,
    srcSet: variants.map(v => `${v.src} ${v.width}w`).join(', '),
    nativeWidth: meta.width,
    nativeHeight: meta.height,
    provenance: name === 'risk' ? 'Original supplied dashboard, lossless WebP' : 'ImageGen landscape restoration from the existing artwork',
    variants,
  };
  console.log(`${name}: ${meta.width}x${meta.height}; ${variants.map(v => `${v.width}w ${(v.bytes / 1024).toFixed(1)}KB`).join(', ')}`);
}
fs.writeFileSync(path.join(root, 'content/blog-image-assets.json'), JSON.stringify(manifest, null, 2) + '\n');
