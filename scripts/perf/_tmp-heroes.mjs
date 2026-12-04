import { chromium } from '@playwright/test';
const [out] = process.argv.slice(2);
const pages = ['', 'forex', 'metals', 'indices', 'commodities', 'stock', 'crypto', 'account-type', 'introducing-broker', 'company', 'blog', 'contact'];
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const ctx = await browser.newContext({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
for (const p of pages) {
  try { await page.goto('http://127.0.0.1:4173/' + p, { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(6000);
    await page.screenshot({ path: `${out}/${p || 'home'}.png` }); console.log('ok', p || 'home'); } catch (e) { console.log('fail', p, e.message.slice(0, 80)); }
}
await browser.close();
