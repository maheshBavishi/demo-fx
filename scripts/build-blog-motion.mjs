// Light masks for the Blog hero background animation (2026-11-28, owner: "add more animation in background"), made from
// the published Blog artwork (hashgraphvc-local/fx-bg/blog/blog-bg2-3840.webp: the owner's emerald page fold, toned by
// scripts/build-blog-background.mjs). The artwork is 16:9; the masks use the same 16:9 box, so the animated layers (a
// "stage" with the artwork's exact cover geometry, fx-bg/blog/blog-motion.css) line up with the picture at any size.
//   blog-rim.webp     the paper's lit rim and the bright curl (thin, bright detail): light runs along these
//   blog-paper.webp   the green paper faces (alpha = how lit the paper is): a broad soft light drifts across these
// Written to ../hashgraphvc-local/fx-bg/blog/ (the local Blog page is the one with this artwork; the rebuild's Blog
// hero has its own "journal" design without it).
// Usage (from fxlyf-next-source):  node scripts/build-blog-motion.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, '..', 'hashgraphvc-local', 'fx-bg', 'blog');
const src = path.join(dir, 'blog-bg2-3840.webp');
const W = 1920, H = 1080;   // mask size (the light is soft; the browser scales the mask to the stage)
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const { data: px } = await sharp(src).removeAlpha().resize({ width: W, height: H, kernel: 'lanczos3', fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
const lum = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) lum[i] = Math.max(px[i * 3], px[i * 3 + 1], px[i * 3 + 2]);
const blur = async (s) => sharp(Buffer.from(lum), { raw: { width: W, height: H, channels: 1 } }).blur(s).extractChannel(0).raw().toBuffer();
const near = await blur(3), wide = await blur(24);

const rim = Buffer.alloc(W * H * 4), paper = Buffer.alloc(W * H * 4);
for (let i = 0; i < W * H; i++) {
  const g = px[i * 3 + 1];
  // rim: brighter than its wide surroundings, on a lit (green or pale) pixel - the fold's edge light and the curl
  const edge = smooth(6, 34, near[i] - wide[i]) * smooth(45, 140, lum[i]);
  const curl = smooth(150, 225, lum[i]);                // the near-white curl at the top right
  const a = Math.min(1, Math.pow(edge, 0.8) + curl * 0.9);
  rim[i * 4] = 225; rim[i * 4 + 1] = 255; rim[i * 4 + 2] = 205; rim[i * 4 + 3] = Math.round(255 * a);
  // paper: lit green faces
  const p = smooth(22, 110, g);
  paper[i * 4] = 200; paper[i * 4 + 1] = 255; paper[i * 4 + 2] = 190; paper[i * 4 + 3] = Math.round(255 * p);
}
const enc = (buf, s) => sharp(buf, { raw: { width: W, height: H, channels: 4 } }).blur(s).webp({ quality: 82, alphaQuality: 85, effort: 6 }).toBuffer();
const files = { 'blog-rim.webp': await enc(rim, 0.8), 'blog-paper.webp': await enc(paper, 6) };
for (const [n, b] of Object.entries(files)) { fs.writeFileSync(path.join(dir, n), b); console.log(n, (b.length / 1024).toFixed(0) + ' KB'); }
