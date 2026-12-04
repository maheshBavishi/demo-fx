// Shows the loading line while a tapped link waits for its page's background (phone, Slow 4G + 4x CPU).
// Usage: node scripts/perf/hold-line-check.mjs <base> <outDir>
import { chromium } from '@playwright/test';
const [base, out, dest = "/metals"] = process.argv.slice(2);
const SLOW_4G = { offline: false, latency: 150 * 3.75, downloadThroughput: (1638.4 * 0.9 * 1024) / 8, uploadThroughput: (750 * 0.9 * 1024) / 8 };
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
await page.goto(base + '/stock', { waitUntil: 'load' }); await page.waitForTimeout(5000);
await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', SLOW_4G); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await page.locator('button[aria-label="Toggle navigation menu"]').first().click(); await page.waitForTimeout(900);
const mk = page.locator('[class*="mobileMarketsBtn"]').first(); if (await mk.count()) { await mk.click(); await page.waitForTimeout(700); }
const p = await page.evaluate((d) => { const a = [...document.querySelectorAll(`a[href="${d}"]`)].find((e) => e.getBoundingClientRect().width > 0); if (!a) return null; const r = a.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, dest);
if (!p) { console.log('no visible link'); process.exit(1); }
await page.touchscreen.tap(p[0], p[1]);
const states = [];
for (const ms of [100, 700, 1400]) {
  await page.waitForTimeout(ms === 100 ? 100 : ms - states.at(-1).at);
  const s = await page.evaluate(() => { const cs = getComputedStyle(document.documentElement, '::before'); return { hold: document.documentElement.classList.contains('fx-bg-hold'), lineOpacity: cs.opacity, content: cs.content, path: location.pathname }; });
  states.push({ at: ms, ...s });
  for (let k = 0; k < 5; k++) { await page.screenshot({ path: `${out}/hold-line-${ms}ms-${k}.png`, clip: { x: 0, y: 0, width: 390, height: 60 } }); await page.waitForTimeout(90); }
}
await page.waitForURL((u) => u.pathname === dest, { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(1500);
const after = await page.evaluate(() => ({ hold: document.documentElement.classList.contains('fx-bg-hold'), path: location.pathname, content: getComputedStyle(document.documentElement, '::before').content }));
console.log(JSON.stringify({ states, after }, null, 1));
await browser.close();
