import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const page = await (await browser.newContext({ viewport: { width: 1536, height: 864 } })).newPage();
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' }); await page.waitForTimeout(4000);
for (const sel of ['[class*="whyFxlyf"] [class$="__card"]', '[class*="oneEcosystem"] [class*="__card "]', '[class*="stepsSection"] [class*="__whiteCard"]', '[class*="eightPowerful"] [class*="__card"]', '[class*="__accordionItem"]', '[class*="__marqueeTrack"] [class*="__card"]']) {
  const el = page.locator(sel).first(); if (!(await el.count())) { console.log('none', sel); continue; }
  await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(2200);
  const before = await el.evaluate(e => { const c = getComputedStyle(e); return { tr: c.transitionProperty.slice(0, 120) + ' | ' + c.transitionDuration.slice(0, 60) + ' | ' + c.transitionTimingFunction.slice(0, 90), attrs: [...e.attributes].map(a => a.name).filter(n => n.startsWith('data')).join(','), style: (e.getAttribute('style') || '').slice(0, 80), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height) }; });
  const box = await el.boundingBox(); await page.mouse.move(5, 5);
  await page.evaluate(() => { window.__d = []; let l = performance.now(); const t0 = l; (function f(t) { window.__d.push(t - l); l = t; if (t - t0 < 900) requestAnimationFrame(f); })(l); });
  await page.mouse.move(box.x + box.width / 2, box.y + Math.min(box.height / 2, 200));
  const samples = await el.evaluate(async e => { const s = []; const t0 = performance.now(); while (performance.now() - t0 < 1300) { s.push([Math.round(performance.now() - t0), getComputedStyle(e).transform.slice(0, 40)]); await new Promise(r => setTimeout(r, 100)); } return s; });
  const d = await page.evaluate(() => window.__d.slice(1));
  console.log(sel, JSON.stringify(before), '\n  hover-transform', JSON.stringify(samples.filter((_, i) => i % 2 === 0)), '\n  frames max', Math.max(...d).toFixed(0), '>20:', d.filter(x => x > 20).length, '/', d.length);
}
await browser.close();
