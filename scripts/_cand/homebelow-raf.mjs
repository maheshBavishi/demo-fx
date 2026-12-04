import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (const vp of [{ width: 1536, height: 864 }, { width: 390, height: 844 }]) {
const page = await (await browser.newContext({ viewport: vp })).newPage();
await page.addInitScript(() => {
  window.__raf = {}; window.__draws = 0; const orig = window.requestAnimationFrame;
  window.requestAnimationFrame = function (cb) { const st = (new Error().stack || '').split('\n').slice(2).find(l => /https?:/.test(l)) || '?'; const k = st.trim().split('4173').pop().slice(-110); window.__raf[k] = (window.__raf[k] || 0) + 1; return orig.call(window, cb); };
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (C) for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) { const o = C.prototype[m]; if (o) C.prototype[m] = function () { window.__draws++; return o.apply(this, arguments); }; }
  const o2 = CanvasRenderingContext2D.prototype.drawImage; window.__c2d = 0; CanvasRenderingContext2D.prototype.drawImage = function () { window.__c2d++; return o2.apply(this, arguments); };
  const o3 = CanvasRenderingContext2D.prototype.clearRect; CanvasRenderingContext2D.prototype.clearRect = function () { window.__c2d++; return o3.apply(this, arguments); };
});
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' }); await page.waitForTimeout(5000);
for (const s of ['whyFxlyf','marketOverview', 'oneEcosystem', 'poweredTrading']) {
  const r = await page.evaluate(async (s) => {
    document.querySelector(`section[class*="${s}"]`).scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 1500));
    window.__raf = {}; window.__draws = 0; window.__c2d = 0; await new Promise(r => setTimeout(r, 2000));
    return { raf: window.__raf, gl: window.__draws, c2d: window.__c2d };
  }, s);
  console.log(vp.width, s, JSON.stringify(r));
}
await page.context().close();
}
await browser.close();
