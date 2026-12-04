import { chromium } from '@playwright/test';
const pages = ['', 'account-type', 'blog', 'blog/algorithmic-execution-api-webhooks-retail-traders', 'blog/gold-silver-central-bank-accumulation-trends', 'blog/institutional-trading-strategies-volatile-forex-markets', 'blog/macroeconomic-catalysts-nfp-cpi-currency-pairs', 'blog/mastering-candlestick-confirmation-order-flow', 'blog/mt5-vs-ctrader-choosing-trading-terminal', 'blog/risk-management-position-sizing-drawdown-control', 'blog/understanding-multi-asset-liquidity-zero-pip-spreads', 'client-agreement', 'commodities', 'company', 'contact', 'crypto', 'forex', 'indices', 'introducing-broker', 'kyc', 'kyc-policy', 'metals', 'privacy', 'privacy-policy', 'refund-policy', 'restricted', 'restricted-countries', 'risk-disclosure', 'stock', 'terms'];
const W = +(process.argv[2] || 360);
const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: W, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
for (const p of pages) {
  const errs = []; const h = (e) => errs.push(e.message); page.on('pageerror', h);
  await page.goto('http://127.0.0.1:4173/' + p, { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(2500);
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 700) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(120); }
  await page.waitForTimeout(800);
  const r = await page.evaluate(() => {
    const vw = innerWidth, over = [];
    for (const e of document.querySelectorAll('body *')) {
      const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || s.position === 'fixed') continue;
      const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
      if (b.right > vw + 2 || b.left < -2) {
        let clipped = false; for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a); if (/(hidden|clip)/.test(o.overflowX) || /(hidden|clip)/.test(o.overflow)) { const ab = a.getBoundingClientRect(); if (ab.right <= vw + 2 && ab.left >= -2) { clipped = true; break; } } }
        if (!clipped) over.push((typeof e.className === 'string' ? e.className.split(' ')[0].replace(/-module-scss-module__\w+__/, '.') : e.tagName).slice(0, 50) + '@' + Math.round(b.left) + '..' + Math.round(b.right));
      }
    }
    return { sw: document.documentElement.scrollWidth, vw, over: [...new Set(over)].slice(0, 6) };
  });
  page.off('pageerror', h);
  console.log((p || 'home').padEnd(58), r.sw > r.vw ? 'H-SCROLL ' + r.sw : 'ok', r.over.length ? JSON.stringify(r.over) : '', errs.length ? 'ERR ' + errs[0].slice(0, 80) : '');
}
await browser.close();
