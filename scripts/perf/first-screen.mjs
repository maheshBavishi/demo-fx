// First-screen timing: when do the background and the hero content really appear?
//
// For every page x device x cache condition it runs N times (fresh browser context each time) and records
//   TTFB, FCP, LCP (+ element), CLS              from the page's own PerformanceObserver entries
//   background visible                            from the filmstrip (trace screenshots), see "background visible"
//                                                 below: when the background area has received its artwork
//   instrumented background milestones            image responseEnd, .fx-bg mounted / is-live, hero image decoded
//   network waterfall                             resource timing entries (start, TTFB, end, size, priority)
// and keeps run 1's Chrome trace (with filmstrip screenshots) per condition.
//
// Usage: node scripts/perf/first-screen.mjs <baseUrl> <outDir> [runs=3] [pages=/,/forex,/account-type] [conditions=all]
// Conditions: desktop-cold, desktop-warm, mobile-cold, mobile-warm
//   desktop: 1440x900, DPR 1, no network or CPU throttling
//   mobile:  390x844, DPR 3, touch, mobile UA; Lighthouse "Slow 4G" devtools throttling (RTT 150 ms x 3.75 =
//            562.5 ms request latency, 1638.4 kbps x 0.9 = 1474.56 kbps down, 750 kbps x 0.9 = 675 kbps up) and 4x CPU
//   cold:  new browser context (empty HTTP cache), first visit
//   warm:  the page is visited once, then reloaded normally (page.reload) after 6 s; the reload is measured
// Artwork per element (2026-11-25, mobile first-screen round): for every picture listed in ART for the page, the cells
// of a 20x40 (phone) / 36x24 (desktop) grid where that picture adds visible light are found by comparing the settled
// page (animations paused, animated WebGL layer hidden) with the same page with only that picture hidden. From the
// filmstrip: art.<name>.first = first frame in which >= 10 % of those cells show >= 60 % of the picture's light,
// art.<name>.full = first frame in which >= 75 % do (and >= 60 % in every later frame; the hero's slow drift / float
// animations keep later frames at 80-95 % of the paused reference). Independent of LCP rules and of text.
// Optional, to isolate a file-size effect inside ONE build (same HTML, same server): FS_SWAP='{"label":[["from","to"]]}'
// rewrites matching request URLs of that arm (Playwright route.continue: the request still goes through the browser's
// network stack and its throttling); FS_ROUTE_ALL=1 installs the same pass-through route in every arm so all arms carry
// the same interception overhead.
import { chromium, devices } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import jpeg from './jpeg-decode.mjs';

const [base = 'http://127.0.0.1:3400', outDir = 'perf-out', runsArg = '3', pagesArg = '/,/forex,/account-type', condArg = 'all'] = process.argv.slice(2);
const BASES = base.split(',').map((b) => (b.includes('=') ? b.split('=') : ['run', b]));   // label=url,... interleaved
const RUNS = +runsArg, PAGES = pagesArg.split(','), SETTLE_MS = 9000;
const CONDS = { 'desktop-cold': ['desktop', 'cold'], 'desktop-warm': ['desktop', 'warm'], 'mobile-cold': ['mobile', 'cold'], 'mobile-warm': ['mobile', 'warm'] };
const conds = condArg === 'all' ? Object.keys(CONDS) : condArg.split(',');
const SLOW_4G = { offline: false, latency: 150 * 3.75, downloadThroughput: (1638.4 * 0.9 * 1024) / 8, uploadThroughput: (750 * 0.9 * 1024) / 8 };
// background region per page and device, as fractions of the viewport (the area behind / beside the hero text)
const REGION = {
  desktop: { '/': [0.55, 0.18, 0.43, 0.7], '/forex': [0.5, 0.15, 0.48, 0.75], '/account-type': [0.5, 0.15, 0.48, 0.75], default: [0.5, 0.15, 0.48, 0.75] },
  mobile: { '/': [0.0, 0.55, 1.0, 0.43], '/forex': [0.0, 0.55, 1.0, 0.43], '/account-type': [0.0, 0.55, 1.0, 0.43], default: [0.0, 0.55, 1.0, 0.43] },
};
const ART = {
  '/': { heroArt: '[class*="__herobanner"]::before{visibility:hidden!important}' },
  '/forex': { map: '.fxf__img{visibility:hidden!important}', globe: '[class*="__forex3dImg"]{visibility:hidden!important}' },
  '/account-type': { coin: '[class*="__vector3dImg"]{visibility:hidden!important}' },
};
const SWAP = JSON.parse(process.env.FS_SWAP || '{}'), ROUTE_ALL = process.env.FS_ROUTE_ALL === '1';
fs.mkdirSync(outDir, { recursive: true });

