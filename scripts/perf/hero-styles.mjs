// Computed styles of the hero parts (badge, h1, text, buttons, stats, glass tags) of a 4173 page, desktop + phone.
// Usage: node scripts/perf/hero-styles.mjs <base> <path>
import { chromium } from '@playwright/test';
const [base, route] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
for (const [name, opt] of [['desk', { viewport: { width: 1440, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true }]]) {
  const page = await (await browser.newContext(opt)).newPage();
  await page.goto(base + route, { waitUntil: 'load' }); await page.waitForTimeout(2500);
  const out = await page.evaluate(() => {
    const hero = document.querySelector('main section, section');
    const pick = (el) => { if (!el) return null; const c = getComputedStyle(el), r = el.getBoundingClientRect();
      return { tag: el.tagName, cls: (el.className.baseVal ?? el.className).toString().replace(/[A-Za-z]+-module-scss-module__\w+__/g, '.').slice(0, 60), text: el.textContent.trim().slice(0, 40),
        box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
        font: `${c.fontWeight} ${c.fontSize}/${c.lineHeight} ${c.fontFamily.split(',')[0]}`, ls: c.letterSpacing, tt: c.textTransform, color: c.color, bg: c.backgroundColor, bgi: c.backgroundImage.slice(0, 60),
        border: `${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor}`, radius: c.borderRadius, pad: c.padding, margin: c.margin, gap: c.gap, shadow: c.boxShadow.slice(0, 90), bf: c.backdropFilter, display: c.display }; };
    const q = (s) => hero.querySelector(s);
    const all = (s) => [...hero.querySelectorAll(s)];
    return {
      hero: pick(hero), badge: pick(q('[class*="adge"]:not([class*="loating"])') || q('[class*="pill"]')), h1: pick(q('h1')), p: pick(q('h1 ~ p, p')),
      buttons: all('a, button').filter((e) => e.getBoundingClientRect().width > 60).slice(0, 2).map(pick),
      btnRow: pick((all('a, button')[0] || {}).parentElement),
      stats: pick(q('[class*="stat"]')), statItem: pick(q('[class*="statItem"], [class*="stat"] > div')),
      statNum: pick(q('[class*="statNumber"], [class*="statValue"], [class*="stat"] h3, [class*="stat"] strong')),
      statLabel: pick(q('[class*="statLabel"], [class*="stat"] p, [class*="stat"] span:last-child')),
      tag: pick(q('[class*="floatingBadge"], [class*="floatingCard"], [class*="card"]')),
      img: pick(q('img')), imgCol: pick((q('img') || {}).parentElement),
    };
  });
  console.log('=====', name, route); for (const [k, v] of Object.entries(out)) console.log(k, JSON.stringify(v));
}
await browser.close();
