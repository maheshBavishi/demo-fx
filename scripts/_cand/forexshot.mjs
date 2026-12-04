import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const ctx = await browser.newContext({ viewport: { width: 1536, height: 864 } }); const page = await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('http://127.0.0.1:4173/forex', { waitUntil: 'load' }); await page.waitForTimeout(7000);
await page.screenshot({ path: process.argv[2] }); console.log('errors:', errs.length ? errs : 'none'); await browser.close();
