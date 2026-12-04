// Like insitu.mjs, but a single 1920x1080 laptop screenshot. Writes <out>.png
// Usage: node scripts/_cand/insitu1920.mjs <candidate.png> <outFile.png>
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [cand, out] = process.argv.slice(2);
const body = fs.readFileSync(cand);
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
await ctx.route(/\/fx-bg\/contact\/contact-bg-/, (r) => r.fulfill({ status: 200, contentType: 'image/png', body, headers: { 'cache-control': 'no-store' } }));
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:4173/contact', { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(5500);
await page.screenshot({ path: out });
await ctx.close();
await browser.close(); console.log('wrote', out);
