// Shows a candidate Contact background on the REAL contact page (127.0.0.1:4173) by answering every request for
// /fx-bg/contact/contact-bg-* with the candidate PNG. Writes <out>-laptop.png (1536x864) and <out>-phone.png (390x844).
// Usage: node scripts/_cand/insitu.mjs <candidate.png> <outPrefix>
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [cand, out] = process.argv.slice(2);
const body = fs.readFileSync(cand);
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (const [name, opt] of [['laptop', { viewport: { width: 1536, height: 864 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const ctx = await browser.newContext(opt);
  await ctx.route(/\/fx-bg\/contact\/contact-bg-/, (r) => r.fulfill({ status: 200, contentType: 'image/png', body, headers: { 'cache-control': 'no-store' } }));
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4173/contact', { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(5500);
  await page.screenshot({ path: `${out}-${name}.png` });
  await ctx.close();
}
await browser.close(); console.log('wrote', out + '-laptop.png', out + '-phone.png');
