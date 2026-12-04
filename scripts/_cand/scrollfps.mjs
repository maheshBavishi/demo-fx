import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const ctx = await browser.newContext({ viewport: { width: 1536, height: 864 } }); const page = await ctx.newPage();
for (const [p, off] of [['company', 0], ['forex', 0], ['', 0]]) { await ctx.addInitScript((o) => { window.__fxNoReplay = o; }, off);
  await page.goto('http://127.0.0.1:4173/' + p, { waitUntil: 'load' }); await page.waitForTimeout(4000);
  // first pass to get past first entrances, then measure frames during a down+up replay pass
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 600) { await page.mouse.wheel(0, 600); await page.waitForTimeout(60); }
  await page.waitForTimeout(800);
  await page.evaluate(() => { window.__t = []; let l = performance.now(); const f = (n) => { window.__t.push(n - l); l = n; if (window.__run) requestAnimationFrame(f); }; window.__run = 1; requestAnimationFrame(f); });
  for (let y = H; y > 0; y -= 200) { await page.mouse.wheel(0, -200); await page.waitForTimeout(50); }
  for (let y = 0; y < H; y += 200) { await page.mouse.wheel(0, 200); await page.waitForTimeout(50); }
  const r = await page.evaluate(() => { window.__run = 0; const t = window.__t.slice(1).sort((a, b) => a - b); return { frames: t.length, median: t[t.length >> 1].toFixed(1), p95: t[Math.floor(t.length * .95)].toFixed(1), over50: t.filter((x) => x > 50).length }; });
  console.log(p || 'home', JSON.stringify(r));
}
await browser.close();
