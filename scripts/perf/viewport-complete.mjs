// "Does everything in view appear together?" — per route and action, when the first real content and the LAST expected
// static element of the visible viewport appear, and the gap between them.
//
// Expected elements are discovered on the settled page (same viewport, same scroll position): headings, text, links,
// buttons, images/pictures, large CSS background images (incl. ::before/::after), cards/blocks marked data-reveal,
// that are inside the viewport and visible once settled. Header/footer count for full loads, not for link clicks
// (content unique to the destination). In the measured run every frame (requestAnimationFrame) checks each one:
// in the DOM, effective opacity >= 0.5 (own x ancestors, computed, so CSS animations/transitions count), not
// visibility:hidden, images loaded (complete + naturalWidth), background images downloaded. "appears" = first frame
// that meets this. Live data (the WebGL chart) and decorative motion are not part of it.
//
// Clock: navigation start for loads (cold = new browser context, warm = reload of a visited page); the click for
// links (dispatched with element.click(): no hover, no touch, so no intent prefetch) or hover+click (mouse moves onto
// the link 150 ms before the click); the jump for section jumps (location.hash / TOC click).
//
// Usage: node scripts/perf/viewport-complete.mjs <label=url[,label=url]> <outFile.json> <runs> <scenario> [args...]
//   scenario load   <routes,comma>      cold + warm per route          (env VC_COND=cold|warm|both)
//   scenario link   <from>><to>[,...]   warm link click, no hover      (env VC_HOVER=1: hover 150 ms first)
//   scenario hash   <route>#<id>[,...]  in-page jump after load, and direct cold visit of route#id
// Env: VC_MOBILE=1 phone (390x844 DPR 3, Slow 4G, 4x CPU, as first-screen.mjs); VC_SHOTS=<dir> filmstrip (run 1).
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const [basesArg, outFile, runsArg = '5', scenario = 'load', listArg = '/'] = process.argv.slice(2);
const BASES = basesArg.split(',').map((b) => b.split('='));
const RUNS = +runsArg, MOBILE = process.env.VC_MOBILE === '1', HOVER = process.env.VC_HOVER === '1', SHOTS = process.env.VC_SHOTS;
const COND = process.env.VC_COND || 'both';
const SLOW_4G = { offline: false, latency: 150 * 3.75, downloadThroughput: (1638.4 * 0.9 * 1024) / 8, uploadThroughput: (750 * 0.9 * 1024) / 8 };
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const CTX = MOBILE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };

