import { chromium } from '@playwright/test';
const OUT = 'C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/cbstress/';
const BASE = 'http://127.0.0.1:4173';
const INIT = () => {
  const orig = window.requestAnimationFrame.bind(window);
  window.__cbRaf = 0;
  window.requestAnimationFrame = function (cb) {
    if ((new Error().stack || '').indexOf('fxlyf-click-burst') >= 0) window.__cbRaf++;
    return orig(cb);
  };
};
const out = {};
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const cnt = (p) => p.evaluate(() => window.__cbRaf);
// desktop
{
  const ctx = await browser.newContext({ viewport: { width: 1536, height: 864 } });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'load' }); await page.waitForTimeout(2000);
  const link = page.locator('header a[href="/company"]').first();
  const b0 = await cnt(page);
  await link.click();
  await page.waitForURL('**/company', { timeout: 8000 }).catch(() => {});
  out.navLink = { url: page.url(), burstFiredBeforeNav: null };
  // contact typing
  await page.goto(BASE + '/contact', { waitUntil: 'load' }); await page.waitForTimeout(2000);
  const c0 = await cnt(page);
  await page.click('#name'); await page.keyboard.type('Test User', { delay: 30 });
  await page.click('#email'); await page.keyboard.type('a@b.co', { delay: 30 });
  const ta = await page.$('textarea'); if (ta) { await ta.click(); await page.keyboard.type('hello there', { delay: 30 }); }
  await page.waitForTimeout(300);
  const c1 = await cnt(page);
  await page.mouse.click(700, 120); await page.waitForTimeout(80);
  const c2 = await cnt(page);
  await page.screenshot({ path: OUT + 'desk-burst.png' });
  out.desktopContact = { rafDuringTyping: c1 - c0, rafAfterPlainClick: c2 - c1 };
  // button under canvas still clickable
  const btnOk = await page.evaluate(() => { const cv = document.querySelector('canvas.fx-click-burst'); const r = document.elementFromPoint(700, 120); return { canvasPE: cv && getComputedStyle(cv).pointerEvents, topEl: r && r.tagName + '.' + (r.className || '').toString().slice(0, 40) }; });
  out.desktopHit = btnOk;
  await ctx.close();
}
// phone
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  await page.goto(BASE + '/company', { waitUntil: 'load' }); await page.waitForTimeout(2500);
  const cdp = await ctx.newCDPSession(page);
  const s0 = await cnt(page); const y0 = await page.evaluate(() => scrollY);
  const tp = (x, y) => [{ x, y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(200, 650) });
  for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(200, 650 - i * 30) }); await page.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(600);
  const s1 = await cnt(page); const y1 = await page.evaluate(() => scrollY);
  // small slow drag (5px) - should still count as tap? and a long press
  await page.touchscreen.tap(195, 420); await page.waitForTimeout(100);
  const s2 = await cnt(page);
  await page.screenshot({ path: OUT + 'phone-tap.png' });
  await page.waitForTimeout(1500);
  // horizontal swipe
  const s3 = await cnt(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(320, 500) });
  for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(320 - i * 25, 505) }); await page.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(600);
  const s4 = await cnt(page);
  out.phone = { swipeVertical: { scrolledPx: y1 - y0, rafCalls: s1 - s0 }, tap: { rafCalls: s2 - s1 }, swipeHorizontal: { rafCalls: s4 - s3 } };
  const cv = await page.evaluate(() => { const c = document.querySelector('canvas.fx-click-burst'); return c && { w: c.width, h: c.height, cssW: c.clientWidth, cssH: c.clientHeight, dpr: devicePixelRatio, innerH: innerHeight }; });
  out.phoneCanvas = cv;
  // phone contact typing
  await page.goto(BASE + '/contact', { waitUntil: 'load' }); await page.waitForTimeout(2000);
  const t0 = await cnt(page);
  await page.tap('#name'); await page.keyboard.type('abc'); await page.tap('#email'); await page.keyboard.type('a@b.c');
  await page.waitForTimeout(300);
  out.phoneContact = { rafDuringTyping: (await cnt(page)) - t0 };
  // phone nav link via tap (menu may be hidden; try footer link)
  const fl = page.locator('footer a[href="/company"]').first();
  await fl.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
  await fl.tap(); await page.waitForURL('**/company', { timeout: 8000 }).catch(() => {});
  out.phoneNav = page.url();
  await ctx.close();
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
