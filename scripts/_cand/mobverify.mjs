import { chromium } from '@playwright/test';
const out = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
for (const p of ['', 'forex', 'contact']) {
  await page.goto('http://127.0.0.1:4173/' + p, { waitUntil: 'load' }); await page.waitForTimeout(3500);
  const st = () => page.evaluate(() => ({ htmlOverflow: getComputedStyle(document.documentElement).overflow, drawer: !!document.querySelector('header [class*="__mobileDrawer"]'), y: Math.round(scrollY) }));
  const closed = await st();
  await page.mouse.wheel(0, 600); await page.waitForTimeout(500); const scrolledClosed = (await st()).y;
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(400);
  await page.click('header [class*="__hamburgerBtn"]'); await page.waitForTimeout(900);
  const open = await st(); const bg = await page.evaluate(() => { const d = document.querySelector('header [class*="__mobileDrawer"]'); return d ? getComputedStyle(d).backgroundColor : null; });
  if (p === '') await page.screenshot({ path: `${out}/mob-menu-open.png` });
  await page.click('header [class*="__hamburgerBtn"]'); await page.waitForTimeout(900);
  const after = await st(); await page.mouse.wheel(0, 600); await page.waitForTimeout(500); const scrolledAfter = (await st()).y;
  console.log((p || 'home').padEnd(8), JSON.stringify({ closed, scrolledClosed, open, drawerBg: bg, after, scrolledAfter }));
}
await page.goto('http://127.0.0.1:4173/forex', { waitUntil: 'load' }); await page.waitForTimeout(3000);
const t = await page.$('[class*="instrumentsPricing"][class*="__table"]'); if (t) { await t.scrollIntoViewIfNeeded(); await page.waitForTimeout(1500); await t.screenshot({ path: `${out}/mob-forex-table.png` }); }
await page.goto('http://127.0.0.1:4173/account-type', { waitUntil: 'load' }); await page.waitForTimeout(3000);
const t2 = await page.$('[class*="flexibleFunding"][class*="__table"]'); if (t2) { await t2.scrollIntoViewIfNeeded(); await page.waitForTimeout(1500); await t2.screenshot({ path: `${out}/mob-funding-table.png` }); }
console.log('errors', errs.length ? errs.slice(0, 3) : 'none');
await browser.close();
