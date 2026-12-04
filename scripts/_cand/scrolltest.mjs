import { chromium } from '@playwright/test';
const pages = (process.argv[2] || ',company,forex').split(',');
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (const [name, opt] of [['laptop', { viewport: { width: 1536, height: 864 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const ctx = await browser.newContext(opt); const page = await ctx.newPage();
  for (const p of pages) {
    await page.goto('http://127.0.0.1:4173/' + p, { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(3000);
    await page.evaluate(() => { window.__ins = 0; window.__first = 0; new MutationObserver((r) => { for (const m of r) { if (m.attributeName === 'data-fx-in' && m.target.hasAttribute('data-fx-in')) window.__ins++; if (m.attributeName === 'data-fx-inview' && m.target.hasAttribute('data-fx-inview')) window.__first++; } }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['data-fx-in', 'data-fx-inview'] }); });
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    const pass = async (down) => { const s0 = await page.evaluate(() => [window.__ins, window.__first]);
      for (let y = down ? 0 : H; down ? y <= H : y >= 0; y += down ? 300 : -300) { await page.mouse.wheel(0, down ? 300 : -300); await page.waitForTimeout(120); }
      await page.waitForTimeout(1200); const s1 = await page.evaluate(() => [window.__ins, window.__first]); return [s1[0] - s0[0], s1[1] - s0[1]]; };
    const r = { d1: await pass(true), u1: await pass(false), d2: await pass(true), u2: await pass(false) };
    // anything left invisible in the final view?
    const stuck = await page.evaluate(() => [...document.querySelectorAll('[data-fx-out]')].filter((e) => { const b = e.getBoundingClientRect(); return b.bottom > innerHeight * .1 && b.top < innerHeight * .85 && b.height > 0; }).length);
    console.log(name, p || 'home', 'H', H, '[replays, firstEntrances] down1', r.d1, 'up1', r.u1, 'down2', r.d2, 'up2', r.u2, 'stuckInView', stuck);
  }
  await ctx.close();
}
await browser.close();
