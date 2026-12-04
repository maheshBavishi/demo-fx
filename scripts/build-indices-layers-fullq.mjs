// Indices hero picture layers in full quality (2026-11-27, owner: hero visuals in full quality on every device).
// Rebuilds ONLY indices-globe.webp and indices-card-1..3.webp - the same split as build-indices-background.mjs (which
// also regenerates the hand-edited local indices-hero.css, so it is not re-run for this) - lossless instead of q92.
// Source: hashgraphvc-local/assets/images/indices_3d_transparent.png (1536x1024, the owner's picture).
// Writes into public/fx-bg/indices/ and ../hashgraphvc-local/fx-bg/indices/. Run from fxlyf-next-source.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const root = path.resolve('.');
const local = path.join(root, '..', 'hashgraphvc-local');
const globe = path.join(local, 'assets', 'images', 'indices_3d_transparent.png');
const outs = [path.join(root, 'public', 'fx-bg', 'indices'), path.join(local, 'fx-bg', 'indices')];
const g = await sharp(globe).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: gw, height: gh } = g.info;
// keep in step with build-indices-background.mjs: globe ends at x 910, cards start at 940, card bands with gaps
const CUT_X = 925, BANDS = [[0, 362], [362, 623], [623, gh]];
const layer = async (keep) => {
  const d = Buffer.from(g.data);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (!keep(x, y)) d[(y * gw + x) * 4 + 3] = 0;
  return sharp(d, { raw: { width: gw, height: gh, channels: 4 } }).webp({ lossless: true, effort: 6 }).toBuffer();
};
const layers = { 'indices-globe.webp': await layer((x) => x < CUT_X) };
for (let i = 0; i < 3; i++) { const [y0, y1] = BANDS[i]; layers[`indices-card-${i + 1}.webp`] = await layer((x, y) => x >= CUT_X && y >= y0 && y < y1); }
for (const out of outs) { if (!fs.existsSync(out)) continue; for (const [name, buf] of Object.entries(layers)) fs.writeFileSync(path.join(out, name), buf); }
for (const [name, buf] of Object.entries(layers)) console.log(name.padEnd(22), `${gw}x${gh}`, (buf.length / 1024).toFixed(0).padStart(5) + ' KB lossless');
