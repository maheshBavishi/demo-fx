import { chromium } from '@playwright/test';
const out = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (const [name, opt] of [['1536', { viewport: { width: 1536, height: 864 } }], ['1920', { viewport: { width: 1920, height: 1080 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const ctx = await browser.newContext(opt); const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('http://127.0.0.1:4173/company', { waitUntil: 'load' }); await page.waitForTimeout(3000);
  await page.evaluate(() => document.querySelector('footer').scrollIntoView({ block: 'end' })); await page.waitForTimeout(4000);
  const r = await page.evaluate(() => new Promise((res) => { const t = []; let l = performance.now(), n = 0;
    const f = (x) => { t.push(x - l); l = x; if (++n < 240) requestAnimationFrame(f); else { t.sort((a, b) => a - b);
      const w = document.querySelector('.fxlyf-footer-fx'); res({ fx: !!w, live: w?.classList.contains('is-live'), p50: t[120].toFixed(1), p95: t[228].toFixed(1), over25: t.filter((v) => v > 25).length, footerH: document.querySelector('footer').offsetHeight }); } };
    requestAnimationFrame(f); }));
  const f = await page.$('footer');
  if (name === 'phone') { const sy = await page.evaluate(() => scrollY); const b0 = await f.boundingBox(); const b = { ...b0, y: b0.y + sy }; await page.screenshot({ path: `${out}/footer-${name}-top.png`, clip: { x: 0, y: b.y, width: 390, height: 520 }, fullPage: true }); await page.screenshot({ path: `${out}/footer-${name}-bottom.png`, clip: { x: 0, y: b.y + b.height - 520, width: 390, height: 520 }, fullPage: true }); }
  else await f.screenshot({ path: `${out}/footer-${name}.png` });
  console.log(name, JSON.stringify(r), 'errors', errs.length ? errs.slice(0, 2) : 'none');
  await ctx.close();
}
await browser.close();
