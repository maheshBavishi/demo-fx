// Scroll smoothness: a 10-second scroll down and back up through a page, recorded with a Chrome trace.
//
// Usage: node scripts/perf/scroll.mjs <baseUrl> <outDir> [runs=3] [pages=/,/forex] [conditions=all]
// Input: ~5 s down and ~5 s back up: a continuous mouse-wheel scroll on desktop, real finger strokes on mobile
// (see the comment in runOnce), speed = page length / 5 s (400-2000 px/s). maxY = deepest scroll position reached.
// Conditions (input x timing):
//   desktop-wheel-early   1440x900, no throttling, mouse wheel, scrolling starts at the first contentful paint of a reload
//   desktop-wheel-settled same, scrolling starts 6 s after load
//   mobile-touch-early    390x844 DPR 3, touch, Slow 4G + 4x CPU (as first-screen.mjs), cold visit, touch scrolling from
//                         the first contentful paint
//   mobile-touch-settled  same, 6 s after load (primed reload)
// Reported per run: presented-frame gaps > 50 ms and dropped frames (trace: PipelineReporter, on the compositor), main-thread animation-frame gaps > 50 ms (requestAnimationFrame in the page), longest gap,
// long tasks > 50 ms, and whether any revealed section was still hidden when it entered the viewport.
// Added 2026-11-25 (mobile scroll round), legacy fields above unchanged:
//   rGaps50 / rMaxGap   gaps > 50 ms between presented frames of the PAGE's renderer only (the legacy count also merges
//                       the browser UI's own frames, which can fill a gap of the page)
//   rJank50             of those, gaps in which the compositor had something to show but no frame was presented
//                       (at least one frame in the gap is not NO_UPDATE_DESIRED) = a real stall
//   rStarved50          gaps in which every frame was NO_UPDATE_DESIRED: nothing new to draw (no input arrived, no animation)
//   inGaps50 / inMax    finger-move events from this script more than 50 ms apart (the input itself paused), longest pause
//   mainScroll / implScroll  presented frames whose scroll ran on the main thread / on the compositor
//   mainBusy            renderer main-thread task time (ms) during the scroll
// Env: SCROLL_VARIANTS=<file.mjs> default-exports { <label>: { css?, init? } }: css is added as a <style> at the end of
//      <head> before the first paint (init script, no request interception: routing would disable the HTTP cache and the
//      network emulation for the document), init is an extra init script (function or string). A label without an entry
//      runs unchanged. SCROLL_TRACE_CATS=<comma list> replaces the trace categories (detailed traces, NOT for timing).
//      A variant may also carry patch: [{ url, from, to }] (text replacement in a served script, see runOnce).
//      SCROLL_TRACES=all saves every run's trace (default: run 1 of each label/condition), none saves none.
//      SCROLL_INPUT=paced: mobile finger moves at a steady 60 Hz instead of the legacy await+setTimeout(16) loop, which
//      delivered only ~21 moves/s here (see the comment in runOnce). Paced strokes cover more of the page in the 5 s.
//      SCROLL_FCP=cdp: early runs wait for the first contentful paint through CDP lifecycle events. The legacy
//      page.waitForFunction puts Playwright's injected script into the page, whose non-passive window touchstart/touchend
//      listeners make every finger touch wait for the main thread (a test artefact, see runOnce).
//      Recommended for phone runs: SCROLL_INPUT=paced SCROLL_FCP=cdp.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { performance as nodePerf } from 'node:perf_hooks';

const VARIANTS = process.env.SCROLL_VARIANTS ? (await import(pathToFileURL(path.resolve(process.env.SCROLL_VARIANTS)).href)).default : {};
const TRACE_CATS = process.env.SCROLL_TRACE_CATS ? process.env.SCROLL_TRACE_CATS.split(',') : ['blink.user_timing', 'toplevel', 'benchmark'];
const SAVE = process.env.SCROLL_TRACES || 'first';
const PACED = process.env.SCROLL_INPUT === 'paced';   // mobile finger moves at a steady 60 Hz (see runOnce); default: legacy loop
const FCP_CDP = process.env.SCROLL_FCP === 'cdp';     // early runs: wait for the first paint via CDP, not page.waitForFunction
console.log(`[scroll.mjs] input ${PACED ? 'paced 60 Hz' : 'legacy (await + setTimeout 16)'}, early-start wait ${FCP_CDP ? 'CDP lifecycle' : 'page.waitForFunction (adds blocking touch listeners)'}${process.env.SCROLL_VARIANTS ? ', variants ' + process.env.SCROLL_VARIANTS : ''}`);
// variant CSS: appended to <head> as soon as it exists and moved to the end of <head> again at DOMContentLoaded, so it
// follows the page's own stylesheets (use !important where a rule must win anyway)
const VARIANT_CSS = (css) => {
  const s = document.createElement('style'); s.setAttribute('data-fx-variant', ''); s.textContent = css;
  const put = () => { const h = document.head; if (h) { h.appendChild(s); return true; } return false; };
  if (!put()) { const mo = new MutationObserver(() => { if (put()) mo.disconnect(); }); mo.observe(document, { childList: true, subtree: true }); }
  document.addEventListener('DOMContentLoaded', put, { once: true });
};

