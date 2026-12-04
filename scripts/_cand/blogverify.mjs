import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (const [name, opt] of [['laptop', { viewport: { width: 1536, height: 864 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const ctx = await browser.newContext(opt); const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.addInitScript(() => {
    window.__log = []; const t0 = performance.now();
    const tick = () => {
      const q = (s) => { const e = document.querySelector(s); return e ? +getComputedStyle(e).opacity : -1; };
      window.__log.push([Math.round(performance.now() - t0), q('[class*="blogHero"][class*="__title"]'), q('.fx-blog-actions'), q('.fx-blog-tag'),
        [...document.querySelectorAll('.fx-blog-stat__value')].map((v) => v.textContent).join('|')]);
      if (performance.now() - t0 < 4000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.goto('http://127.0.0.1:4173/blog', { waitUntil: 'load' }); await page.waitForTimeout(4500);
  const log = await page.evaluate(() => window.__log);
  const firstVis = (i) => { const r = log.find((x) => x[i] > 0.05); return r ? r[0] : null; };
  const statsSeen = [...new Set(log.map((x) => x[4]).filter(Boolean))];
  const order = { title: firstVis(1), buttons: firstVis(2), tags: firstVis(3) };
  let lift = null;
  const card = await page.$('[class*="blogList"][class*="__blogCard"]');
  if (card) {
    await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
    if (name === 'laptop') { const b = await card.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(800); lift = await card.evaluate((e) => getComputedStyle(e).translate); await page.mouse.move(5, 5); }
  }
  const btns = await page.$$('[class*="blogList"][class*="__categoryBtn"]'); let filt = null;
  if (btns.length > 1) {
    await btns[1].scrollIntoViewIfNeeded(); await btns[1].click(); await page.waitForTimeout(1500);
    filt = await page.evaluate(() => [...document.querySelectorAll('[class*="blogList"][class*="__blogCard"]')].filter((e) => +getComputedStyle(e).opacity > .9).length);
    await btns[0].click(); await page.waitForTimeout(1500);
  }
  const all = await page.evaluate(() => [...document.querySelectorAll('[class*="blogList"][class*="__blogCard"],[class*="blogList"][class*="__leadCard"],[class*="blogList"][class*="__subCard"]')].filter((e) => +getComputedStyle(e).opacity > .9).length);
  console.log(name, JSON.stringify({ order, statsSeen: statsSeen.slice(0, 6), statsVariants: statsSeen.length, hoverTranslate: lift, cardsAfterFilter: filt, cardsBackOnAll: all, errors: errs.length ? errs.slice(0, 2) : 'none' }));
  await ctx.close();
}
await browser.close();
