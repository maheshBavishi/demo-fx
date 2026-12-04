// Renders blog-emblem.html (three.js) to a transparent picture. Usage (from fxlyf-next-source):
//   node design/fx-bg-blog/render-blog-emblem.mjs <out.png> [width=1600]
// three.js comes from hashgraphvc-local/node_modules/three (served to the page through request interception).
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const three = path.resolve(here, '../../../hashgraphvc-local/node_modules/three');
// optional 3rd argument: another scene file (same folder layout: imports "three" and "three/addons/...")
const [out, w = '1600', htmlArg] = process.argv.slice(2);
const htmlFile = htmlArg ? path.resolve(htmlArg) : path.join(here, 'blog-emblem.html');
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const W = +w, H = Math.round(W * 896 / 1200);
const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
page.on('console', (m) => console.log('page:', m.text())); page.on('pageerror', (e) => console.log('error:', String(e)));
await page.route('http://emblem.local/**', (route) => {
  const u = new URL(route.request().url()).pathname;
  let f = null;
  if (u === '/') f = htmlFile;
  else if (u.startsWith('/three/')) f = path.join(three, 'build', u.slice(7));
  else if (u.startsWith('/jsm/')) f = path.join(three, 'examples/jsm', u.slice(5));
  if (!f || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf ' + u });
  route.fulfill({ status: 200, contentType: f.endsWith('.html') ? 'text/html' : 'text/javascript', body: fs.readFileSync(f) });
});
await page.goto('http://emblem.local/?w=' + W);
await page.waitForFunction(() => window.__done === true, null, { timeout: 60000 });
const data = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
console.log('wrote', out);
await browser.close();
