import { chromium } from '@playwright/test';
const init = () => {
  const T = window.__fxm = { ft: [], rate: [] };
  let last = 0; const f = (x) => { if (last) T.ft.push([Math.round(last), +(x - last).toFixed(1)]); last = x; requestAnimationFrame(f); }; requestAnimationFrame(f);
  if (window.top !== window) addEventListener('message', (e) => { if (e.data && e.data.fx === 'rate') T.rate.push([Math.round(performance.now()), e.data.fps]); });
};
function stats(d0) { const d = d0.map(x => x[1]).sort((a, b) => a - b); const q = p => d[Math.floor(d.length * p)]; return { n: d.length, med: q(.5), p95: q(.95), max: d[d.length - 1], o25: d.filter(x => x > 25).length, o40: d.filter(x => x > 40).length }; }
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const vps = { laptop: { viewport: { width: 1536, height: 864 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } };
for (const V of (process.env.VS || 'base,noM').split(',')) for (const name of ['laptop', 'phone']) {
  const ctx = await browser.newContext(vps[name]); await ctx.addInitScript(init);
  if (V.includes('noM')) await ctx.route(/home-motion\.js/, r => r.abort());
  if (V.includes('noF')) await ctx.route(/localhost:4173/, r => r.abort());
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'commit' });
  await page.waitForTimeout(26000);
  const top = await page.evaluate(() => window.__fxm.ft.filter(x => x[0] > 14000 && x[0] < 26000));
  const hm = await page.evaluate(() => { try { return window.__fxHomeMotion && JSON.parse(JSON.stringify(window.__fxHomeMotion.stats)); } catch (e) { return String(e); } });
  const fr = page.frames().find(f => /localhost/.test(f.url()));
  let inner = null; if (fr) inner = await fr.evaluate(() => ({ ft: window.__fxm.ft.filter(x => x[0] > 13000 && x[0] < 25500), rate: window.__fxm.rate, dpr: devicePixelRatio, cv: [...document.querySelectorAll('canvas')].map(c => [c.width, c.height, c.clientWidth, c.clientHeight]) }));
  console.log(V, name, 'top', JSON.stringify(stats(top)), '\n   iframe', inner && JSON.stringify(stats(inner.ft)), 'rate', inner && JSON.stringify(inner.rate), 'cv', inner && JSON.stringify(inner.cv), '\n   hm', JSON.stringify(hm));
  await ctx.close();
}
await browser.close();
