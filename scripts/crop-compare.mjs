// Side-by-side crop of the reference and the new screenshot (top: reference, bottom: new) for a y range.
// Usage: node scripts/crop-compare.mjs <prefix (path without _ref.png)> <y0> <y1> <out.png> [x0] [x1]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [prefix, y0, y1, out, x0 = '0', x1 = ''] = process.argv.slice(2);
const a = PNG.sync.read(fs.readFileSync(prefix + '_ref.png')), b = PNG.sync.read(fs.readFileSync(prefix + '_new.png'));
const X0 = +x0, X1 = x1 ? +x1 : Math.min(a.width, b.width), W = X1 - X0, H = +y1 - +y0;
const o = new PNG({ width: W, height: H * 2 + 6 });
o.data.fill(255);
const ya = Math.min(+y0, a.height - 1), yb = Math.min(+y0, b.height - 1);
PNG.bitblt(a, o, X0, ya, W, Math.min(H, a.height - ya), 0, 0);
PNG.bitblt(b, o, X0, yb, W, Math.min(H, b.height - yb), 0, H + 6);
fs.writeFileSync(out, PNG.sync.write(o));
