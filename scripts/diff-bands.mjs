// Lists the vertical bands (y ranges) where a *_diff.png has differing pixels (red), to locate regressions.
// Usage: node scripts/diff-bands.mjs <diff.png> [minRowPixels=20]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [file, min = '20'] = process.argv.slice(2);
const p = PNG.sync.read(fs.readFileSync(file));
const rows = [];
for (let y = 0; y < p.height; y++) {
  let n = 0;
  for (let x = 0; x < p.width; x++) { const i = (y * p.width + x) * 4; if (p.data[i] > 200 && p.data[i + 1] < 80 && p.data[i + 2] < 80) n++; }
  rows.push(n);
}
const bands = []; let s = -1;
rows.forEach((n, y) => { if (n >= +min && s < 0) s = y; if ((n < +min || y === rows.length - 1) && s >= 0) { if (y - s > 3) bands.push([s, y, Math.max(...rows.slice(s, y))]); s = -1; } });
console.log(file.split(/[\/]/).pop(), p.width + 'x' + p.height, 'bands:', bands.map(([a, b, m]) => `${a}-${b}(max ${m})`).join(' '));
