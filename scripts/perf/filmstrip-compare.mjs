// Side-by-side filmstrip from two first-screen traces (top: before, bottom: after) at the given times (ms after
// navigation start). Usage: node scripts/perf/filmstrip-compare.mjs <before.trace.json> <after.trace.json> <out.png> [t1,t2,...]
import fs from 'node:fs';
import sharp from 'sharp';
const [a, b, out, tl = '2600,2800,3000,3200,3400,3600,3800,4200,5000,5600'] = process.argv.slice(2);
const T = tl.split(',').map(Number), W = 150;
function shots(file) {
  const ev = JSON.parse(fs.readFileSync(file, 'utf8')).traceEvents;
  const nav = ev.filter((e) => e.name === 'navigationStart' && e.args?.data?.isLoadingMainFrame && /^https?:/.test(e.args?.data?.documentLoaderURL || '')).map((e) => e.ts).sort((x, y) => x - y).at(-1);
  return ev.filter((e) => e.name === 'Screenshot' && e.args?.snapshot).map((e) => ({ t: (e.ts - nav) / 1000, buf: Buffer.from(e.args.snapshot, 'base64') })).sort((x, y) => x.t - y.t);
}
const rows = [shots(a), shots(b)];
const meta = await sharp(rows[0].at(-1).buf).metadata();
const H = Math.round((meta.height / meta.width) * W), LAB = 22, GAP = 6;
const tiles = [];
for (let r = 0; r < 2; r++) for (let i = 0; i < T.length; i++) {
  let pick = null; for (const s of rows[r]) if (s.t <= T[i]) pick = s;
  const img = pick ? await sharp(pick.buf).resize(W, H).png().toBuffer() : await sharp({ create: { width: W, height: H, channels: 3, background: '#ffffff' } }).png().toBuffer();
  tiles.push({ input: img, left: i * (W + GAP), top: LAB + r * (H + LAB + GAP) });
  const label = `${(T[i] / 1000).toFixed(1)} s ${r === 0 ? 'before' : 'after'}`;
  tiles.push({ input: Buffer.from(`<svg width="${W}" height="${LAB}"><text x="4" y="16" font-family="Arial" font-size="14" fill="#111">${label}</text></svg>`), left: i * (W + GAP), top: r * (H + LAB + GAP) });
}
await sharp({ create: { width: T.length * (W + GAP), height: 2 * (H + LAB + GAP), channels: 3, background: '#ffffff' } }).composite(tiles).png().toFile(out);
console.log('written', out);
