// Computed styles of section parts, found by their text. Usage: node section-styles.mjs <base> <path> "<text1>|<text2>|..."
// For each text: the element whose own text matches, its card (closest element with a border-radius >= 12 px) and the
// card's other parts (first svg box, small numbers, dividers, footer row).
import { chromium } from '@playwright/test';
const [base, route, texts] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto(base + route, { waitUntil: 'load' }); await page.waitForTimeout(2000);
const h = await page.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < h; y += 800) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(150); }
const out = await page.evaluate((list) => {
  const S = (el) => { if (!el) return null; const c = getComputedStyle(el), r = el.getBoundingClientRect();
    return { tag: el.tagName, cls: String(el.className.baseVal ?? el.className).replace(/[A-Za-z0-9]+-module-scss-module__\w+?__/g, '.').slice(0, 70), text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 50),
      w: Math.round(r.width), h: Math.round(r.height), font: `${c.fontWeight} ${c.fontSize}/${c.lineHeight} ${c.fontFamily.split(',')[0]}`, ls: c.letterSpacing, tt: c.textTransform, ta: c.textAlign,
      color: c.color, bg: c.backgroundColor, bgi: c.backgroundImage.slice(0, 120), border: `${c.borderTopWidth} ${c.borderTopColor}`, radius: c.borderRadius, pad: c.padding, margin: c.margin, gap: c.gap, shadow: c.boxShadow.slice(0, 100), display: c.display, ai: c.alignItems, jc: c.justifyContent }; };
  const res = {};
  for (const t of list) {
    const el = [...document.querySelectorAll('body *')].find((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === t));
    if (!el) { res[t] = null; continue; }
    let card = el; while (card && card !== document.body) { const c = getComputedStyle(card); if (parseFloat(c.borderTopLeftRadius) >= 12 && (c.borderTopWidth !== '0px' || c.backgroundColor !== 'rgba(0, 0, 0, 0)')) break; card = card.parentElement; }
    const parts = card && card !== document.body ? [...card.querySelectorAll('*')].filter((e) => e.children.length === 0 || e.tagName === 'svg').slice(0, 14).map(S) : [];
    res[t] = { el: S(el), parent: S(el.parentElement), card: card !== document.body ? S(card) : null, cardParent: card && card !== document.body ? S(card.parentElement) : null, parts };
  }
  return res;
}, texts.split('|'));
console.log(JSON.stringify(out, null, 0));
await browser.close();
