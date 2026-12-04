import { chromium } from '@playwright/test';
import fs from 'fs';
const OUT = 'C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/cbstress/';
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:4173';
const INIT = () => {
  const orig = window.requestAnimationFrame.bind(window);
  window.__cbRaf = 0; window.__cbRafLast = 0;
  window.requestAnimationFrame = function (cb) {
    const s = new Error().stack || '';
    if (s.indexOf('fxlyf-click-burst') >= 0) { window.__cbRaf++; window.__cbRafLast = performance.now(); }
    return orig(cb);
  };
  window.__ft = []; window.__rec = false;
  const loop = (t) => { if (window.__rec) window.__ft.push(t); orig(loop); };
  orig(loop);
};
function stats(ts) {
  const d = []; for (let i = 1; i < ts.length; i++) d.push(ts[i] - ts[i - 1]);
  const s = [...d].sort((a, b) => a - b);
  const q = (p) => s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1) : null;
  return { n: d.length, p50: q(0.5), p95: q(0.95), max: s.length ? +s[s.length - 1].toFixed(1) : null, over25: d.filter(x => x > 25).length };
}
const rnd = (a, b) => a + Math.random() * (b - a);
const res = {};
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const CTX = {
  desk: { viewport: { width: 1536, height: 864 } },
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
};
async function open(kind, path, block) {
  const ctx = await browser.newContext(CTX[kind]);
  await ctx.addInitScript(INIT);
  if (block) await ctx.route('**/fxlyf-click-burst.js*', r => r.abort());
  const page = await ctx.newPage();
  await page.goto(BASE + path, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.addEventListener('click', e => e.preventDefault(), true));
  return { ctx, page };
}
async function storm(page, kind, n, rate) {
  const W = kind === 'desk' ? 1536 : 390, H = kind === 'desk' ? 864 : 844;
  const gap = 1000 / rate; const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    const x = rnd(40, W - 40), y = rnd(120, H - 60);
    if (kind === 'desk') await page.mouse.click(x, y); else await page.touchscreen.tap(x, y);
    const wait = t0 + (i + 1) * gap - Date.now(); if (wait > 0) await page.waitForTimeout(wait);
  }
}
for (const kind of ['desk', 'phone']) for (const path of ['/', '/company']) for (const block of [false, true]) {
  const key = `${kind} ${path} ${block ? 'BLOCKED' : 'burst'}`;
  const { ctx, page } = await open(kind, path, block);
  await page.evaluate(() => { window.__ft = []; window.__rec = true; });
  await page.waitForTimeout(3000);
  const idle = await page.evaluate(() => { const a = window.__ft; window.__ft = []; return a; });
  await storm(page, kind, 100, 20);
  const during = await page.evaluate(() => { window.__rec = false; return window.__ft; });
  const r = { idle: stats(idle), storm: stats(during) };
  if (!block) {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('HeapProfiler.enable');
    await cdp.send('HeapProfiler.collectGarbage');
    const h0 = await cdp.send('Runtime.getHeapUsage');
    const m0 = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : null);
    await storm(page, kind, 400, 40);
    await page.waitForTimeout(2000);
    const h1 = await cdp.send('Runtime.getHeapUsage');
    const m1 = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : null);
    await cdp.send('HeapProfiler.collectGarbage');
    const h2 = await cdp.send('Runtime.getHeapUsage');
    const MB = (x) => +(x / 1048576).toFixed(2);
    r.mem = { gcBefore: MB(h0.usedSize), after400: MB(h1.usedSize), afterGC: MB(h2.usedSize), perfMemBefore: m0 && MB(m0), perfMemAfter: m1 && MB(m1) };
    // idle rAF
    const c0 = await page.evaluate(() => ({ n: window.__cbRaf, last: window.__cbRafLast, now: performance.now() }));
    await page.waitForTimeout(1500);
    const c1 = await page.evaluate(() => {
      const cv = document.querySelector('canvas.fx-click-burst'); let alpha = null;
      if (cv) { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; alpha = 0; for (let i = 3; i < d.length; i += 4) alpha += d[i]; }
      return { n: window.__cbRaf, last: window.__cbRafLast, now: performance.now(), canvas: cv ? { w: cv.width, h: cv.height, cssW: cv.clientWidth, cssH: cv.clientHeight, display: getComputedStyle(cv).display, visibility: getComputedStyle(cv).visibility, dpr: devicePixelRatio, alphaSum: alpha } : null };
    });
    r.idleRaf = { callsIn1500msAfterSettle: c1.n - c0.n, lastScriptRafMsBeforeEnd: +(c1.now - c1.last).toFixed(0), totalScriptRafCalls: c1.n };
    r.canvas = c1.canvas;
  }
  res[key] = r; console.log(key, JSON.stringify(r));
  await ctx.close();
}
fs.writeFileSync(OUT + 'perf.json', JSON.stringify(res, null, 1));
await browser.close();
