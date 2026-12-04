import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (const [name, opt] of [['laptop', { viewport: { width: 1536, height: 864 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }]]) {
  for (let run = 0; run < 2; run++) {
    const ctx = await browser.newContext(opt); const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto('http://127.0.0.1:4173/blog', { waitUntil: 'load' }); await page.waitForTimeout(12000);
    const r = await page.evaluate(() => new Promise((res) => { const t = []; let l = performance.now(), k = 0; const N = 600;
      const f = (x) => { t.push(x - l); l = x; if (++k < N) requestAnimationFrame(f); else { const s = [...t].sort((a, b) => a - b);
        res({ fps: (1000 / (t.reduce((a, b) => a + b, 0) / N)).toFixed(1), p95: s[Math.floor(N * .95)].toFixed(1), over25: t.filter((v) => v > 25).length,
          live: !!document.querySelector('.fx-flayer.is-live'), mask: getComputedStyle(document.querySelector('.fx-fstage') || document.body).maskImage }); } }; requestAnimationFrame(f); }));
    console.log(name, 'run', run, JSON.stringify(r), 'errors', errs.length ? errs.slice(0, 2) : 'none');
    await ctx.close();
  }
}
await browser.close();
