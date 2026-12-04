// Visual parity check: screenshots every route on the captured local site (reference) and on this
// reconstruction, at the given widths, and compares them pixel by pixel.
// Usage: node scripts/visual-compare.mjs <refBase> <newBase> <outDir> [widths=1440,390] [routes=all]
// Both pages are scrolled through so every entrance animation has run, the 3D F-logo scene is blocked on
// both (it is non-deterministic), and the comparison ignores anti-aliasing differences.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { ROUTES } from './routes.mjs';

const [ref = 'http://127.0.0.1:4173', cur = 'http://127.0.0.1:3100', out = 'reports/visual', w = '1440,390', only = ''] = process.argv.slice(2);
const widths = w.split(',').map(Number);
const routes = only ? only.split(',') : ROUTES;
fs.mkdirSync(out, { recursive: true });

async function shot(browser, base, route, width) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.route('**/fx-scene/**', (r) => r.abort());
  await page.goto(base + route, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  await page.evaluate(async () => {
    const H = () => document.documentElement.scrollHeight;
    for (let y = 0; y <= H(); y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(2600);
  // freeze endless decorative loops and carets so both captures are taken in the same state
  await page.addStyleTag({ content: '*,*::before,*::after{animation-play-state:paused!important;animation-delay:0s!important;animation-iteration-count:1!important;caret-color:transparent!important}' });
  await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* infinite */ a.cancel(); } }));
  await page.waitForTimeout(300);
  const buf = await page.screenshot({ fullPage: true });
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await ctx.close();
  return { png: PNG.sync.read(buf), height };
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
for (const width of widths) for (const route of routes) {
  const name = (route === '/' ? 'home' : route.slice(1).replace(/\//g, '__')) + '_' + width;
  const a = await shot(browser, ref, route, width), b = await shot(browser, cur, route, width);
  const W = Math.min(a.png.width, b.png.width), H = Math.min(a.png.height, b.png.height);
  const crop = (p) => { const o = new PNG({ width: W, height: H }); PNG.bitblt(p, o, 0, 0, W, H, 0, 0); return o; };
  const A = crop(a.png), B = crop(b.png), D = new PNG({ width: W, height: H });
  const diff = pixelmatch(A.data, B.data, D.data, W, H, { threshold: 0.15, includeAA: false });
  const pct = (100 * diff) / (W * H);
  const r = { route, width, refHeight: a.height, newHeight: b.height, heightDelta: b.height - a.height, diffPixels: diff, diffPercent: +pct.toFixed(3) };
  results.push(r);
  if (pct > 0.5 || r.heightDelta !== 0) {
    fs.writeFileSync(path.join(out, name + '_ref.png'), PNG.sync.write(a.png));
    fs.writeFileSync(path.join(out, name + '_new.png'), PNG.sync.write(b.png));
    fs.writeFileSync(path.join(out, name + '_diff.png'), PNG.sync.write(D));
  }
  console.log(`${String(width).padStart(4)} ${route.padEnd(58)} height ${a.height} -> ${b.height} (${r.heightDelta >= 0 ? '+' : ''}${r.heightDelta})  diff ${r.diffPercent}%`);
}
await browser.close();
fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(results, null, 1));