const INIT = () => {
  // collected in the page from navigation start
  const w = window; w.__perf = { lcp: [], cls: 0, shifts: [], fx: {} };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { const el = e.element; w.__perf.lcp.push({ t: e.startTime, size: e.size, url: e.url || '', el: el ? (el.tagName + '.' + String(el.className || '').split(' ')[0].replace(/^.*-module__\w+__/, '')).slice(0, 60) : '(removed)' }); } }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { w.__perf.cls += e.value; w.__perf.shifts.push({ t: e.startTime, v: e.value }); } }).observe({ type: 'layout-shift', buffered: true });
  const mo = new MutationObserver(() => {
    const bg = document.querySelector('.fx-bg');
    if (bg && !w.__perf.fx.mounted) w.__perf.fx.mounted = performance.now();
    if (bg && bg.classList.contains('is-live') && !w.__perf.fx.live) w.__perf.fx.live = performance.now();
    if (document.querySelector('[data-fx-bg-ready]') && !w.__perf.fx.ready) w.__perf.fx.ready = performance.now();
  });
  document.addEventListener('DOMContentLoaded', () => mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-fx-bg-ready'] }));
};

const readPng = (buf) => PNG.sync.read(buf);
function regionStats(img, r) { // mean colour of a region, img = {width,height,data RGBA}
  const x0 = Math.floor(r[0] * img.width), y0 = Math.floor(r[1] * img.height), x1 = Math.floor((r[0] + r[2]) * img.width), y1 = Math.floor((r[1] + r[3]) * img.height);
  const cells = []; const G = 12;                 // 12x12 grid of cell means: keeps spatial structure, ignores noise
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
    let s = [0, 0, 0], n = 0;
    const cx0 = x0 + Math.floor(((x1 - x0) * gx) / G), cx1 = x0 + Math.floor(((x1 - x0) * (gx + 1)) / G);
    const cy0 = y0 + Math.floor(((y1 - y0) * gy) / G), cy1 = y0 + Math.floor(((y1 - y0) * (gy + 1)) / G);
    for (let y = cy0; y < cy1; y += 2) for (let x = cx0; x < cx1; x += 2) { const i = (y * img.width + x) * 4; s[0] += img.data[i]; s[1] += img.data[i + 1]; s[2] += img.data[i + 2]; n++; }
    cells.push(s.map((v) => v / Math.max(1, n)));
  }
  return cells;
}

