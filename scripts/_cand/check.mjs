import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const ctx = await browser.newContext({ viewport: { width: 1536, height: 864 } }); const page = await ctx.newPage();
await page.goto('http://127.0.0.1:4173/contact', { waitUntil: 'load' }); await page.waitForTimeout(6000);
await page.screenshot({ path: process.argv[2] });
const r = await page.evaluate(() => new Promise((res) => { const t = []; let last = performance.now(), n = 0;
  const f = (now) => { t.push(now - last); last = now; if (++n < 240) requestAnimationFrame(f); else { t.sort((a, b) => a - b); res({ median: t[120].toFixed(1), max: t[239].toFixed(1), img: document.querySelector('.cnt img')?.currentSrc }); } };
  requestAnimationFrame(f); }));
console.log(JSON.stringify(r)); await browser.close();
