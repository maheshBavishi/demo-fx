// "Click while the page is still loading": cold visit on a throttled phone (Slow 4G + 4x CPU, as first-screen.mjs);
// the header's primary action ("Open Live Account" opens the account dialog) is tapped as soon as it is painted, before
// the page's scripts are ready, then again normally. Reports whether the dialog opened, how long after the tap, and errors.
// Usage: node scripts/perf/early-click.mjs <baseUrl> [runs=3] [page=/]
// (Coarse: the open time is polled from Node. scripts/perf/menu-tap.mjs measures tap -> first frame with the open menu
// in the page, and checks the menu's state after hydration.)
import { chromium } from '@playwright/test';

const [base = 'http://127.0.0.1:3400', runsArg = '3', page0 = '/'] = process.argv.slice(2);
const SLOW_4G = { offline: false, latency: 150 * 3.75, downloadThroughput: (1638.4 * 0.9 * 1024) / 8, uploadThroughput: (750 * 0.9 * 1024) / 8 };
const browser = await chromium.launch({ channel: 'chrome' });
for (let r = 1; r <= +runsArg; r++) {
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 100)));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', SLOW_4G); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(base + page0, { waitUntil: 'commit' });
  // the mobile header shows the menu button; the drawer holds the CTA, so tap the menu button as the "primary action"
  // as soon as it is painted, then the CTA inside the opened drawer
  const menu = page.getByRole('button', { name: 'Toggle navigation menu' });
  await menu.waitFor({ state: 'visible', timeout: 30000 });
  const tTap = await page.evaluate(() => performance.now());
  const hydratedAtTap = await menu.evaluate((el) => Object.keys(el).some((k) => k.startsWith('__reactFiber')));
  await menu.tap();
  let opened = null;
  try { await page.locator('#fx-mobile-menu').waitFor({ state: 'visible', timeout: 15000 }); opened = Math.round((await page.evaluate(() => performance.now())) - tTap); } catch { /* not opened */ }
  let dialog = null;
  if (opened !== null) {
    await page.locator('#fx-mobile-menu').getByRole('button', { name: 'Open Live Account' }).tap();
    try { await page.getByRole('dialog').waitFor({ state: 'visible', timeout: 10000 }); dialog = true; } catch { dialog = false; }
  }
  const proto = await page.evaluate(() => performance.getEntriesByType('navigation')[0]?.nextHopProtocol);
  console.log(`r${r} ${proto} tap at ${Math.round(tTap)} ms (scripts ready: ${hydratedAtTap})  menu opened ${opened === null ? 'NO' : '+' + opened + ' ms'}  CTA dialog ${dialog}  errors ${errors.length ? errors.join(' | ') : 0}`);
  await ctx.close();
}
await browser.close();
