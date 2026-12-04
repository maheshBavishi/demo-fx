import { chromium } from '@playwright/test';
const OUT = 'C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-blog/';
const browser = await chromium.launch({ channel: 'chrome' });
for (const [W, H] of [[360, 780], [390, 844], [430, 932], [768, 1024]]) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  for (const p of ['/blog', '/blog/mt5-vs-ctrader-choosing-trading-terminal']) {
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:4173' + p, { waitUntil: 'load' }); await page.waitForTimeout(3500);
    if (p !== '/blog') { await page.evaluate(() => scrollTo(0, 1500)); await page.waitForTimeout(600); await page.evaluate(() => scrollTo(0, 1300)); await page.waitForTimeout(800); }
    const btn = page.locator('button[class*="hamburgerBtn"]');
    const hb = await btn.boundingBox();
    await btn.tap(); await page.waitForTimeout(900);
    const slug = (p === '/blog' ? 'index' : 'mt5') + '-' + W;
    await page.screenshot({ path: `${OUT}menu-${slug}-open.png` });
    const info = await page.evaluate(() => {
      const d = [...document.querySelectorAll('[class*="mobile"],[class*="drawer"],[class*="Menu"],nav')].filter((e) => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width > 200 && b.height > 200 && cs.visibility !== 'hidden' && cs.display !== 'none'; }).map((e) => { const b = e.getBoundingClientRect(); return `${e.tagName}.${(e.getAttribute('class') || '').slice(0, 90)} ${Math.round(b.left)},${Math.round(b.top)} ${Math.round(b.width)}x${Math.round(b.height)} sh${e.scrollHeight} ov${getComputedStyle(e).overflowY}`; });
      return { d, bodyOverflow: getComputedStyle(document.body).overflow, htmlOverflow: getComputedStyle(document.documentElement).overflow, sw: document.documentElement.scrollWidth };
    });
    // try sub menu "Markets"
    const mk = page.locator('text=Markets').filter({ visible: true }).first();
    let sub = 'none';
    if (await mk.count()) { try { await mk.tap({ timeout: 2000 }); await page.waitForTimeout(700); await page.screenshot({ path: `${OUT}menu-${slug}-markets.png` }); sub = 'tapped'; } catch (e) { sub = 'err ' + e.message.slice(0, 60); } }
    // close
    const closeBtn = page.locator('button[class*="hamburgerBtn"], button[aria-label*="lose"]').filter({ visible: true }).first();
    let closed = 'n/a';
    try { await closeBtn.tap({ timeout: 2000 }); await page.waitForTimeout(900); closed = 'tapped'; } catch (e) { closed = 'err ' + e.message.slice(0, 80); }
    await page.screenshot({ path: `${OUT}menu-${slug}-closed.png` });
    const after = await page.evaluate(() => ({ bodyOverflow: getComputedStyle(document.body).overflow, y: scrollY }));
    console.log(slug, JSON.stringify({ hb, info, sub, closed, after }));
    await page.close();
  }
  await ctx.close();
}
await browser.close();
