import { chromium } from '@playwright/test';
import fs from 'fs';
const SRC = fs.readFileSync('C:/Users/Prince/Downloads/FX/hashgraphvc-local/fxlyf-click-burst.js', 'utf8');
const rep = (s, a, b) => { if (!s.includes(a)) throw new Error('miss ' + a.slice(0, 40)); return s.replace(a, b); };
let CAND = SRC;
CAND = rep(CAND, "  function ensureCanvas() {", `  var sprA = null, sprB = null;
  function makeSprite(rgb) { var c = document.createElement('canvas'); c.width = c.height = 32; var g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(250,255,225,1)'); gr.addColorStop(0.16, 'rgba(' + rgb + ',0.95)'); gr.addColorStop(0.32, 'rgba(' + rgb + ',0.28)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return c; }
  function ensureCanvas() {`);
CAND = rep(CAND, "    document.body.appendChild(canvas);", "    sprA = makeSprite('197,237,81'); sprB = makeSprite('155,214,58'); document.body.appendChild(canvas);");
CAND = CAND.replace(/var n = coarse \? (\d+) : (\d+), base/, (m, a, b) => "var n = coarse ? " + a + " : " + b + "; if (rCount > 8) n = n >> 1; else if (rCount > 4) n = (n * 3) >> 2; var base"); if (!CAND.includes('rCount > 8')) throw new Error('n');
CAND = CAND.replace(/ctx\.globalAlpha = 0\.\d+ \* fade; ctx\.fillStyle = col;[\s\S]*?ctx\.arc\(px\[p\], py\[p\], s, 0, 6\.2832\); ctx\.fill\(\);/, "var d = s * 6.4; ctx.globalAlpha = fade; ctx.drawImage(tone[p] ? sprB : sprA, px[p] - d * 0.5, py[p] - d * 0.5, d, d);"); if (!CAND.includes('drawImage(tone')) throw new Error('spr');
CAND = rep(CAND, "var dt = Math.min(0.05, (now - last) / 1000)", "var dt = Math.max(0, Math.min(0.05, (now - last) / 1000))");
fs.writeFileSync('C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/cbstress/cand.js', CAND);
const instr = (s) => s.replace('function frame(now) {', 'function frame(now){var _t=performance.now();frame0(now);window.__cbMs=(window.__cbMs||0)+performance.now()-_t;window.__cbN=(window.__cbN||0)+1;}\n  function frame0(now) {');
const VAR = {
  orig: instr(SRC),
  cand: instr(CAND),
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
for (const kind of ['desk', 'phone']) for (const path of ['/company']) for (let rp = 0; rp < 2; rp++) for (const v of ['orig', 'cand', 'blocked']) {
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
  const row = { kind, path, v, rep: rp, idle: stats(r.idle), storm: stats(r.storm), frameJsAvgMs: r.cbN ? +(r.cbMs / r.cbN).toFixed(3) : null, frames: r.cbN };
  rows.push(row); console.log(JSON.stringify(row));
  await ctx.close();
}
fs.writeFileSync('C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/cbstress/ab2.json', JSON.stringify(rows, null, 1));
await browser.close();