// ---- in-page code -------------------------------------------------------------------------------------------------
const DISCOVER = (mainOnly) => {
  const vh = innerHeight, vw = innerWidth, out = [], seen = new Set();
  const pathOf = (el) => { const p = []; while (el && el !== document.body) { const par = el.parentElement; if (!par) break; const same = [...par.children].filter((c) => c.tagName === el.tagName); p.unshift(el.tagName.toLowerCase() + (same.length > 1 ? `:nth-of-type(${same.indexOf(el) + 1})` : '')); el = par; } return 'body > ' + p.join(' > '); };
  const opac = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); o *= +cs.opacity; if (cs.display === 'none') return 0; } return o; };
  const root = mainOnly ? document.querySelector('main') || document.body : document.body;
  const cand = root.querySelectorAll('h1,h2,h3,h4,h5,p,li,a,button,img,picture,[data-reveal],section,div,span,label,td,th');
  for (const el of cand) {
    if (el.closest('footer') || (mainOnly && el.closest('header')) || el.closest('[aria-hidden="true"],[popover],dialog,canvas,.fx-bg')) continue;
    const r = el.getBoundingClientRect();
    const ix = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)), iy = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    if (ix * iy < 400 || r.width < 6 || r.height < 6 || ix * iy < 0.5 * r.width * r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || opac(el) < 0.5) continue;
    const tag = el.tagName;
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
    const bgUrls = [];
    for (const pseudo of [null, '::before', '::after']) { const b = getComputedStyle(el, pseudo).backgroundImage; for (const m of b.matchAll(/url\("?([^")]+)"?\)/g)) bgUrls.push(new URL(m[1], location.href).href); }
    const bigBg = bgUrls.length && ix * iy > 0.05 * vw * vh;
    const kind = tag === 'IMG' ? 'img' : bigBg ? 'bg' : ownText || /^(H\d|A|BUTTON)$/.test(tag) ? 'text' : el.hasAttribute('data-reveal') ? 'block' : null;
    if (!kind) continue;
    const p = pathOf(el); if (seen.has(p)) continue; seen.add(p);
    out.push({ p, kind, area: Math.round(ix * iy), bg: bigBg ? bgUrls : undefined, label: (tag + '.' + String(el.className?.baseVal ?? el.className ?? '').split(' ')[0].replace(/^.*__/, '') + ' ' + (el.textContent || el.getAttribute('alt') || '').trim().slice(0, 30)).slice(0, 60) });
  }
  out.sort((a, b) => b.area - a.area);
  return out.slice(0, 80);
};
const INIT = () => {
  const w = window; w.__vc = { t0: 0, seen: {}, on: false, lcp: 0, cls: 0, targets: [] };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__vc.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) w.__vc.cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch {}
  const opac = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none') return 0; o *= +cs.opacity; if (o < 0.5) return o; } return o; };
  const loaded = (u) => performance.getEntriesByName(u).some((e) => e.responseEnd > 0) || w.__vc.knownBg?.includes(u);
  w.__vcTick = () => {
    const v = w.__vc;
    if (v.on) {
      const now = performance.now();
      for (const t of v.targets) {
        if (v.seen[t.p] != null) continue;
        const el = document.querySelector(t.p); if (!el) continue;
        const r = el.getBoundingClientRect(); if (r.bottom <= 0 || r.top >= innerHeight || r.width < 2) continue;
        if (getComputedStyle(el).visibility === 'hidden' || opac(el) < 0.5) continue;
        if (t.kind === 'img' && !(el.complete && el.naturalWidth > 0)) continue;
        // text is invisible while its web font is still loading (font-display: auto/block): visible once its first font family is in
        if (t.kind === 'text') { const fam = getComputedStyle(el).fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, ''); const faces = [...document.fonts].filter((f) => f.family.replace(/^["']|["']$/g, '') === fam); if (faces.length && !faces.some((f) => f.status === 'loaded' || f.display === 'swap' || f.display === 'fallback' || f.display === 'optional')) continue; }   // a family declared many times is ready once ANY copy has loaded
        if (t.kind === 'bg' && !t.bg.every(loaded)) continue;
        v.seen[t.p] = now - v.t0;
      }
    }
    requestAnimationFrame(w.__vcTick);
  };
  requestAnimationFrame(w.__vcTick);
  const cfg = sessionStorage.getItem('__vcLoad');
  if (cfg) { sessionStorage.removeItem('__vcLoad'); const c = JSON.parse(cfg); w.__vc.targets = c.targets; w.__vc.t0 = 0; w.__vc.on = true; }
};
const RESULT = () => {
  const v = window.__vc, nav = performance.getEntriesByType('navigation')[0], fcp = performance.getEntriesByName('first-contentful-paint')[0];
  // on a full load nothing is on screen before the first contentful paint (a frame callback can run before it)
  const floor = v.t0 === 0 && fcp ? fcp.startTime : 0;
  const times = v.targets.map((t) => ({ label: t.label, kind: t.kind, t: v.seen[t.p] == null ? null : Math.max(v.seen[t.p], floor) }));
  const ok = times.filter((x) => x.t != null), missing = times.filter((x) => x.t == null).map((x) => x.label);
  const last = ok.reduce((m, x) => (x.t > (m?.t ?? -1) ? x : m), null), first = ok.reduce((m, x) => (x.t < (m?.t ?? 1e9) ? x : m), null);
  return { n: times.length, first: first && Math.round(first.t), last: last && Math.round(last.t), lastEl: last && `${last.kind} ${last.label}`, gap: first && last ? Math.round(last.t - first.t) : null, missing, ttfb: nav ? Math.round(nav.responseStart) : null, fcp: fcp ? Math.round(fcp.startTime) : null, lcp: Math.round(v.lcp), cls: +v.cls.toFixed(4), proto: nav?.nextHopProtocol };
};

// ---- runner --------------------------------------------------------------------------------------------------------
const browser = await chromium.launch({ channel: 'chrome' });
async function newCtx() {
  const ctx = await browser.newContext({ ...CTX, ignoreHTTPSErrors: true });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  if (MOBILE) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', SLOW_4G); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  return { ctx, page, cdp };
}
const settle = (page, ms) => page.waitForTimeout(ms);
async function discover(base, route, mainOnly, hash) {
  const { ctx, page, cdp } = await newCtx();
  if (MOBILE) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await page.goto(base + route, { waitUntil: 'load', timeout: 90000 }); await settle(page, 4000);
  if (hash) { await page.evaluate((id) => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' }), hash); await settle(page, 3000); }
  const t = await page.evaluate(DISCOVER, mainOnly);
  await ctx.close();
  return t;
}
async function filmstrip(page, cdp, dir, tag) {
  if (!dir) return null;
  fs.mkdirSync(dir, { recursive: true });
  const frames = []; let t0 = null;
  cdp.on('Page.screencastFrame', async (f) => { frames.push({ t: f.metadata.timestamp, data: f.data }); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch {} });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 50, maxWidth: 480, maxHeight: 480, everyNthFrame: 1 });
  return { mark: () => { t0 = Date.now() / 1000; }, stop: async () => { await cdp.send('Page.stopScreencast').catch(() => {}); const keep = frames.filter((f) => f.t >= t0 - 0.05); keep.forEach((f, i) => fs.writeFileSync(path.join(dir, `${tag}_${String(Math.round((f.t - t0) * 1000)).padStart(5, '0')}ms.jpg`), Buffer.from(f.data, 'base64'))); return keep.length; } };
}

const all = [];
const jobs = [];
const list = listArg.split(',');
for (const item of list) {
  if (scenario === 'load') for (const c of COND === 'both' ? ['cold', 'warm'] : [COND]) jobs.push({ kind: 'load', route: item, cond: c });
  if (scenario === 'link') { const [from, to] = item.split(/[>~]/); jobs.push({ kind: 'link', from, to }); }
  if (scenario === 'hash') { const [route, id] = item.split('#'); jobs.push({ kind: 'jump', route, id }); jobs.push({ kind: 'direct', route, id }); }
}
for (const job of jobs) {
  const targets = {};
  for (const [label, base] of BASES) {
    const to = job.kind === 'link' ? job.to : job.route;
    try { targets[label] = await discover(base, to, job.kind === 'link', job.id); } catch (e) { console.log('discover failed, retrying: ' + e.message.split('\n')[0]); targets[label] = await discover(base, to, job.kind === 'link', job.id); }
  }
  for (let r = 1; r <= RUNS; r++) {
    for (const [label, base] of r % 2 ? BASES : [...BASES].reverse()) {
      const tg = targets[label];
      const { ctx, page, cdp } = await newCtx();
      const tag = `${label}_${job.kind}_${(job.route || job.from + '-' + job.to).replace(/\//g, '_') || 'home'}${job.cond ? '_' + job.cond : ''}${job.id ? '_' + job.id : ''}`;
      const fsShot = r === 1 ? await filmstrip(page, cdp, SHOTS, tag) : null;
      let res;
      try {
        if (job.kind === 'load') {
          if (job.cond === 'warm') { await page.goto(base + job.route, { waitUntil: 'load', timeout: 90000 }); await settle(page, 3000); }
          await page.evaluate((t) => sessionStorage.setItem('__vcLoad', JSON.stringify({ targets: t })), tg).catch(async () => { await page.goto(base + '/robots.txt'); await page.evaluate((t) => sessionStorage.setItem('__vcLoad', JSON.stringify({ targets: t })), tg); });
          fsShot?.mark();
          if (job.cond === 'warm') await page.reload({ waitUntil: 'load', timeout: 90000 }); else await page.goto(base + job.route, { waitUntil: 'load', timeout: 90000 });
          await settle(page, MOBILE ? 6000 : 2500);
        } else if (job.kind === 'direct') {
          await page.goto(base + '/robots.txt');
          await page.evaluate((t) => sessionStorage.setItem('__vcLoad', JSON.stringify({ targets: t })), tg);
          fsShot?.mark();
          await page.goto(`${base}${job.route}#${job.id}`, { waitUntil: 'load', timeout: 90000 });
          await settle(page, MOBILE ? 6000 : 2500);
        } else if (job.kind === 'link') {
          // warm: the destination was visited before in this browser (HTTP cache), then the visit starts on the source page
          await page.goto(base + job.to, { waitUntil: 'load', timeout: 90000 }); await settle(page, 1500);
          await page.goto(base + job.from, { waitUntil: 'load', timeout: 90000 }); await settle(page, MOBILE ? 6000 : 3000);
          const sel = `a[href="${job.to}"]`;
          let link = page.locator(sel).filter({ visible: true }).first();
          if (!(await link.count())) link = page.locator(sel).first();   // e.g. inside the closed Markets menu: clicked directly
          if (!(await link.count())) throw new Error('no link ' + sel);
          if (HOVER && await link.isVisible()) { await link.hover(); await page.waitForTimeout(150); }
          await page.evaluate((t) => { window.__vc.targets = t; window.__vc.seen = {}; }, tg);
          fsShot?.mark();
          await link.evaluate((a) => { window.__vc.t0 = performance.now(); window.__vc.on = true; a.click(); });
          await page.waitForURL((u) => u.pathname === job.to, { timeout: 30000 });
          await settle(page, MOBILE ? 5000 : 2000);
        } else if (job.kind === 'jump') {
          await page.goto(base + job.route, { waitUntil: 'load', timeout: 90000 }); await settle(page, MOBILE ? 6000 : 3000);
          await page.evaluate((t) => { window.__vc.targets = t; window.__vc.seen = {}; }, tg);
          fsShot?.mark();
          await page.evaluate((id) => { window.__vc.t0 = performance.now(); window.__vc.on = true; const a = document.querySelector(`a[href="#${id}"]`); if (a) a.click(); else location.hash = id; }, job.id);
          await settle(page, MOBILE ? 4000 : 2000);
        }
        res = await page.evaluate(RESULT);
        if (job.kind !== 'load' && job.kind !== 'direct') { res.ttfb = res.fcp = res.lcp = null; }
      } catch (e) { res = { error: e.message.split('\n')[0] }; }
      if (fsShot) res.frames = await fsShot.stop();
      await ctx.close();
      const row = { label, ...job, run: r, mobile: MOBILE, hover: HOVER, ...res };
      all.push(row);
      console.log(`${label.padEnd(5)} ${job.kind.padEnd(6)} ${(job.route || job.from + '>' + job.to).padEnd(34)} ${(job.cond || job.id || '').padEnd(14)} r${r} first ${String(res.first).padStart(5)} last ${String(res.last).padStart(5)} gap ${String(res.gap).padStart(5)} n ${res.n} lcp ${res.lcp ?? '-'} cls ${res.cls ?? '-'} | ${res.lastEl || res.error || ''}${res.missing?.length ? ' | missing ' + res.missing.length + ': ' + res.missing.slice(0, 3).join('; ') : ''}`);
    }
  }
}
await browser.close();
if (outFile) fs.writeFileSync(outFile, JSON.stringify(all, null, 1));
// medians
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[(s.length - 1) >> 1] : null; };
const groups = {};
for (const r of all) { const k = `${r.kind} ${r.route || r.from + '>' + r.to} ${r.cond || r.id || ''} | ${r.label}`; (groups[k] = groups[k] || []).push(r); }
console.log('\nMEDIANS (slowest)');
for (const [k, v] of Object.entries(groups)) console.log(`${k.padEnd(60)} last ${med(v.map((x) => x.last))} (${Math.max(...v.map((x) => x.last ?? 0))})  first ${med(v.map((x) => x.first))}  gap ${med(v.map((x) => x.gap))} (${Math.max(...v.map((x) => x.gap ?? 0))})  lcp ${med(v.map((x) => x.lcp))}  ttfb ${med(v.map((x) => x.ttfb))}  cls ${Math.max(...v.map((x) => x.cls ?? 0))}  lastEl ${v.map((x) => x.lastEl).filter(Boolean)[0] || ''}`);
