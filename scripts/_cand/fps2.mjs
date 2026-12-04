import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (const [name, opt] of [['laptop', { viewport: { width: 1536, height: 864 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const ctx = await browser.newContext(opt); const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4173/contact', { waitUntil: 'load' }); await page.waitForTimeout(4000);
  if (name === 'phone') { await page.evaluate(() => scrollTo(0, 700)); await page.waitForTimeout(800); }
  const r = await page.evaluate(() => new Promise((res) => { const t = []; let l = performance.now(), n = 0; const f = (x) => { t.push(x - l); l = x; if (++n < 480) requestAnimationFrame(f); else { t.sort((a, b) => a - b); res({ median: t[240].toFixed(1), p95: t[456].toFixed(1), max: t[479].toFixed(1), parts: document.querySelectorAll('.cnt__art > *').length }); } }; requestAnimationFrame(f); }));
  console.log(name, JSON.stringify(r)); await ctx.close();
}
await browser.close();
