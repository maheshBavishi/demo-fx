import { chromium } from '@playwright/test';
import fs from 'fs';
const SRC = fs.readFileSync('C:/Users/Prince/Downloads/FX/hashgraphvc-local/fxlyf-click-burst.js', 'utf8');
const instr = (s) => s.replace('function frame(now) {', 'function frame(now){var _t=performance.now();frame0(now);window.__cbMs=(window.__cbMs||0)+performance.now()-_t;window.__cbN=(window.__cbN||0)+1;}\n  function frame0(now) {');
const VAR = {
  orig: instr(SRC),
  nodesync: instr(SRC).replace('desynchronized: true', 'desynchronized: false'),
};
const BASE = 'http://127.0.0.1:4173';
const INIT = () => { window.__ft = []; window.__rec = false; const l = (t) => { if (window.__rec) window.__ft.push(t); requestAnimationFrame(l); }; requestAnimationFrame(l); };
function stats(ts) {
  const d = []; for (let i = 1; i < ts.length; i++) d.push(ts[i] - ts[i - 1]);
  const s = [...d].sort((a, b) => a - b); const q = (p) => +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1);
  return { n: d.length, p50: q(0.5), p95: q(0.95), max: +s[s.length - 1].toFixed(1), over25: d.filter(x => x > 25).length };
}
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const CTX = { desk: { viewport: { width: 1536, height: 864 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 } };
const rows = [];
for (const kind of ['desk', 'phone']) for (const path of ['/company', '/']) for (let rep = 0; rep < 2; rep++) for (const v of ['orig', 'blocked', 'nodesync']) {
  const ctx = await browser.newContext(CTX[kind]);
  await ctx.addInitScript(INIT);
  await ctx.route('**/fxlyf-click-burst.js*', r => v === 'blocked' ? r.abort() : r.fulfill({ status: 200, contentType: 'application/javascript', body: VAR[v] }));
  const page = await ctx.newPage();
  await page.goto(BASE + path, { waitUntil: 'load' }); await page.waitForTimeout(3000);
  const r = await page.evaluate(async (touch) => {
    window.__ft = []; window.__rec = true;
    await new Promise(r => setTimeout(r, 2000));
    const idle = window.__ft; window.__ft = [];
    let id = 10; const t0 = performance.now();
    await new Promise(res => { const iv = setInterval(() => {
      const x = 40 + Math.random() * (innerWidth - 80), y = 120 + Math.random() * (innerHeight - 180);
      const o = { clientX: x, clientY: y, button: 0, bubbles: true, pointerType: touch ? 'touch' : 'mouse', pointerId: id++, isPrimary: true };
      document.body.dispatchEvent(new PointerEvent('pointerdown', o)); document.body.dispatchEvent(new PointerEvent('pointerup', o));
      if (performance.now() - t0 > 5000) { clearInterval(iv); res(); }
    }, 50); });
    window.__rec = false;
    return { idle: window.__ft.length ? idle : idle, storm: window.__ft, cbMs: window.__cbMs || 0, cbN: window.__cbN || 0, alive: !!document.querySelector('canvas.fx-click-burst') };
  }, kind === 'phone');
  const row = { kind, path, v, rep, idle: stats(r.idle), storm: stats(r.storm), frameJsAvgMs: r.cbN ? +(r.cbMs / r.cbN).toFixed(3) : null, frames: r.cbN };
  rows.push(row); console.log(JSON.stringify(row));
  await ctx.close();
}
fs.writeFileSync('C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/cbstress/ab.json', JSON.stringify(rows, null, 1));
await browser.close();
