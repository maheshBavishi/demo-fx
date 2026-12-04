import { chromium } from '@playwright/test';
import fs from 'fs';
const HM = fs.readFileSync('C:/Users/Prince/Downloads/FX/hashgraphvc-local/fx-bg/home/home-motion.js', 'utf8');
const init = () => {
  const T = window.__fxm = { ft: [], rate: [] };
  if (window.top === window) { const iv = setInterval(() => { const L = document.querySelector('[data-fx-flayer].is-live'); if (L) { window.__liveAt = Math.round(performance.now()); clearInterval(iv); } }, 20); const iv2 = setInterval(() => { const h = document.documentElement; if (h.classList.contains('fx-hdr-in') && !h.classList.contains('fx-hero-hold') && !h.classList.contains('fx-bg-wait')) { window.__holdOff = Math.round(performance.now()); clearInterval(iv2); } }, 10); }
  let last = 0; const f = (x) => { if (last) T.ft.push([Math.round(last), +(x - last).toFixed(1)]); last = x; requestAnimationFrame(f); }; requestAnimationFrame(f);
  if (window.top !== window) addEventListener('message', (e) => { if (e.data && e.data.fx === 'rate') T.rate.push([Math.round(performance.now()), e.data.fps]); });
};
function stats(d0) { const d = d0.map(x => x[1]).sort((a, b) => a - b); const q = p => d[Math.floor(d.length * p)]; return { fps: +(d.length / 12).toFixed(1), p95: q(.95), max: d[d.length - 1], o25: d.filter(x => x > 25).length }; }
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const vps = { laptop: { viewport: { width: 1536, height: 864 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } };
const CSS = {
  noMask: '.fx-fstage{-webkit-mask-image:none!important;mask-image:none!important}',
  dpr1: '',
};
for (let rep = 0; rep < +(process.env.REP || 1); rep++)
for (const V of (process.env.VS || 'base,hm30,noMask,hm30+noMask').split(',')) for (const name of (process.env.VP || 'laptop,phone').split(',')) {
  const ctx = await browser.newContext(vps[name]); await ctx.addInitScript(init);
  if (V.includes('hm30') || V.includes('hmLate')) await ctx.route(/home-motion\.js/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: (V.includes('hm30g') ? HM.replace('gapEma > 26', 'gapEma > 50').replace('gapEma < 19.5', 'gapEma < 38') : HM).replace('const pace = 0;', 'const pace = 1000 / 30;').replace('fallT = setTimeout(go, 0);', V.includes('hmLate') ? 'fallT = setTimeout(go, 9000);' : 'fallT = setTimeout(go, 0);') }));
  const css = Object.keys(CSS).filter(k => V.includes(k)).map(k => CSS[k]).join('');
  if (css) await ctx.addInitScript((c) => { if (window.top !== window) return; const s = document.createElement('style'); s.textContent = c; (document.head || document.documentElement).appendChild(s); document.addEventListener('DOMContentLoaded', () => document.head.appendChild(s)); }, css);
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'commit' });
  await page.waitForTimeout(26000);
  const W0 = +(process.env.W0 || 14000), W1 = W0 + 12000;
  const top = await page.evaluate(([a, b]) => window.__fxm.ft.filter(x => x[0] > a && x[0] < b), [W0, W1]);
  const live = await page.evaluate(() => window.__liveAt || 0);
  const hm = await page.evaluate(() => { try { const s = window.__fxHomeMotion.stats; return [s.degraded, s.avgMs, s.gapEmaMs]; } catch (e) { return null; } });
  const fr = page.frames().find(f => /localhost/.test(f.url()));
  let inner = null; if (fr) inner = await fr.evaluate(() => ({ ft: window.__fxm.ft.filter(x => x[0] > 3000), rate: window.__fxm.rate }));
  const S6 = (d) => { const a = stats(d.filter(x => x[0] < W0 + 6000)), b = stats(d.filter(x => x[0] >= W0 + 6000)); a.fps = +(a.fps * 2).toFixed(1); b.fps = +(b.fps * 2).toFixed(1); return [a, b]; };
  if (process.env.ENT) { const ho = await page.evaluate(() => window.__holdOff); const all = await page.evaluate(() => window.__fxm.ft); const w = (a, b) => { const d = all.filter(x => x[0] >= a && x[0] < b); const st = stats(d); st.fps = +(d.length / ((b - a) / 1000)).toFixed(1); return st; }; console.log(V.padEnd(18), name.padEnd(6), 'holdOff', ho, 'live', live, 'entrance[ho,ho+1.6s]', JSON.stringify(w(ho, ho + 1600)), 'ho+1.6..6s', JSON.stringify(w(ho + 1600, 6000)), 'live..live+3s', JSON.stringify(w(live, live + 3000))); await ctx.close(); continue; }
  if (process.env.W0) { console.log(V.padEnd(12), name.padEnd(6), 'live', live, '0-6', JSON.stringify(S6(top)[0]), '6-12', JSON.stringify(S6(top)[1])); await ctx.close(); continue; }
  console.log(V.padEnd(12), name.padEnd(6), 'page', JSON.stringify(stats(top)), 'F', inner && JSON.stringify(stats(inner.ft)), 'rate', inner && JSON.stringify(inner.rate), 'hm', JSON.stringify(hm));
  await ctx.close();
}
await browser.close();
