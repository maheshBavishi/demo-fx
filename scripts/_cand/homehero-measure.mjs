import { chromium } from '@playwright/test';
const RUNS = +(process.env.RUNS || 2);
const init = () => {
  const top = window.top === window;
  const T = window.__fxm = { ft: [], lt: [], ev: [], top };
  const t0 = 0;
  let last = 0;
  const f = (x) => { if (last) T.ft.push([Math.round(last), +(x - last).toFixed(1)]); last = x; requestAnimationFrame(f); };
  requestAnimationFrame(f);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) T.lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  if (!top) return;
  const mark = (n) => T.ev.push([Math.round(performance.now()), n]);
  let prevCls = '';
  const watch = () => {
    const h = document.documentElement.className;
    if (h !== prevCls) { const a = new Set(prevCls.split(/\s+/)), b = new Set(h.split(/\s+/)); for (const c of b) if (c && !a.has(c)) mark('+html.' + c); for (const c of a) if (c && !b.has(c)) mark('-html.' + c); prevCls = h; }
    const L = document.querySelector('[data-fx-flayer]');
    if (L) { const c = L.className; if (c !== watch.lc) { mark('flayer=' + c.replace(/\S*module\S*/g, '').trim()); watch.lc = c; } }
    const H = document.querySelector('.fxh'); if (H && !watch.h && H.classList.contains('fxh--live')) { watch.h = 1; mark('fxh--live'); }
    const s = [...document.querySelectorAll('[class*="__statItem"]')].map(e => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 14)).join('|');
    if (s && s !== watch.s) { watch.sn = (watch.sn || 0) + 1; if (watch.sn < 4 || watch.sn % 20 === 0) mark('stats:' + s); watch.s = s; watch.slast = performance.now(); }
  };
  const mo = new MutationObserver(watch);
  const go = () => { mo.observe(document.documentElement, { attributes: true, childList: true, subtree: true, characterData: true }); };
  if (document.documentElement) go(); else document.addEventListener('readystatechange', go, { once: true });
  setInterval(watch, 50);
};
function stats(ft, a, b) {
  const d = ft.filter(([t]) => t >= a && t < b).map(x => x[1]).sort((x, y) => x - y);
  if (!d.length) return null;
  const q = (p) => d[Math.min(d.length - 1, Math.floor(d.length * p))];
  return { n: d.length, fps: +(d.length / ((b - a) / 1000)).toFixed(1), med: q(.5), p95: q(.95), max: d[d.length - 1], over25: d.filter(x => x > 25).length, over50: d.filter(x => x > 50).length };
}
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const vps = { laptop: { viewport: { width: 1536, height: 864 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } };
for (const name of (process.env.VP || 'laptop,phone').split(',')) for (let r = 0; r < RUNS; r++) {
  const ctx = await browser.newContext(vps[name]); await ctx.addInitScript(init);
  const V = process.env.V || ''; if (V.includes('noF')) await ctx.route(/localhost:4173/, r => r.abort()); if (V.includes('noM')) await ctx.route(/home-motion.js/, r => r.abort());
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'commit' });
  await page.waitForTimeout(13000);
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; const p = performance.getEntriesByType('paint').map(e => [e.name, Math.round(e.startTime)]); return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), p }; });
  const top = await page.evaluate(() => window.__fxm);
  const fr = page.frames().find(f => /localhost/.test(f.url()));
  let inner = null; try { inner = fr && await fr.evaluate(() => ({ ft: window.__fxm.ft, lt: window.__fxm.lt, origin: performance.timeOrigin })); } catch (e) { inner = { err: String(e) }; }
  const topOrigin = await page.evaluate(() => performance.timeOrigin);
  const out = { name, run: r, nav, ev: top.ev, longtasks: top.lt.filter(x => x[1] >= 50), win: { '0-6s': stats(top.ft, 0, 6000), '6-12s': stats(top.ft, 6000, 12000) } };
  if (inner && inner.ft) { const off = inner.origin - topOrigin; const ift = inner.ft.map(([t, d]) => [t + off, d]); out.iframe = { start: Math.round(off), '0-6s': stats(ift, 0, 6000), '6-12s': stats(ift, 6000, 12000), lt: inner.lt.filter(x => x[1] >= 50).map(([t, d]) => [Math.round(t + off), d]) };
    // worst stretches in parent within 0-12s
  }
  out.worstTop = top.ft.filter(x => x[1] > 40).slice(0, 40);
  console.log(JSON.stringify(out));
  await ctx.close();
}
await browser.close();
