import { chromium } from '@playwright/test';
const vp = process.argv[2] === 'm' ? { width: 390, height: 844 } : { width: 1536, height: 864 };
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: vp.width < 500 ? 3 : 1.25, isMobile: vp.width < 500, hasTouch: vp.width < 500 });
const page = await ctx.newPage();
await page.addInitScript(() => {
  window.__cls = []; window.__loaf = [];
  new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__cls.push({ v: e.value, y: scrollY, src: (e.sources || []).map(s => s.node && (s.node.className || s.node.nodeName).toString().slice(0, 80)) }); })).observe({ type: 'layout-shift', buffered: true });
  try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__loaf.push({ d: Math.round(e.duration), y: scrollY, scripts: (e.scripts || []).map(s => (s.sourceURL || '').split('/').pop() + ':' + (s.sourceFunctionName || '') + ':' + Math.round(s.duration)) }))).observe({ type: 'long-animation-frame', buffered: true }); } catch (e) {}
});
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' });
await page.waitForTimeout(5000);
const sections = await page.evaluate(() => [...document.querySelectorAll('section, footer')].filter(e => e.offsetHeight > 200).map(e => ({ n: (e.className || e.tagName).toString().split('__').pop().split(' ')[0].slice(0, 30), top: Math.round(e.getBoundingClientRect().top + scrollY), h: e.offsetHeight })).filter((s, i, a) => a.findIndex(t => t.top === s.top) === i));
console.log('SECTIONS', JSON.stringify(sections));
const total = await page.evaluate(() => document.documentElement.scrollHeight);
// slow scroll: 4px per frame via rAF, record frame deltas per scroll bucket
const res = await page.evaluate(async ({ startY, total }) => {
  scrollTo(0, startY); await new Promise(r => setTimeout(r, 600));
  const frames = []; let last = performance.now(); let y = startY;
  await new Promise(res => { function f(t) { frames.push({ y: scrollY, dt: t - last }); last = t; y += 4; if (y >= total - innerHeight) return res(); scrollTo(0, y); requestAnimationFrame(f); } requestAnimationFrame(f); });
  return frames;
}, { startY: Math.round(vp.height * 0.6), total });
// bucket by section
const out = sections.map(s => { const fr = res.filter(f => f.y >= s.top - vp.height && f.y < s.top + s.h - vp.height * 0.3); const d = fr.map(f => f.dt).sort((a, b) => a - b); return { n: s.n, frames: d.length, p50: d[Math.floor(d.length / 2)]?.toFixed(1), p95: d[Math.floor(d.length * .95)]?.toFixed(1), max: d[d.length - 1]?.toFixed(1), over20: d.filter(x => x > 20).length, over34: d.filter(x => x > 34).length }; });
console.table(out);
const loaf = await page.evaluate(() => window.__loaf.filter(e => e.d > 50));
console.log('LOAF>50', JSON.stringify(loaf.slice(-30)));
const cls = await page.evaluate(() => window.__cls);
console.log('CLS', JSON.stringify(cls.slice(0, 30)));
const mq = await page.evaluate(()=>{const t=document.querySelector('[class*=__marqueeTrack]');return {w:t.scrollWidth,pps:(t.scrollWidth*.25/30).toFixed(1)}}); console.log('MARQ',JSON.stringify(mq));
// running animations census at several scroll positions
for (const frac of [0.25, 0.5, 0.75, 0.95]) {
  const info = await page.evaluate(async (frac) => {
    scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * frac); await new Promise(r => setTimeout(r, 800));
    const anims = document.getAnimations().filter(a => a.playState === 'running');
    return { y: scrollY, n: anims.length, list: anims.map(a => { const el = a.effect && a.effect.target; const r = el ? el.getBoundingClientRect() : {}; const vis = el ? (r.bottom > 0 && r.top < innerHeight && r.width > 0) : null; let props = []; try { props = [...new Set(a.effect.getKeyframes().flatMap(k => Object.keys(k).filter(x => !['offset', 'easing', 'composite', 'computedOffset'].includes(x))))]; } catch (e) {} const t = a.effect.getTiming(); return { name: a.animationName || a.transitionProperty || a.constructor.name, el: el ? (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || el.tagName).toString().split(' ').map(c => c.split('__').pop()).join('.').slice(0, 60) : '', vis, props: props.join(','), dur: t.duration, ease: t.easing, iter: t.iterations }; }) };
  }, frac);
  const agg = {}; info.list.forEach(a => { const k = `${a.name}|${a.el}|${a.props}|${a.dur}|${a.ease}|${a.iter}|vis=${a.vis}`; agg[k] = (agg[k] || 0) + 1; });
  console.log(`\nANIMS @${frac} y=${info.y} running=${info.n}`); Object.entries(agg).forEach(([k, v]) => console.log(v + 'x ' + k));
}
await browser.close();
