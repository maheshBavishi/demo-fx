// Footer at the reference width (1643): screenshot (for alignment) + boxes of every visible text/control element.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const out = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome' });
const page = await (await browser.newContext({ viewport: { width: 1643, height: 957 } })).newPage();
await page.goto('http://127.0.0.1:4173/company', { waitUntil: 'load' }); await page.waitForTimeout(2500);
await page.evaluate(() => { document.querySelector('footer').scrollIntoView({ block: 'start' }); const s = document.createElement('style'); s.textContent = '.fxlyf-footer-fx{display:none!important}'; document.head.appendChild(s); });
await page.waitForTimeout(1500);
const f = await page.$('footer');
await f.screenshot({ path: `${out}/live-footer-1643.png` });
const rects = await page.evaluate(() => {
  const ft = document.querySelector('footer'), fb = ft.getBoundingClientRect(), out = [];
  for (const e of ft.querySelectorAll('*')) {
    if (e.children.length && !/^(A|BUTTON|INPUT|SVG|svg|IMG|LABEL)$/.test(e.tagName) && !(e.className + '').match(/__(divider|socialBtn|inputWrap|submitBtn|accentBar|checkbox)/)) continue;
    const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') continue;
    const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 1) continue;
    out.push([Math.round(b.left - fb.left), Math.round(b.top - fb.top), Math.round(b.width), Math.round(b.height), (e.className + '').replace(/footer-module-scss-module__BKh3Zq__/g, '').slice(0, 24) || e.tagName]);
  }
  return { w: Math.round(fb.width), h: Math.round(fb.height), rects: out };
});
fs.writeFileSync(`${out}/footer-rects.json`, JSON.stringify(rects));
console.log('footer', rects.w, 'x', rects.h, 'rects', rects.rects.length, JSON.stringify(rects.rects.slice(0, 6)));
await browser.close();