async function runOnce(browser, page0, cond, run, keepTrace, label, baseUrl) {
  const [device, cache] = CONDS[cond];
  const ctxOpts = device === 'mobile' ? { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };
  delete ctxOpts.defaultBrowserType;
  const ctx = await browser.newContext({ ...ctxOpts, ignoreHTTPSErrors: true });   // https = local h2 proxy (self-signed)
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  if (device === 'mobile') { await cdp.send('Network.emulateNetworkConditions', SLOW_4G); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  await page.addInitScript(INIT);
  if (SWAP[label] || ROUTE_ALL) {
    const swaps = SWAP[label] || [];
    await page.route('**/*', (route) => {
      const u = route.request().url(); let v = u;
      for (const [a, b] of swaps) if (v.includes(a)) v = v.replace(a, b);
      return v === u ? route.continue() : route.continue({ url: v });
    });
  }
  const url = baseUrl + page0;
  if (cache === 'warm') { await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(6000); }
  await browser.startTracing(page, { screenshots: true, categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.screenshot', 'blink.user_timing', 'loading', 'netlog'] });
  const tNav = Date.now();
  if (cache === 'warm') await page.reload({ waitUntil: 'load' }); else await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(Math.max(0, SETTLE_MS - (Date.now() - tNav)));
  // the static artwork alone: the animated WebGL layer (and its labels) hidden, for the "artwork visible" measure
  await page.addStyleTag({ content: '.fx-bg,.fx-candles-tag,.fx-candles-ma,.fx-candles-live{visibility:hidden!important}' });
  await page.waitForTimeout(300);
  const artOnly = readPng(await page.screenshot({ scale: 'css' }));
  const traceBuf = await browser.stopTracing();
  // per-element artwork references (animations paused so only the hidden picture differs)
  const artRefs = {};
  if (ART[page0]) {
    await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
    await page.waitForTimeout(200);
    const all = readPng(await page.screenshot({ scale: 'css' }));
    for (const [name, css] of Object.entries(ART[page0])) {
      const tag = await page.addStyleTag({ content: css });
      await page.waitForTimeout(200);
      artRefs[name] = { all, without: readPng(await page.screenshot({ scale: 'css' })) };
      await tag.evaluate((n) => n.remove());
    }
  }
  const m = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null;
    const res = performance.getEntriesByType('resource').map((r) => ({ name: r.name.replace(location.origin, ''), type: r.initiatorType, start: Math.round(r.startTime), ttfb: Math.round(r.responseStart), end: Math.round(r.responseEnd), size: r.transferSize, body: r.decodedBodySize, prio: r.renderBlockingStatus }));
    const lcp = window.__perf.lcp.at(-1) || null;
    return { proto: nav.nextHopProtocol, ttfb: Math.round(nav.responseStart), dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd), fcp: fcp && Math.round(fcp), lcp: lcp && Math.round(lcp.t), lcpEl: lcp && (lcp.el + (lcp.url ? ' ' + lcp.url.replace(location.origin, '') : '')), cls: +window.__perf.cls.toFixed(4), shifts: window.__perf.shifts, fx: window.__perf.fx, res };
  });
  // filmstrip from the trace: screenshots with timestamps relative to navigationStart
  const ev = JSON.parse(traceBuf.toString()).traceEvents;
  const navStart = ev.filter((e) => e.name === 'navigationStart' && e.args?.data?.isLoadingMainFrame && /^https?:/.test(e.args?.data?.documentLoaderURL || '')).map((e) => e.ts).sort((a, b) => a - b).at(-1);
  const shots = ev.filter((e) => e.name === 'Screenshot' && e.args?.snapshot).map((e) => ({ t: (e.ts - navStart) / 1000, b64: e.args.snapshot })).filter((s) => s.t >= -50).sort((a, b) => a.t - b.t);
  const region = (REGION[device][page0] || REGION[device].default);
  // "background visible", from the filmstrip. Only frames of the NEW document count (t >= its first contentful paint;
  // on a reload the old page stays on screen until then). The region is cut into 12x12 cells; the cells that get
  // brighter between the first painted frame and the settled page are where the background art adds light. The
  // background counts as visible from the first frame from which >= 80% of those cells have >= 60% of their final
  // added brightness. The reference is the settled page with the animated WebGL layer hidden, so this measures the
  // static artwork; the animated layer only ever adds light, so it cannot hide the artwork's arrival. If no cell
  // gains light, the artwork was already there with the first paint. The animated layer is reported separately
  // (fx.live: the engine mounted and started drawing).
  const lumCells = (img) => regionStats(img, region).map((c) => (c[0] + c[1] + c[2]) / 3);
  const startT = (m.fcp ?? 0) - 1;
  const frames = [];
  const [GX, GY] = device === 'mobile' ? [20, 40] : [36, 24];
  const grid = (img) => { const out = new Float64Array(GX * GY), n = new Float64Array(GX * GY);
    for (let y = 0; y < img.height; y += 2) for (let x = 0; x < img.width; x += 2) { const i = (y * img.width + x) * 4, c = Math.min(GY - 1, Math.floor((y * GY) / img.height)) * GX + Math.min(GX - 1, Math.floor((x * GX) / img.width)); out[c] += (img.data[i] + img.data[i + 1] + img.data[i + 2]) / 3; n[c]++; }
    return out.map((v, i) => v / Math.max(1, n[i])); };
  const wantGrid = Object.keys(artRefs).length > 0;
  for (const s of shots) if (s.t >= startT) { const img = await jpeg(Buffer.from(s.b64, 'base64')); frames.push({ t: s.t, L: lumCells(img), G: wantGrid ? grid(img) : null }); }
  const fin = lumCells(artOnly);                              // the settled static artwork (animated layer hidden)
  let bgVisible = null, firstPaint = frames[0] ? Math.round(frames[0].t) : null, lit = [];
  const curve = [];
  if (frames.length) {
    const L0 = frames[0].L;
    lit = fin.map((f, i) => (f - L0[i] > 6 ? i : -1)).filter((i) => i >= 0);
    if (lit.length < 0.05 * fin.length) lit = [];             // under 5% of the area: noise, the artwork is already there
    for (const f of frames) {
      const ok = lit.length ? lit.filter((i) => f.L[i] - L0[i] >= 0.6 * (fin[i] - L0[i])).length / lit.length : 1;
      curve.push({ t: Math.round(f.t), ok: +ok.toFixed(2) });
    }
    for (let i = 0; i < curve.length; i++) if (curve.slice(i).every((c) => c.ok >= 0.8)) { bgVisible = curve[i].t; break; }
  }
  const limit = lit.length;                                  // number of cells where the background adds light
  const art = {};
  if (Object.keys(artRefs).length) {
    const fg = frames;
    for (const [name, ref] of Object.entries(artRefs)) {
      const A = grid(ref.all), B = grid(ref.without);
      const cells = [...A.keys()].filter((i) => Math.abs(A[i] - B[i]) > 8);
      if (cells.length < 0.03 * A.length || !fg.length) { art[name] = { cells: cells.length, first: null, full: null }; continue; }
      const prog = fg.map((f) => ({ t: Math.round(f.t), p: cells.filter((i) => (f.G[i] - B[i]) / (A[i] - B[i]) >= 0.6).length / cells.length }));
      const first = prog.find((x) => x.p >= 0.1)?.t ?? null;
      // full: >= 75 % of the cells, and never below 60 % afterwards (the hero's slow drift / float animations move the
      // pictures a little against the paused reference, so later frames match 80-95 %, not 100 %)
      let full = null; for (let i = 0; i < prog.length; i++) if (prog[i].p >= 0.75 && prog.slice(i).every((x) => x.p >= 0.6)) { full = prog[i].t; break; }
      art[name] = { cells: cells.length, first, full, curve: prog.filter((_, i) => i % 3 === 0).map((x) => x.t + ':' + x.p.toFixed(2)).join(' ') };
    }
  }
  const tag = `${label}_${page0 === '/' ? 'home' : page0.slice(1).replace(/\//g, '_')}_${cond}_r${run}`;
  if (keepTrace) {
    fs.writeFileSync(path.join(outDir, tag + '.trace.json'), traceBuf);
    // filmstrip contact sheet: frames at 100 ms steps up to 4 s, then 5,6,8 s
    const marks = [...Array.from({ length: 41 }, (_, i) => i * 100), 5000, 6000, 8000];
    const picks = marks.map((t) => { let best = null; for (const s of shots) if (s.t <= t) best = s; return best ? { t, s: best } : null; }).filter(Boolean);
    const imgs = await Promise.all(picks.map((p) => jpeg(Buffer.from(p.s.b64, 'base64'))));
    const tw = 240, th = Math.round((imgs[0].height / imgs[0].width) * tw), cols = 11, rows = Math.ceil(imgs.length / cols);
    const sheet = new PNG({ width: cols * (tw + 4), height: rows * (th + 18) }); sheet.data.fill(255);
    imgs.forEach((img, k) => {
      const ox = (k % cols) * (tw + 4), oy = Math.floor(k / cols) * (th + 18) + 16;
      for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const sx = Math.floor((x * img.width) / tw), sy = Math.floor((y * img.height) / th); const si = (sy * img.width + sx) * 4, di = ((oy + y) * sheet.width + ox + x) * 4; sheet.data[di] = img.data[si]; sheet.data[di + 1] = img.data[si + 1]; sheet.data[di + 2] = img.data[si + 2]; sheet.data[di + 3] = 255; }
      // time label as a bar: length = ms / 100 px (no font rendering available), every 1000 ms a black tick
      const bar = Math.min(tw, Math.round(picks[k].t / 40));
      for (let y = oy - 12; y < oy - 4; y++) for (let x = 0; x < bar; x++) { const di = (y * sheet.width + ox + x) * 4; sheet.data[di] = 60; sheet.data[di + 1] = 120; sheet.data[di + 2] = 220; }
    });
    fs.writeFileSync(path.join(outDir, tag + '.filmstrip.png'), PNG.sync.write(sheet));
    fs.writeFileSync(path.join(outDir, tag + '.filmstrip-times.json'), JSON.stringify(picks.map((p) => ({ slot: p.t, frame: Math.round(p.s.t) }))));
  }
  await ctx.close();
  return { label, page: page0, cond, run, ...m, art, bgVisible, firstPaint: firstPaint && Math.round(firstPaint), litCells: limit, curve: curve.filter((_, i) => i % 2 === 0).slice(0, 120) };
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--site-per-process'] });
const all = [];
for (const p of PAGES) for (const c of conds) for (let r = 1; r <= RUNS; r++) for (const [label, b] of BASES) {
  const res = await runOnce(browser, p, c, r, r === 1, label, b);
  all.push(res);
  console.log(`${label.padEnd(7)} ${p.padEnd(14)} ${c.padEnd(13)} r${r}  ${res.proto}  ttfb ${String(res.ttfb).padStart(5)}  fcp ${String(res.fcp).padStart(5)}  lcp ${String(res.lcp).padStart(5)} (${res.lcpEl})  bg ${String(res.bgVisible).padStart(5)}  art ${Object.entries(res.art || {}).map(([k, v]) => k + ' ' + v.first + '/' + v.full).join(' ')}  cls ${res.cls}  fx ${JSON.stringify(res.fx)}`);
}
await browser.close();
fs.writeFileSync(path.join(outDir, 'runs.json'), JSON.stringify(all, null, 1));
const med = (a) => { const v = a.filter((x) => x !== null && x !== undefined).sort((x, y) => x - y); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };
const rows = [];
for (const [label] of BASES) for (const p of PAGES) for (const c of conds) {
  const rs = all.filter((x) => x.label === label && x.page === p && x.cond === c);
  rows.push({ label, page: p, cond: c, ttfb: med(rs.map((x) => x.ttfb)), fcp: med(rs.map((x) => x.fcp)), lcp: med(rs.map((x) => x.lcp)), lcpEl: rs.map((x) => x.lcpEl).join(' / '), bgVisible: med(rs.map((x) => x.bgVisible)), cls: med(rs.map((x) => x.cls)), fxLive: med(rs.map((x) => x.fx?.live ?? null)),
    art: Object.fromEntries(Object.keys(ART[p] || {}).map((k) => [k, { first: med(rs.map((x) => x.art?.[k]?.first ?? null)), full: med(rs.map((x) => x.art?.[k]?.full ?? null)) }])) });
}
fs.writeFileSync(path.join(outDir, 'medians.json'), JSON.stringify(rows, null, 1));
console.log('\nMEDIANS'); for (const r of rows) console.log(JSON.stringify(r));
