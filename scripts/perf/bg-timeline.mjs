// Network timeline of a direct visit (phone, Slow 4G, 4x CPU): when the hero background is requested / arrives,
// compared with the big product pictures and scripts. Usage: node scripts/perf/bg-timeline.mjs <base> /stock [desktop]
import { chromium } from '@playwright/test';
const [base, route, desk] = process.argv.slice(2);
const SLOW_4G = { offline: false, latency: 150 * 3.75, downloadThroughput: (1638.4 * 0.9 * 1024) / 8, uploadThroughput: (750 * 0.9 * 1024) / 8 };
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const ctx = await browser.newContext(desk ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
await cdp.send('Network.enable');
if (!desk) { await cdp.send('Network.emulateNetworkConditions', SLOW_4G); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
const pri = {};
cdp.on('Network.requestWillBeSent', (e) => { pri[e.request.url] = e.request.initialPriority; });
cdp.on('Network.resourceChangedPriority', (e) => { for (const u in pri) if (pri[u] && e.requestId) {} });
await page.goto(base + route, { waitUntil: 'load', timeout: 120000 });
await page.waitForTimeout(4000);
const r = await page.evaluate(() => ({
  fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0),
  marks: performance.getEntriesByType('mark').filter((m) => /fx-bg/.test(m.name)).map((m) => m.name + ' ' + Math.round(m.startTime)),
  res: performance.getEntriesByType('resource').filter((e) => e.transferSize > 30000 || /fx-bg\/(?!fx-bg)/.test(e.name))
    .map((e) => [e.name.replace(location.origin, '').slice(0, 60), e.initiatorType, Math.round(e.startTime), Math.round(e.responseEnd), Math.round(e.transferSize / 1024) + 'K']),
}));
for (const x of r.res) x.push(pri[base + x[0]] || '');
console.log(JSON.stringify({ fcp: r.fcp, marks: r.marks }));
for (const x of r.res.sort((a, b) => a[2] - b[2])) console.log(x.join('  '));
await browser.close();
