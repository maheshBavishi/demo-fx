// 20 clicks/s storm for 5 s, in-page (no Playwright IPC), burst ON vs script BLOCKED, laptop + phone, 2 runs each.
import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const storm = () => new Promise((res) => {
  const t = []; let l = performance.now(), run = true;
  const f = (x) => { t.push(x - l); l = x; if (run) requestAnimationFrame(f); }; requestAnimationFrame(f);
  let i = 0; const iv = setInterval(() => {
    const x = 80 + ((i * 397) % (innerWidth - 160)), y = 120 + ((i * 211) % (innerHeight - 240));
    const o = { clientX: x, clientY: y, bubbles: true, pointerId: 1, isPrimary: true, button: 0 };
    if (matchMedia('(pointer: coarse)').matches) { window.dispatchEvent(new PointerEvent('pointerdown', { ...o, pointerType: 'touch' })); window.dispatchEvent(new PointerEvent('pointerup', { ...o, pointerType: 'touch' })); }
    else window.dispatchEvent(new PointerEvent('pointerdown', { ...o, pointerType: 'mouse' }));
    if (++i >= 100) { clearInterval(iv); setTimeout(() => { run = false; const s = t.slice(2).sort((a, b) => a - b); res({ p50: s[s.length >> 1].toFixed(1), p95: s[Math.floor(s.length * .95)].toFixed(1), over25: s.filter((v) => v > 25).length, frames: s.length, canvasVis: document.querySelector('.fx-click-burst')?.style.visibility ?? 'none' }); }, 1500); }
  }, 50);
});
for (const [name, opt] of [['laptop', { viewport: { width: 1536, height: 864 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }]]) {
  for (const blocked of [false, true]) {
    for (let run = 0; run < 2; run++) {
      const ctx = await browser.newContext(opt);
      if (blocked) await ctx.route(/fxlyf-click-burst\.js/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto('http://127.0.0.1:4173/company', { waitUntil: 'load' }); await page.waitForTimeout(4000);
      const r = await page.evaluate(storm);
      console.log(name, blocked ? 'BLOCKED' : 'burst  ', 'run', run, JSON.stringify(r), errs.length ? 'ERR ' + errs[0] : '');
      await ctx.close();
    }
  }
}
await browser.close();
