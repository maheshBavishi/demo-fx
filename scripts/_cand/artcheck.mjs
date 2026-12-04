import { chromium } from '@playwright/test';
const out = process.argv[2];
const pages = ['institutional-trading-strategies-volatile-forex-markets', 'understanding-multi-asset-liquidity-zero-pip-spreads', 'risk-management-position-sizing-drawdown-control', 'mt5-vs-ctrader-choosing-trading-terminal', 'gold-silver-central-bank-accumulation-trends', 'algorithmic-execution-api-webhooks-retail-traders', 'mastering-candlestick-confirmation-order-flow', 'macroeconomic-catalysts-nfp-cpi-currency-pairs'];
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (const [name, opt] of [['laptop', { viewport: { width: 1536, height: 864 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const ctx = await browser.newContext(opt); const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  for (const [i, p] of pages.entries()) {
    await page.goto('http://127.0.0.1:4173/blog/' + p, { waitUntil: 'load' }); await page.waitForTimeout(3500);
    const r = await page.evaluate(() => new Promise((res) => { const f = document.querySelector('.fxa'); const t = []; let l = performance.now(), n = 0;
      const step = (x) => { t.push(x - l); l = x; if (++n < 120) requestAnimationFrame(step); else { t.sort((a, b) => a - b);
        res({ fxa: !!f, on: f?.classList.contains('fxa--on'), parts: f ? f.querySelectorAll('*').length : 0, op: f ? getComputedStyle(f).opacity : null, med: t[60].toFixed(1), max: t[119].toFixed(1) }); } }; requestAnimationFrame(step); }));
    console.log(name, p.slice(0, 22), JSON.stringify(r));
    if (i === 0 || i === 6) await page.screenshot({ path: `${out}/art-${name}-${i}.png` });
  }
  console.log(name, 'errors', errs.length ? errs.slice(0, 3) : 'none'); await ctx.close();
}
await browser.close();
