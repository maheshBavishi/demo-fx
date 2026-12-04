import { chromium } from '@playwright/test';
import fs from 'fs';
const OUT = 'C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/look/';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });

async function film(page, name, x, y, touch, W = 240) {
  x = Math.round(x); y = Math.round(y);
  await page.waitForTimeout(400);
  await page.evaluate(()=>{ if(window.__step) window.__step(1500); });
  const clip = { x: Math.max(0, x - 120), y: Math.max(0, y - 120), width: 240, height: 240 };
  const shots = [];
  const before = await page.screenshot({ clip });
  const t0 = 0;
  await page.evaluate(() => {
    if (!window.__fz) {
      window.__fz = 1; window.__q = []; window.__T = performance.now();
      window.requestAnimationFrame = cb => { window.__q.push(cb); return window.__q.length; };
      window.cancelAnimationFrame = () => {};
      performance.now = () => window.__T;
      window.__step = ms => { const n = Math.round(ms / (1000/60)); for (let i = 0; i < n; i++) { window.__T += 1000/60; const q = window.__q; window.__q = []; for (const cb of q) { try { cb(window.__T); } catch (e) {} } } };
      window.__step(100);
    }
  });
  await page.evaluate(({ x, y, touch }) => {
    const el = document.elementFromPoint(x, y) || document.body;
    const o = { clientX: x, clientY: y, button: 0, bubbles: true, pointerId: touch ? 7 : 1, pointerType: touch ? 'touch' : 'mouse', isPrimary: true };
    el.dispatchEvent(new PointerEvent('pointerdown', o));
    if (touch) el.dispatchEvent(new PointerEvent('pointerup', o));
  }, { x, y, touch });
  for (let i = 0; i < 16; i++) {
    await page.evaluate(ms => window.__step(ms), i === 0 ? 33.4 : 50);
    const b = await page.screenshot({ clip });
    shots.push({ t: Math.round(33.4 + i * 50), b: b.toString('base64') });
  }
  // montage
  const html = `<body style="margin:0;background:#222;font:11px sans-serif;color:#ccc">
  <div style="display:grid;grid-template-columns:repeat(4,${W}px);gap:4px;padding:4px">
  <div><img style="width:${W}px" src="data:image/png;base64,${before.toString('base64')}"><div>before</div></div>
  ${shots.map(s => `<div><img style="width:${W}px" src="data:image/png;base64,${s.b}"><div>${s.t} ms</div></div>`).join('')}
  </div></body>`;
  const mp = await browser.newPage({ viewport: { width: 4 * (W+4) + 8, height: 800 } });
  await mp.setContent(html);
  await mp.screenshot({ path: OUT + name + '.png', fullPage: true });
  await mp.close();
  console.log(name, x, y, shots.map(s => s.t).join(','));
}

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' });
await page.waitForTimeout(3500);
await film(page, 'z1-dark-2x', 1250, 700, false, 400);
await ctx.close();
// phone
const pc = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const pp = await pc.newPage();
await pp.goto('http://127.0.0.1:4173/', { waitUntil: 'load' });
await pp.waitForTimeout(3500);
await film(pp, 'p1-phone-tap', 260, 600, true, 300);
await pc.close();
await browser.close();
