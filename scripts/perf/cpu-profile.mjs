// Where does the main thread go while a page just sits there (or scrolls)? CPU profile per page on a throttled phone
// (390x844 DPR 3, 4x CPU) or desktop, aggregated by script file and by function (self time).
// Usage: node scripts/perf/cpu-profile.mjs <base> "/,/forex" [phone|desktop] [idle|scroll] [seconds=6]
import { chromium } from '@playwright/test';
const [base, pagesArg, dev = 'phone', mode = 'idle', secs = '6'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (const r of pagesArg.split(',')) {
  const ctx = await b.newContext(dev === 'phone' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  if (dev === 'phone') await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto(base + r, { waitUntil: 'load', timeout: 90000 }); await p.waitForTimeout(6000);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  const t0 = Date.now();
  if (mode === 'scroll') { while (Date.now() - t0 < +secs * 1000) { await p.mouse.wheel(0, 120); await p.waitForTimeout(40); } }
  else await p.waitForTimeout(+secs * 1000);
  const { profile } = await cdp.send('Profiler.stop');
  const self = new Map(), byUrl = new Map(); const dt = {};
  for (let i = 0; i < profile.samples.length; i++) dt[profile.samples[i]] = (dt[profile.samples[i]] || 0) + (profile.timeDeltas[i] || 0);
  let total = 0, idle = 0;
  for (const n of profile.nodes) { const t = (dt[n.id] || 0) / 1000; total += t; const f = n.callFrame; if (f.functionName === '(idle)' || f.functionName === '(program)') { if (f.functionName === '(idle)') idle += t; }
    const u = (f.url || f.functionName).replace(/^https?:\/\/[^/]+/, '').replace(/\?.*/, '');
    byUrl.set(u, (byUrl.get(u) || 0) + t); const k = `${f.functionName || '(anon)'} ${u.split('/').pop()}:${f.lineNumber}`; self.set(k, (self.get(k) || 0) + t); }
  const top = (m, n) => [...m].sort((a, c) => c[1] - a[1]).slice(0, n).map(([k, v]) => `${Math.round(v)}ms ${k.slice(0, 90)}`).join('\n    ');
  console.log(`\n== ${dev} ${mode} ${r}: busy ${Math.round(total - idle)} of ${Math.round(total)} ms\n  by file:\n    ${top(byUrl, 9)}\n  by function (self):\n    ${top(self, 12)}`);
  await ctx.close();
}
await b.close();
