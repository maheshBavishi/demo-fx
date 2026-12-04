// Screenshots of 4173 pages (first screen + full page) on desktop and phone, after the page has settled.
// Usage: node scripts/perf/page-shots.mjs <base> <outDir> "/blog,/introducing-broker" [full]
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [base, out, list = '/blog', full] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (const [name, opt] of [['desk', { viewport: { width: 1440, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const ctx = await browser.newContext(opt); const page = await ctx.newPage();
  for (const p of list.split(',')) {
    await page.goto(base + p, { waitUntil: 'load' }); await page.waitForTimeout(3500);
    const tag = (p.replace(/\//g, '_') || '_home');
    await page.screenshot({ path: `${out}/${name}${tag}.png` });
    if (full) {
      // scroll through so lazy blocks appear, then a full-page shot
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += 700) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(250); }
      await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(600);
      await page.screenshot({ path: `${out}/${name}${tag}-full.png`, fullPage: true });
    }
  }
  await ctx.close();
}
await browser.close();
console.log('done');
