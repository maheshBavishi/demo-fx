// Lists every visible background-ish layer of a page's hero: the hero's own background/pseudo-elements and each child or
// descendant that paints a background, gradient, canvas or blurred glow. Usage: node hero-layers.mjs <base> <path> <heroClassPart>
import { chromium } from '@playwright/test';
const [base, route, part] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto(base + route, { waitUntil: 'load' }); await page.waitForTimeout(3000);
console.log(JSON.stringify(await page.evaluate((part) => {
  const hero = document.querySelector(`[class*="${part}"]`);
  const name = (e) => String(e.className.baseVal ?? e.className).replace(/[A-Za-z]+-module-scss-module__\w+?__/g, '.').slice(0, 60) || e.tagName;
  const out = [];
  const pseudo = (e, p) => { const c = getComputedStyle(e, p); if (c.content === 'none' || c.display === 'none') return; if (c.backgroundImage !== 'none' || c.backgroundColor !== 'rgba(0, 0, 0, 0)') out.push({ el: name(e) + p, bg: c.backgroundImage.slice(0, 90), color: c.backgroundColor }); };
  pseudo(hero, '::before'); pseudo(hero, '::after');
  const hc = getComputedStyle(hero); out.push({ el: 'HERO', bg: hc.backgroundImage.slice(0, 90), color: hc.backgroundColor });
  for (const e of hero.querySelectorAll('*')) {
    const c = getComputedStyle(e), r = e.getBoundingClientRect();
    if (c.display === 'none' || r.width < 60 || r.height < 60) continue;
    const paints = e.tagName === 'CANVAS' || c.backgroundImage !== 'none' || (c.backgroundColor !== 'rgba(0, 0, 0, 0)' && c.filter.includes('blur')) || (c.filter.includes('blur') && c.backgroundColor !== 'rgba(0, 0, 0, 0)');
    if (!paints) continue;
    if (e.closest('a, button, [class*="loatingBadge"], [class*="fx-blog-tag"]')) continue;
    out.push({ el: name(e), tag: e.tagName, box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], bg: c.backgroundImage.slice(0, 90), color: c.backgroundColor, filter: c.filter, opacity: c.opacity });
  }
  return out;
}, part), null, 1));
await browser.close();
