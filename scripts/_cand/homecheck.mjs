import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (const [name, opt] of [['laptop', { viewport: { width: 1536, height: 864 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const ctx = await browser.newContext(opt); const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const chunks = []; page.on('response', (r) => { if (/static-chain/.test(r.url())) chunks.push(r.url().split('/').pop()); });
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' }); await page.waitForTimeout(4000);
  const frames = (n) => page.evaluate((n) => new Promise((res) => { const t = []; let l = performance.now(), k = 0; const f = (x) => { t.push(x - l); l = x; if (++k < n) requestAnimationFrame(f); else { t.sort((a, b) => a - b); res({ p50: t[n >> 1].toFixed(1), p95: t[Math.floor(n * .95)].toFixed(1), over33: t.filter((v) => v > 33).length }); } }; requestAnimationFrame(f); }), n);
  // idle on the steps section
  const y = await page.evaluate(() => { const s = document.querySelector('section[class*="stepsSection"]'); return s ? s.getBoundingClientRect().top + scrollY - 80 : -1; });
  if (y >= 0) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(1500); }
  const idleSteps = await frames(180);
  const live = await page.evaluate(() => document.querySelector('section[class*="stepsSection"]')?.hasAttribute('data-fx-live'));
  // scroll through the page
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(800);
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  const p = frames(600); for (let v = 0; v < H; v += 180) { await page.mouse.wheel(0, 180); await page.waitForTimeout(40); } const scroll = await p;
  console.log(name, JSON.stringify({ idleSteps, stepsLive: live, scroll, chunk: [...new Set(chunks)], errors: errs.length ? errs.slice(0, 2) : 'none' }));
  await ctx.close();
}
await browser.close();
