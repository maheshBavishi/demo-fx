// Frozen-frame screenshot comparison of two servers (viewport only): animations paused at t=0, WebGL layers and the
// live candle labels hidden, every image decoded. Prints the share of differing device pixels (any channel > 24) and the
// hero element boxes, and writes a diff PNG per view. Usage: node scripts/perf/screenshot-compare.mjs <baseUrl> <candUrl> <outDir>
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [A, B, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const VIEWS = [[390, 844, 3, true], [1440, 900, 1, false]];
const PAGES = ['/forex', '/account-type', '/'];
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
async function shot(base, p, [w, h, dpr, mob]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: mob, hasTouch: mob, ignoreHTTPSErrors: true, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.goto(base + p, { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(2000);
  const info = await page.evaluate(async () => {
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
    const st = document.createElement('style'); st.textContent = '.fx-bg,.fx-candles-tag,.fx-candles-ma,.fx-candles-live,canvas{visibility:hidden!important}*{caret-color:transparent!important}'; document.head.appendChild(st);
    document.getAnimations().forEach((a) => { try { a.pause(); a.currentTime = 0; } catch { /* finished */ } });
    const box = (s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(','); };
    const src = (s) => document.querySelector(s)?.currentSrc?.split('/').pop() || null;
    return { h1: box('main h1'), globe: box('[class*="__forex3dImg"]'), globeSrc: src('[class*="__forex3dImg"]'), coin: box('[class*="__vector3dImg"]'), coinSrc: src('[class*="__vector3dImg"]'), menuBtn: box('[aria-label="Toggle navigation menu"]'), scrollH: document.documentElement.scrollHeight };
  });
  await page.waitForTimeout(300);
  const png = PNG.sync.read(await page.screenshot());
  await ctx.close();
  return { info, png };
}
for (const p of PAGES) for (const v of VIEWS) {
  const a = await shot(A, p, v), b = await shot(B, p, v);
  let diff = 0; const d = new PNG({ width: a.png.width, height: a.png.height });
  for (let i = 0; i < a.png.data.length; i += 4) {
    const m = Math.max(Math.abs(a.png.data[i] - b.png.data[i]), Math.abs(a.png.data[i + 1] - b.png.data[i + 1]), Math.abs(a.png.data[i + 2] - b.png.data[i + 2]));
    if (m > 24) { diff++; d.data[i] = 255; d.data[i + 3] = 255; } else { d.data[i + 3] = 0; }
  }
  const tag = `${p === '/' ? 'home' : p.slice(1)}_${v[0]}x${v[1]}`;
  fs.writeFileSync(`${out}/${tag}_diff.png`, PNG.sync.write(d));
  const same = JSON.stringify({ ...a.info, globeSrc: 0, coinSrc: 0 }) === JSON.stringify({ ...b.info, globeSrc: 0, coinSrc: 0 });
  console.log(`${tag.padEnd(24)} differing pixels ${(100 * diff / (a.png.data.length / 4)).toFixed(2)}%  boxes ${same ? 'identical' : 'DIFFER ' + JSON.stringify(a.info) + ' vs ' + JSON.stringify(b.info)}  src ${a.info.globeSrc || a.info.coinSrc || '-'} -> ${b.info.globeSrc || b.info.coinSrc || '-'}`);
}
await browser.close();