const [base = 'http://127.0.0.1:3400', outDir = 'perf-scroll', runsArg = '3', pagesArg = '/,/forex', condArg = 'all'] = process.argv.slice(2);
const BASES = base.split(',').map((b) => (b.includes('=') ? b.split('=') : ['run', b]));   // label=url,... interleaved
const RUNS = +runsArg, PAGES = pagesArg.split(',');
const ALL = ['desktop-wheel-early', 'desktop-wheel-settled', 'mobile-touch-early', 'mobile-touch-settled'];
const conds = condArg === 'all' ? ALL : condArg.split(',');
const SLOW_4G = { offline: false, latency: 150 * 3.75, downloadThroughput: (1638.4 * 0.9 * 1024) / 8, uploadThroughput: (750 * 0.9 * 1024) / 8 };
fs.mkdirSync(outDir, { recursive: true });

const INIT = () => {
  const w = window; w.__sc = { raf: [], late: [], on: false };
  let last = 0;
  const tick = (t) => { if (w.__sc.on) { if (last) w.__sc.raf.push(t - last); w.__sc.maxY = Math.max(w.__sc.maxY || 0, scrollY); } last = t; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  // a section that is still hidden (opacity ~0) when it is well inside the viewport = shown late
  const check = () => {
    if (!w.__sc.on) return;
    for (const el of document.querySelectorAll('main section, main > div > section')) {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4) {
        const kids = el.querySelectorAll('[data-reveal]');
        for (const k of kids) {
          const kr = k.getBoundingClientRect();
          if (kr.top < innerHeight * 0.6 && kr.bottom > innerHeight * 0.2 && kr.height > 20 && +getComputedStyle(k).opacity < 0.05) {
            const c = (k.className && typeof k.className === 'string' ? k.className : k.tagName).split(' ')[0].replace(/^.*-module__\w+__/, '');
            w.__sc.late.push({ t: Math.round(performance.now()), el: c.slice(0, 40) });
          }
        }
      }
    }
  };
  setInterval(check, 100);
};

