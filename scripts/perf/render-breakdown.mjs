// Main-thread rendering breakdown while a page sits still (after it settled): style recalc, layout, paint, layerize,
// commit, script, per 4 s, from a devtools.timeline trace. Usage: node scripts/perf/render-breakdown.mjs <base> "/a,/b" [phone|desktop] [secs=4]
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [base, pagesArg, dev = 'phone', secs = '4'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const tmp = process.env.TEMP + '/fx-rb-trace.json';
for (const r of pagesArg.split(',')) {
  const ctx = await b.newContext(dev === 'phone' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  if (dev === 'phone') await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto(base + r, { waitUntil: 'load', timeout: 90000 }); await p.waitForTimeout(6000);
  await b.startTracing(p, { path: tmp, categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink', 'cc'] });
  await p.waitForTimeout(+secs * 1000);
  await b.stopTracing();
  const ev = JSON.parse(fs.readFileSync(tmp, 'utf8')).traceEvents;
  const names = {}; for (const e of ev) if (e.name === 'thread_name') names[e.pid + ':' + e.tid] = e.args.name;
  const mainBusy = {}; for (const e of ev) { const k = e.pid + ':' + e.tid; if (names[k] === 'CrRendererMain' && e.ph === 'X' && e.name === 'RunTask') mainBusy[k] = (mainBusy[k] || 0) + (e.dur || 0); }
  const main = Object.entries(mainBusy).sort((a, c) => c[1] - a[1])[0][0];
  const want = ['UpdateLayoutTree', 'Layout', 'PrePaint', 'Paint', 'Layerize', 'Commit', 'FunctionCall', 'FireAnimationFrame', 'TimerFire', 'EventDispatch', 'HitTest', 'IntersectionObserverController::computeIntersections', 'ScrollLayer', 'UpdateLayer', 'Decode Image', 'GPUTask', 'RasterTask', 'ParseHTML', 'RunMicrotasks', 'v8.run', 'BeginMainThreadFrame', 'Animation', 'ProxyMain::BeginMainFrame'];
  const agg = {}; let frames = 0, recalcEls = 0, paints = 0, layoutObjs = 0;
  for (const e of ev) { if (e.pid + ':' + e.tid !== main) continue; if (e.name === 'BeginMainThreadFrame') frames++;
    if (e.ph === 'X' && want.includes(e.name)) agg[e.name] = (agg[e.name] || 0) + e.dur;
    if (e.name === 'UpdateLayoutTree' && e.args?.elementCount) recalcEls += e.args.elementCount;
    if (e.name === 'Paint') paints++;
    if (e.name === 'Layout' && e.args?.beginData) layoutObjs += e.args.beginData.dirtyObjects || 0; }
  const busy = mainBusy[main] / 1000;
  console.log(`== ${dev} ${r}: main busy ${Math.round(busy)} ms / ${secs}000, main frames ${frames}, style-recalc elements ${recalcEls}, paints ${paints}, layout dirty objs ${layoutObjs}`);
  console.log('   ' + Object.entries(agg).sort((a, c) => c[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${Math.round(v / 1000)}`).join(' | '));
  // which elements get repainted most (paint events carry nodeId / clip)
  await ctx.close();
}
await b.close();
