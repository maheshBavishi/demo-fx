import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const ctx = await browser.newContext({ viewport: { width: 1536, height: 864 } });
await ctx.addInitScript(() => { window.__probe = location.href; });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'commit' });
await page.waitForTimeout(9000);
for (const f of page.frames()) { let p; try { p = await f.evaluate(() => [window.__probe, !!window.__fxm]); } catch (e) { p = String(e).slice(0, 100); } console.log(f.url(), p); }
await browser.close();