async function runOnce(browser, page0, cond, run, label, baseUrl) {
  const mobile = cond.startsWith('mobile'), early = cond.endsWith('early');
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, ...(mobile   // https = local h2 proxy (self-signed)
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' }
    : { viewport: { width: 1440, height: 900 } }) });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  if (mobile) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', SLOW_4G); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  await page.addInitScript(INIT);
  const variant = VARIANTS[label];
  if (variant?.css) await page.addInitScript(VARIANT_CSS, variant.css);
  if (variant?.init) await page.addInitScript(variant.init);
  // variant.patch = [{ url, from, to }]: text replacement in a served file (prototype a code change on a built page).
  // Every label of the run gets the same route on those URLs (identity for labels without the patch), because
  // routing bypasses the HTTP cache and the network emulation for those requests: both sides must pay the same.
  let patched = 0;
  const patchUrls = [...new Set(BASES.flatMap(([l]) => (VARIANTS[l]?.patch || []).map((p) => p.url)))];
  if (patchUrls.length) {
    await page.route((u) => patchUrls.some((p) => u.href.includes(p)), async (route) => {
      const res = await route.fetch(); let body = await res.text();
      for (const p of variant?.patch || []) if (route.request().url().includes(p.url)) {
        const n = body.split(p.from).length - 1;
        if (n !== 1) console.log(`  [patch] ${label}: "${p.from.slice(0, 50)}" found ${n}x in ${p.url} (expected once)`);
        body = body.split(p.from).join(p.to); patched += n;
      }
      route.fulfill({ response: res, body });
    });
  }
  // experiment hook: label "x~from~to" serves the page HTML with one text replacement (A/B a single attribute)
  if (label.includes('~')) { const [, from, to] = label.split('~'); await page.route((u) => u.pathname === page0, async (route) => { const r = await route.fetch(); route.fulfill({ response: r, body: (await r.text()).split(from).join(to) }); }); }
  const url = baseUrl + page0;
  // early desktop: a reload of a visited page; early mobile: a cold visit (the slow case); settled: primed reload
  if (!(mobile && early)) { await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(3000); }
  await browser.startTracing(page, { categories: TRACE_CATS });   // default light: marks, tasks, frames
  // SCROLL_FCP=cdp: wait for the first contentful paint through CDP lifecycle events. The legacy page.waitForFunction
  // installs Playwright's injected script in the page, which adds window listeners for touchstart/touchend/pointerdown
  // with { capture: true, passive: false } (its click/tap hit-target check, playwright-core 1.63): every finger touch then
  // waits for the page's main thread (measured 2026-11-25: all 16 strokes of a cold run blocking, 0 in settled runs).
  let fcp = null;
  if (early && FCP_CDP) {
    await cdp.send('Page.enable'); await cdp.send('Page.setLifecycleEventsEnabled', { enabled: true });
    const mainId = (await cdp.send('Page.getFrameTree')).frameTree.frame.id;   // the tab's main frame keeps its id
    fcp = new Promise((resolve, reject) => {
      const tm = setTimeout(() => reject(new Error('no first contentful paint in 30 s')), 30000);
      cdp.on('Page.lifecycleEvent', (e) => { if (e.name === 'firstContentfulPaint' && e.frameId === mainId) { clearTimeout(tm); resolve(); } });
    });
  }
  if (mobile && early) await page.goto(url, { waitUntil: 'commit' }); else await page.reload({ waitUntil: 'commit' });
  if (early && FCP_CDP) await fcp;
  else if (early) await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0, null, { timeout: 30000, polling: 20 });
  else { await page.waitForLoadState('load'); await page.waitForTimeout(6000); }
  await page.evaluate(() => { window.__sc.on = true; performance.mark('fx-scroll-start'); });
  const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  // 5 s down, then 5 s back up, at a speed set from the page length (bottom reached at ~5 s).
  // Desktop: one continuous mouse-wheel scroll (CDP Input.synthesizeScrollGesture, gestureSourceType mouse).
  // Mobile: real finger strokes (CDP Input.dispatchTouchEvent): 600 px drags in 16 ms steps, finger lifted between
  // strokes (so the page may fling a little, as with a real thumb). synthesizeScrollGesture with gestureSourceType
  // 'touch' does NOT scroll the page in this setup (verified 2026-11-25: scrollY stayed 0, no scroll events).
  const speed = Math.round(Math.max(400, Math.min(2000, H / 5)));
  const y0 = await page.evaluate(() => scrollY);
  const moves = [];   // when each finger-move event was handed to the browser (Node clock, ms)
  if (!mobile) {
    for (const dir of [1, -1]) await cdp.send('Input.synthesizeScrollGesture', { x: 720, y: 450, yDistance: -dir * speed * 5, speed, gestureSourceType: 'mouse', preventFling: true });
  } else if (PACED) {
    // SCROLL_INPUT=paced (2026-11-25): finger moves on a fixed 60 Hz clock, handed over without waiting for the previous
    // one to be acknowledged, as a real touch screen reports them. The legacy loop below (await each event, then
    // setTimeout 16) delivered ~21 moves/s on this Windows PC (Windows timers tick every 15.6 ms, plus the CDP round
    // trip): most of its "frame gaps" were frames with nothing new to show. Same strokes (600 px, steps from the speed).
    const dt = 1000 / 60, stroke = 600, steps = Math.max(8, Math.round((stroke / speed) * 60));
    // sub-ms wait that yields to I/O; a late wake-up (busy PC) resets the clock instead of sending a catch-up burst
    const until = async (t) => { while (nodePerf.now() < t) await new Promise((r) => setImmediate(r)); };
    const next = (t) => Math.max(t + dt, nodePerf.now() - dt / 2);
    let t = nodePerf.now();
    for (const dir of [1, -1]) {
      const tEnd = t + 5000;
      while (nodePerf.now() < tEnd) {
        const from = dir > 0 ? 740 : 140, to = from - dir * stroke, sent = [];
        sent.push(cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: from }] }));
        for (let i = 1; i <= steps; i++) {
          t = next(t); await until(t);
          moves.push(nodePerf.now());
          sent.push(cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y: from + ((to - from) * i) / steps }] }));
        }
        t = next(t); await until(t);
        sent.push(cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }));
        await Promise.all(sent);
        t = Math.max(t, nodePerf.now());
      }
    }
  } else {
    const stroke = 600, steps = Math.max(8, Math.round((stroke / speed) * 60));
    for (const dir of [1, -1]) {
      const t0 = Date.now();
      while (Date.now() - t0 < 5000) {
        const from = dir > 0 ? 740 : 140, to = from - dir * stroke;
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: from }] });
        for (let i = 1; i <= steps; i++) {
          moves.push(nodePerf.now());
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y: from + ((to - from) * i) / steps }] });
          await new Promise((r) => setTimeout(r, 16));
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      }
    }
  }
  const moved = await page.evaluate((y) => Math.round(Math.abs(scrollY - y)), y0);
  const sc = await page.evaluate(() => { window.__sc.on = false; performance.mark('fx-scroll-end'); return { raf: window.__sc.raf, late: window.__sc.late, maxY: Math.round(window.__sc.maxY || 0) }; });
  const trace = JSON.parse((await browser.stopTracing()).toString()).traceEvents;
  // the scroll window, from the two performance marks (emitted on the page's main thread, which identifies it)
  const markEv = (m) => trace.find((e) => e.name === m && /user_timing/.test(e.cat || ''));
  const sm = markEv('fx-scroll-start'), em = markEv('fx-scroll-end');
  const startTs = sm?.ts, endTs = em?.ts;
  const frames = trace.filter((e) => e.name === 'PipelineReporter' && e.ph === 'b' && e.ts >= startTs && e.ts <= endTs && e.args?.frame_reporter);
  const presented = frames.filter((e) => /PRESENTED/.test(e.args.frame_reporter.state)).map((e) => e.ts).sort((a, b) => a - b);
  const dropped = frames.filter((e) => /DROPPED/.test(e.args.frame_reporter.state)).length;
  const gaps = []; for (let i = 1; i < presented.length; i++) gaps.push((presented[i] - presented[i - 1]) / 1000);
  const longTasks = trace.filter((e) => sm && e.pid === sm.pid && e.tid === sm.tid && /RunTask$/.test(e.name) && e.dur > 50000 && e.ts >= startTs && e.ts <= endTs).length;
  // the page's renderer only (sm.pid), classified: a gap is a stall when some frame inside it was due (not NO_UPDATE_DESIRED)
  const rFrames = frames.filter((e) => e.pid === sm?.pid).sort((a, b) => a.ts - b.ts);
  const rPres = rFrames.filter((e) => /PRESENTED/.test(e.args.frame_reporter.state));
  let rGaps50 = 0, rJank50 = 0, rStarved50 = 0, rMaxGap = 0, rMaxJank = 0;
  for (let i = 1, j = 0; i < rPres.length; i++) {
    const a = rPres[i - 1].ts, b = rPres[i].ts, g = (b - a) / 1000;
    rMaxGap = Math.max(rMaxGap, g);
    if (g <= 50) continue;
    rGaps50++;
    while (j < rFrames.length && rFrames[j].ts <= a) j++;
    let due = false;
    for (let k = j; k < rFrames.length && rFrames[k].ts < b; k++) if (!/NO_UPDATE_DESIRED|PRESENTED/.test(rFrames[k].args.frame_reporter.state)) due = true;
    if (due) { rJank50++; rMaxJank = Math.max(rMaxJank, g); } else rStarved50++;
  }
  const mainScroll = rPres.filter((e) => e.args.frame_reporter.scroll_state === 'SCROLL_MAIN_THREAD').length;
  const implScroll = rPres.filter((e) => e.args.frame_reporter.scroll_state === 'SCROLL_COMPOSITOR_THREAD').length;
  const mainBusy = Math.round(trace.filter((e) => sm && e.pid === sm.pid && e.tid === sm.tid && e.ph === 'X' && e.name === 'ThreadControllerImpl::RunTask' && e.ts >= startTs && e.ts <= endTs).reduce((s, e) => s + e.dur, 0) / 1000);
  const inIv = []; for (let i = 1; i < moves.length; i++) inIv.push(moves[i] - moves[i - 1]);
  // GPU-side cost proxies (this PC's GPU is not throttled like the phone's CPU): busy ms of the GPU process main thread
  // (tile raster and WebGL execute there), the display compositor (viz) and the page's compositor thread
  const tidOf = (name, pid) => trace.find((e) => e.ph === 'M' && e.name === 'thread_name' && e.args?.name === name && (pid == null || e.pid === pid));
  const busyOf = (m) => m ? Math.round(trace.filter((e) => e.pid === m.pid && e.tid === m.tid && e.ph === 'X' && e.name === 'ThreadControllerImpl::RunTask' && e.ts >= startTs && e.ts <= endTs).reduce((s, e) => s + e.dur, 0) / 1000) : -1;
  const gpuBusy = busyOf(tidOf('CrGpuMain')), vizBusy = busyOf(tidOf('VizCompositorThread')), implBusy = busyOf(tidOf('Compositor', sm?.pid));
  const tag = `${label.replace(/[^\w-]+/g, "_")}_${page0 === '/' ? 'home' : page0.slice(1).replace(/\//g, '_')}_${cond}_r${run}`;
  if (SAVE === 'all' || (SAVE === 'first' && run === 1)) fs.writeFileSync(path.join(outDir, tag + '.trace.json'), JSON.stringify({ traceEvents: trace }));
  await ctx.close();
  const r = {
    label, page: page0, cond, run,
    presentedFrames: presented.length, droppedFrames: dropped, frameGapsOver50: gaps.filter((g) => g > 50).length, maxFrameGap: Math.round(Math.max(0, ...gaps)),
    rafGapsOver50: sc.raf.filter((g) => g > 50).length, maxRafGap: Math.round(Math.max(0, ...sc.raf)), longTasks,
    lateSections: [...new Set(sc.late.map((l) => l.el))], maxScrollY: sc.maxY, moved,
    rGaps50, rJank50, rStarved50, rMaxGap: Math.round(rMaxGap), rMaxJank: Math.round(rMaxJank), mainScroll, implScroll, mainBusy, gpuBusy, vizBusy, implBusy,
    invalid: !sm || !em || presented.length === 0, patched, moves: moves.length, inGaps50: inIv.filter((d) => d > 50).length, inMax: Math.round(Math.max(0, ...inIv)), inMed: Math.round(inIv.sort((x, y) => x - y)[inIv.length >> 1] || 0),
  };
  console.log(`${label.padEnd(7)} ${page0.padEnd(14)} ${cond.padEnd(22)} r${run}  frames ${String(r.presentedFrames).padStart(4)} dropped ${String(r.droppedFrames).padStart(3)}  gaps>50 ${String(r.frameGapsOver50).padStart(3)} (max ${r.maxFrameGap})  rafGaps>50 ${String(r.rafGapsOver50).padStart(3)} (max ${r.maxRafGap})  longTasks ${r.longTasks}  maxY ${r.maxScrollY}  late ${JSON.stringify(r.lateSections)}`);
  console.log(`        renderer gaps>50 ${r.rGaps50} = stalls ${r.rJank50} (max ${r.rMaxJank}) + no-update ${r.rStarved50}; max gap ${r.rMaxGap}  scroll frames main ${mainScroll} / compositor ${implScroll}  busy ms: main ${mainBusy} compositor ${implBusy} gpu ${gpuBusy} viz ${vizBusy}  input moves ${r.moves}, pauses>50 ${r.inGaps50} (max ${r.inMax}, med ${r.inMed})`);
  return r;
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--site-per-process'] });
const all = [];
for (const p of PAGES) for (const c of conds) for (let r = 1; r <= RUNS; r++) for (const [label, b] of BASES) all.push(await runOnce(browser, p, c, r, label, b));
await browser.close();
fs.writeFileSync(path.join(outDir, 'runs.json'), JSON.stringify(all, null, 1));
const med = (a) => { const v = [...a].sort((x, y) => x - y); return v[Math.floor((v.length - 1) / 2)]; };
console.log('\nMEDIANS');
for (const [label] of BASES) for (const p of PAGES) for (const c of conds) {
  const rs = all.filter((x) => x.label === label && x.page === p && x.cond === c);
  const mr = (k) => { const v = rs.map((x) => x[k]); return `${med(v)} [${Math.min(...v)}-${Math.max(...v)}]`; };
  console.log(JSON.stringify({ label, page: p, cond: c, n: rs.length, droppedFrames: med(rs.map((x) => x.droppedFrames)), frameGapsOver50: med(rs.map((x) => x.frameGapsOver50)), maxFrameGap: med(rs.map((x) => x.maxFrameGap)), rafGapsOver50: med(rs.map((x) => x.rafGapsOver50)), longTasks: med(rs.map((x) => x.longTasks)), late: [...new Set(rs.flatMap((x) => x.lateSections))] }));
  console.log('   ' + JSON.stringify({ gaps50: mr('frameGapsOver50'), dropped: mr('droppedFrames'), maxGap: mr('maxFrameGap'), rGaps50: mr('rGaps50'), rJank50: mr('rJank50'), rStarved50: mr('rStarved50'), rMaxJank: mr('rMaxJank'), mainBusy: mr('mainBusy'), gpuBusy: mr('gpuBusy'), vizBusy: mr('vizBusy'), implBusy: mr('implBusy'), inGaps50: mr('inGaps50'), maxY: mr('maxScrollY'), mainScroll: mr('mainScroll') }));
}
