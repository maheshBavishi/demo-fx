import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (const wait of [5000, 12000]) {
const page = await (await browser.newContext({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.25 })).newPage();
await page.addInitScript(() => { window.__loaf = []; new PerformanceObserver(l => l.getEntries().forEach(e => window.__loaf.push({ t: Math.round(e.startTime), d: Math.round(e.duration), y: scrollY, block: Math.round(e.blockingDuration), render: Math.round(e.renderStart ? e.startTime + e.duration - e.renderStart : 0), style: Math.round(e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0), scripts: (e.scripts || []).map(s => `${s.invokerType}:${s.invoker}`.slice(0, 90) + ':' + Math.round(s.duration)) }))).observe({ type: 'long-animation-frame' }); });
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' }); await page.waitForTimeout(wait);
const r = await page.evaluate(async () => {
  window.__loaf = []; const t0 = performance.now(); let y = 0; const d = []; let last = t0;
  await new Promise(res => { function f(t) { d.push(t - last); last = t; y += 4; if (y > 2300) return res(); scrollTo(0, y); requestAnimationFrame(f); } requestAnimationFrame(f); });
  d.shift(); return { max: Math.max(...d).toFixed(0), over34: d.filter(x => x > 34).length, loaf: window.__loaf.filter(e => e.d > 60) };
});
console.log('wait', wait, JSON.stringify(r));
await page.context().close();
}
await browser.close();
