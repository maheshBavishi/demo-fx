import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto(process.argv[2] + '/blog', { waitUntil: 'load' }); await page.waitForTimeout(2000);
console.log(JSON.stringify(await page.evaluate(() => {
  const q = (s) => document.querySelector(`[class*="blogHero-module-scss-module__TTXdiG__${s}"]`);
  const box = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), display: c.display, cols: c.gridTemplateColumns, gap: c.gap, ai: c.alignItems, pad: c.padding }; };
  return { hero: box(q('blogBanner')), grid: box(q('grid')), content: box(q('contentCol')), imageCol: box(q('imageCol')), wrap: box(q('imageWrapper')), img: box(q('heroImg')), glow: box(q('ambientGlow')), glowBg: getComputedStyle(q('ambientGlow')).backgroundImage.slice(0, 80), stats: box(document.querySelector('.fx-blog-stats')) };
})));
await browser.close();
