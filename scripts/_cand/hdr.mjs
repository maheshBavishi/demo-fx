import { chromium } from '@playwright/test';
const out = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (const [name, opt] of [['laptop', { viewport: { width: 1536, height: 864 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const ctx = await browser.newContext(opt); const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4173/forex', { waitUntil: 'load' }); await page.waitForTimeout(3000);
  await page.mouse.wheel(0, 1400); await page.waitForTimeout(700); await page.mouse.wheel(0, -300); await page.waitForTimeout(1200);
  const bg = await page.evaluate(() => { const e = document.querySelector('header [class*="__headerAlignment"]'); const c = getComputedStyle(e); return [c.backgroundColor, c.backdropFilter, document.querySelector('header').className.match(/scrolled|darkCapsule/g)]; });
  console.log(name, JSON.stringify(bg));
  await page.screenshot({ path: `${out}/hdr-${name}.png`, clip: { x: 0, y: 0, width: opt.viewport.width, height: 110 } });
  await ctx.close();
}
await browser.close();
