import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const page = await (await browser.newContext({ viewport: { width: 1536, height: 864 } })).newPage();
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' }); await page.waitForTimeout(4000);
const q = s => `[class*="${s}"]`;
// Marquee
console.log('MARQUEE', JSON.stringify(await page.evaluate(async () => {
  const t = document.querySelector('[class*="__marqueeTrack"]'); t.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 800));
  const cs = getComputedStyle(t); const w = t.scrollWidth; const kids = t.children.length;
  return { w, kids, cardW: t.children[0]?.getBoundingClientRect().width, gap: cs.gap, pxPerSec: (w * 0.25 / 30).toFixed(1), anim: cs.animation, willChange: cs.willChange, maskParent: getComputedStyle(t.parentElement).maskImage || getComputedStyle(t.parentElement).webkitMaskImage, cardTransition: getComputedStyle(t.children[0]).transition.slice(0, 200) };
})));
// sections & their offsets
console.log('SECTIONS', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('section, footer')].map(e => ({ n: e.className.toString().split('__').pop().split(' ')[0], top: Math.round(e.getBoundingClientRect().top + scrollY), h: e.offsetHeight })))));
// FAQ: click item 2 and sample answerWrap height + style per frame
console.log('FAQ', JSON.stringify(await page.evaluate(async () => {
  const items = document.querySelectorAll('[class*="__accordionItem"]'); items[1].scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 1500));
  const row = items[1].querySelector('[class*="__questionRow"]');
  const samples = []; let last = performance.now(); const t0 = last;
  row.click();
  await new Promise(res => { function f(t) { const aw = [...document.querySelectorAll('[class*="__answerWrap"]')]; samples.push({ t: Math.round(t - t0), dt: +(t - last).toFixed(1), h: aw.map(a => Math.round(a.getBoundingClientRect().height)).join('/'), st: aw.map(a => a.getAttribute('style')).join(' | ').slice(0, 160), y0: Math.round(items[3].getBoundingClientRect().top) }); last = t; if (t - t0 < 900) requestAnimationFrame(f); else res(); } requestAnimationFrame(f); });
  return samples.filter((s, i) => i % 3 === 0 || s.dt > 20);
})));
// Laptop: sample transforms in poweredTrading while scrolling
console.log('LAPTOP', JSON.stringify(await page.evaluate(async () => {
  const sec = document.querySelector('[class*="poweredTrading"]'); const top = sec.getBoundingClientRect().top + scrollY;
  const els = [...sec.querySelectorAll('*')].filter(e => e.getAttribute('style') && /transform|opacity/.test(e.getAttribute('style')));
  const names = els.map(e => e.className.toString().split('__').pop());
  const out = [];
  for (let y = top - innerHeight; y < top + sec.offsetHeight; y += 150) { scrollTo(0, y); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); await new Promise(r => setTimeout(r, 60)); out.push({ y: Math.round(y - top), s: els.map(e => (e.style.transform || '') + ' o' + (e.style.opacity || '')).join(' ; ').slice(0, 300) }); }
  return { names, h: sec.offsetHeight, out };
})));
// all hover-ish transitions with 'all' or non-compositor props in sections below hero
console.log('TRANSITIONS', JSON.stringify(await page.evaluate(() => {
  const agg = {}; document.querySelectorAll('main section *').forEach(e => { const cs = getComputedStyle(e); if (cs.transitionDuration !== '0s' && cs.transitionProperty) { const k = e.className.toString().split(' ')[0].split('__').slice(-1)[0] + ' => ' + cs.transitionProperty.slice(0, 90) + ' | ' + cs.transitionDuration.slice(0, 40) + ' | ' + cs.transitionTimingFunction.slice(0, 80); agg[k] = (agg[k] || 0) + 1; } }); return agg;
}), null, 0));
await browser.close();
