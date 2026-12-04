// The five hero parts (badge, headline, subtext, CTA buttons, stats row) of a 4173 page, desktop + phone, with the
// styles that decide their look. Usage: node hero-parts.mjs <base> <path> [<path> ...]  -> JSON lines
import { chromium } from '@playwright/test';
const [base, ...routes] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
for (const [dev, opt] of [['desk', { viewport: { width: 1440, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const page = await (await browser.newContext(opt)).newPage();
  for (const route of routes) {
    await page.goto(base + route, { waitUntil: 'load' }); await page.waitForTimeout(2500);
    const r = await page.evaluate(() => {
      const hero = document.querySelector('main section, section');
      const S = (el, extra) => { if (!el) return null; const c = getComputedStyle(el), b = el.getBoundingClientRect();
        const o = { text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 34), x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height),
          font: `${c.fontWeight} ${c.fontSize}/${c.lineHeight} ${c.fontFamily.split(',')[0].replace(/"/g, '')}`, ls: c.letterSpacing, tt: c.textTransform, color: c.color,
          bg: c.backgroundColor, bgi: c.backgroundImage === 'none' ? '' : c.backgroundImage.slice(0, 70), border: `${c.borderTopWidth} ${c.borderTopColor}`, radius: c.borderRadius, pad: c.padding, margin: c.margin, shadow: c.boxShadow === 'none' ? '' : c.boxShadow.slice(0, 70) };
        if (extra) Object.assign(o, extra(el, c)); return o; };
      const h1 = hero.querySelector('h1');
      const badge = [...hero.querySelectorAll('div, span')].find((e) => { const c = getComputedStyle(e); return parseFloat(c.borderTopLeftRadius) > 40 && e.getBoundingClientRect().top < h1.getBoundingClientRect().top && e.textContent.trim().length > 4 && e.getBoundingClientRect().width < 700; });
      const badgeText = badge && [...badge.querySelectorAll('span')].reverse().find((s) => s.textContent.trim().length > 4);
      const dot = badge && [...badge.querySelectorAll('span')].find((s) => s.getBoundingClientRect().width < 14 && s.getBoundingClientRect().width > 0);
      const accent = h1.querySelector('span');
      const p = [...hero.querySelectorAll('p')].find((e) => e.getBoundingClientRect().top > h1.getBoundingClientRect().bottom - 5);
      const btns = [...hero.querySelectorAll('a, button')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 80 && b.height > 25 && !e.closest('header'); }).slice(0, 2);
      const statsBox = [...hero.querySelectorAll('[class*="stat"], .fx-blog-stats')].find((e) => /stat(s|Strip|sRow|Row)|fx-blog-stats/i.test(String(e.className)) && e.children.length >= 2);
      const item = statsBox && statsBox.children[0];
      const leaves = item ? [...item.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent.trim()) : [];
      return { badge: S(badge), badgeText: S(badgeText), dot: S(dot), h1: S(h1, (e, c) => ({ lines: Math.round(e.getBoundingClientRect().height / parseFloat(c.lineHeight)) })), accent: S(accent),
        p: S(p, (e, c) => ({ maxW: c.maxWidth })), btn1: S(btns[0]), btn2: S(btns[1]), btnGap: btns[1] ? Math.round(btns[1].getBoundingClientRect().left - btns[0].getBoundingClientRect().right) + '/' + Math.round(btns[1].getBoundingClientRect().top - btns[0].getBoundingClientRect().bottom) : null,
        stats: S(statsBox, (e, c) => ({ display: c.display, cols: c.gridTemplateColumns, gap: c.gap, n: e.children.length })), statItem: S(item, (e, c) => ({ display: c.display, dir: c.flexDirection, gap: c.gap })),
        statValue: S(leaves[0]), statUnit: leaves.length > 2 ? S(leaves[1]) : null, statLabel: S(leaves[leaves.length - 1]) };
    });
    console.log(JSON.stringify({ dev, route, ...r }));
  }
}
await browser.close();
