// Does a page's content ever appear before its original background? (4173 site, 2026-11-26)
// Records every frame (CDP screencast) from the click / navigation start and classifies each frame against the
// destination's settled view:
//   content pixels = pixels inside the destination hero's text/image elements that differ from the previous view;
//   background pixels = pixels of the hero outside every content element that differ from the previous view AND from
//                       the hero's plain colour (= the artwork), not moving on the settled page (masked);
//   a frame "has content" when >= 30 % of the content pixels match the settled view, "has background" when
//   >= 85 % of the background pixels do. together = first frame with both; early = frames with content but
//   no background (must be 0); drops = frames after `together` where the background stops matching (swap/flash).
// Usage: node scripts/perf/bg-together.mjs <base> <out.json> <scenario> <items> [runs] [stripDir]
//   scenario nav     items "/stock~/metals,..."  hover the link like a visitor (150 ms) then click; NAV_NOHOVER=1 clicks at once
//            direct  items "/metals,..."         cold (new profile) and warm (cached) direct visits
//            back    items "/stock~/metals"      nav, then Back, then Forward
//            rapid   items "/stock~/metals~/indices" click the first link and, 60 ms later, the second
// Env: BG_MOBILE=1 phone 390x844 DPR 3 + Slow 4G + 4x CPU; BG_DPR=1.25 desktop scaling; BG_SLOW=1 desktop on Slow 4G.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import sharp from 'sharp';

const [base, outFile, scenario = 'nav', itemsArg = '/stock~/metals', runsArg = '3', stripDir = ''] = process.argv.slice(2);
const MOBILE = process.env.BG_MOBILE === '1', DPR = +(process.env.BG_DPR || 1), SLOW = process.env.BG_SLOW === '1', NOHOVER = process.env.NAV_NOHOVER === '1';
const SLOW_4G = { offline: false, latency: 150 * 3.75, downloadThroughput: (1638.4 * 0.9 * 1024) / 8, uploadThroughput: (750 * 0.9 * 1024) / 8 };
const CTX = MOBILE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: DPR };
const W = 240, H = Math.round(W * CTX.viewport.height / CTX.viewport.width);
const dec = async (b64) => (await sharp(Buffer.from(b64, 'base64')).resize({ width: W, height: H, fit: 'fill' }).removeAlpha().raw().toBuffer());
const diff = (a, b, i) => Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
async function session() {
  const ctx = await browser.newContext({ ...CTX }); const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  if (MOBILE || SLOW) await cdp.send('Network.emulateNetworkConditions', SLOW_4G);
  if (MOBILE) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const s = { ctx, page, cdp, frames: [], on: false };
  cdp.on('Page.screencastFrame', (f) => { if (s.on) s.frames.push({ t: f.metadata.timestamp, d: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: CTX.viewport.width, maxHeight: CTX.viewport.height, everyNthFrame: 1 });
  return s;
}
const shot = async (s) => dec((await s.cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 })).data);
const settle = (page, ms) => page.waitForTimeout(ms);

// the destination's reference: settled view + content / background pixel sets
async function reference(s, prev) {
  await settle(s.page, MOBILE ? 6000 : 4000);
  const a = await shot(s); await settle(s.page, 600); const b = await shot(s); await settle(s.page, 600); const fin = await shot(s);
  const info = await s.page.evaluate(() => {
    const vis = (e) => !e.closest('[hidden]') && e.getClientRects().length > 0;
    const hero = [...document.querySelectorAll('[class*="__herobanner"], main section, section, main > div')].find((e) => { if (!vis(e)) return false; const q = e.getBoundingClientRect(); return q.height > 200 && q.top < innerHeight * 0.5 && q.bottom > 0; }) || [...document.querySelectorAll('section')].find(vis) || document.querySelector('section');
    const box = (e) => { const q = e.getBoundingClientRect(); return [q.left / innerWidth, q.top / innerHeight, q.right / innerWidth, q.bottom / innerHeight]; };
    const content = [...hero.querySelectorAll('h1, h2, h3, p, a, button, img, span, li, [class*="card"], [class*="Card"]')]
      .filter((e) => { const q = e.getBoundingClientRect(); return q.width > 2 && q.height > 2 && q.bottom > 0 && q.top < innerHeight && !e.closest('[aria-hidden="true"]'); }).map(box);
    const headline = hero.querySelector('h1');
    const headlineBox = headline ? box(headline) : null;
    const header = document.querySelector('header'); const hb = header ? box(header) : null;
    const c = getComputedStyle(hero).backgroundColor.match(/\d+/g).map(Number);
    return { hero: box(hero), content, headline: headlineBox, header: hb, base: c, path: location.pathname };
  });
  const inRect = (x, y, [x0, y0, x1, y1]) => x >= x0 * W - 2 && x <= x1 * W + 2 && y >= y0 * H - 2 && y <= y1 * H + 2;
  const cont = [], bg = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3;
    if (diff(a, b, i) > 45 || diff(b, fin, i) > 45) continue;                  // moving on the settled page
    if (!inRect(x, y, info.hero) || (info.header && inRect(x, y, info.header))) continue;
    if (prev && diff(fin, prev, i) <= 60) continue;                            // same as the previous view: tells nothing
    const inContent = info.content.some((r) => inRect(x, y, r));
    // Bright headline pixels identify destination text without counting large dark blocks or the open menu.
    const bright = Math.max(fin[i], fin[i + 1], fin[i + 2]) >= 165
      && Math.min(fin[i], fin[i + 1], fin[i + 2]) >= 45;
    if (info.headline && inRect(x, y, info.headline) && bright) cont.push(i);
    else if (!inContent && (Math.abs(fin[i] - info.base[0]) + Math.abs(fin[i + 1] - info.base[1]) + Math.abs(fin[i + 2] - info.base[2]) > 45)) bg.push(i);
  }
  return { fin, cont, bg, info };
}
function classify(frames, t0, ref, decs) {
  const out = [];
  for (let k = 0; k < frames.length; k++) {
    const d = decs[k];
    const m = (set) => set.length ? set.filter((i) => diff(d, ref.fin, i) <= 60).length / set.length : 0;
    out.push({ t: Math.round((frames[k].t - t0) * 1000), c: +m(ref.cont).toFixed(2), b: +m(ref.bg).toFixed(2) });
  }
  let together = null, firstContent = null, early = 0, drops = 0;
  for (const f of out) {
    const hasC = f.c >= 0.3, hasB = f.b >= 0.85;
    if (hasC && firstContent == null) firstContent = f.t;
    if (hasC && !hasB && together == null) early++;
    if (together == null && hasC && hasB) together = f.t;
    else if (together != null && f.b < 0.7) drops++;
  }
  return { together, firstContent, early, drops, nCont: ref.cont.length, nBg: ref.bg.length, frames: out };
}
async function strip(frames, t0, file, reveal) {
  if (!file || !frames.length) return;
  const boundary = frames.findIndex(frame => (frame.t - t0) * 1000 >= reveal);
  const pick = boundary < 0 ? frames.slice(-12) : frames.slice(Math.max(0, boundary - 5), boundary + 7);
  const m = await sharp(Buffer.from(pick[0].d, 'base64')).metadata(); const sw = Math.round(m.width / 2), sh = Math.round(m.height / 2);
  const comp = await Promise.all(pick.map(async (p, i) => ({ input: await sharp(Buffer.from(p.d, 'base64')).resize(sw, sh).composite([{ input: Buffer.from(`<svg width="${sw}" height="34"><rect width="130" height="32" fill="black"/><text x="6" y="24" font-size="22" fill="#C5ED51" font-family="Arial">${Math.round((p.t - t0) * 1000)} ms</text></svg>`), top: 0, left: 0 }]).toBuffer(), left: (i % 4) * sw, top: Math.floor(i / 4) * sh })));
  await sharp({ create: { width: sw * 4, height: sh * Math.ceil(pick.length / 4), channels: 3, background: '#000' } }).composite(comp).jpeg({ quality: 70 }).toFile(file);
}
// a visible link to `dest`, opening a header menu by hovering it when needed
async function findLink(page, dest) {
  const vis = async () => page.evaluate((d) => { const a = [...document.querySelectorAll(`a[href="${d}"]`)].find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(e).visibility !== 'hidden'; }); if (!a) return null; const r = a.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, dest);
  let p = await vis(); if (p) return p;
  if (MOBILE) { const t = page.locator('button[aria-label="Toggle navigation menu"]').first(); await t.click(); await page.waitForTimeout(700); p = await vis(); if (p) return p;
    const mk = page.locator('[class*="mobileMarketsBtn"]').first(); if (await mk.count()) { await mk.click(); await page.waitForTimeout(600); } return vis(); }
  for (const label of ['Markets', 'Company', 'Partners', 'Platforms', 'Trading']) {
    const b = page.locator('header').getByText(label, { exact: true }).first();
    if (!(await b.count())) continue;
    const bb = await b.boundingBox(); if (!bb) continue;
    await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.waitForTimeout(450);
    p = await vis(); if (p) return p;
  }
  return null;
}
const results = [];
async function go(s, url) { await s.page.goto(base + url, { waitUntil: 'load', timeout: 90000 }); }

for (let run = 0; run < +runsArg; run++) for (const item of itemsArg.split(',')) {
  const parts = item.split('~');
  if (scenario === 'direct') {
    for (const cond of ['cold', 'warm']) {
      const s = await session();
      if (cond === 'warm') { await go(s, parts[0]); await settle(s.page, 1500); await go(s, '/privacy-policy'); await settle(s.page, 800); }
      else await go(s, '/privacy-policy').catch(() => {});
      await settle(s.page, 500);
      const prev = await shot(s);
      s.on = true; const t0 = Date.now() / 1000; await go(s, parts[0]);
      const ref = await reference(s, prev); s.on = false;
      const fr = s.frames.filter((f) => f.t >= t0 - 0.02).sort((a,b) => a.t - b.t); const decs = await Promise.all(fr.map((f) => dec(f.d)));
      const r = classify(fr, t0, ref, decs);
      const marks = await s.page.evaluate(() => performance.getEntriesByType('mark').filter((m) => /^fx-(?:bg|art)/.test(m.name)).map((m) => [m.name, Math.round(m.startTime)]));
      const fcp = await s.page.evaluate(() => Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0));
      results.push({ scenario, cond, item, run, together: r.together, firstContent: r.firstContent, early: r.early, drops: r.drops, fcp, marks, nCont: r.nCont, nBg: r.nBg });
      console.log(JSON.stringify(results.at(-1)));
      if (stripDir) await strip(fr, t0, `${stripDir}/direct-${cond}${parts[0].replace(/\//g, '_') || '_home'}-run${run + 1}.jpg`, r.together);
      await s.ctx.close();
    }
    continue;
  }
  // nav / back / rapid
  const s = await session();
  await go(s, parts[0]); await settle(s.page, MOBILE ? 5000 : 3000);
  const target = scenario === 'rapid' ? parts[2] : parts[1];
  const prev = await shot(s);   // the source page itself, before any menu is opened
  const pos = await findLink(s.page, parts[1]);
  if (!pos) { console.log('no visible link', item); results.push({ scenario, item, run, error: 'no link' }); await s.ctx.close(); continue; }
  await s.page.evaluate(() => { window.__paths = []; const f = () => { const p = location.pathname, h = document.querySelector('main section img[src*="_3d"], main section img[src*="-img"]'); window.__paths.push(p + '|' + (h ? h.getAttribute('src').split('/').pop() : '')); if (window.__paths.length < 4000) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  s.on = true; let t0;
  if (scenario === 'rapid') {
    t0 = Date.now() / 1000;
    await s.page.evaluate(([a, b]) => { const l = (d) => { let x = document.querySelector(`a[href="${d}"]`); if (!x) { x = document.createElement('a'); x.href = d; document.body.appendChild(x); } return x; }; l(a).click(); setTimeout(() => l(b).click(), 60); }, [parts[1], parts[2]]);
  } else if (NOHOVER || MOBILE) {
    if (MOBILE) { t0 = Date.now() / 1000; await s.page.touchscreen.tap(pos[0], pos[1]); }
    else { t0 = Date.now() / 1000; await s.page.evaluate((d) => [...document.querySelectorAll(`a[href="${d}"]`)].find((e) => e.getBoundingClientRect().width > 0).click(), parts[1]); }
  } else {
    await s.page.mouse.move(pos[0], pos[1]); await settle(s.page, 150);
    t0 = Date.now() / 1000; await s.page.mouse.down(); await s.page.mouse.up();
  }
  await s.page.waitForURL((u) => u.pathname === target, { timeout: 30000 }).catch(() => {});
  const ref = await reference(s, prev); s.on = false;
  let fr = s.frames.filter((f) => f.t >= t0 - 0.02).sort((a,b) => a.t - b.t); let decs = await Promise.all(fr.map((f) => dec(f.d)));
  const r = classify(fr, t0, ref, decs);
  const paths = await s.page.evaluate(() => [...new Set(window.__paths)]);
  const marks = await s.page.evaluate(() => performance.getEntriesByType('mark').filter((m) => /^fx-(?:bg|art)/.test(m.name)).map((m) => [m.name, Math.round(m.startTime)]));
  const row = { scenario, item, run, mode: MOBILE ? 'tap' : NOHOVER ? 'click-no-hover' : 'hover-click', together: r.together, firstContent: r.firstContent, early: r.early, drops: r.drops, nCont: r.nCont, nBg: r.nBg, paths, final: ref.info.path };
  if (scenario === 'rapid') row.wrongPageShown = paths.some((p) => p.startsWith(parts[1] + '|'));
  if (stripDir) await strip(fr, t0, `${stripDir}/${scenario}${item.replace(/[\/~]/g, '_')}-run${run + 1}.jpg`, r.together);
  if (scenario === 'back') {
    // Back to the source page, then Forward to the destination
    for (const [dir, dest] of [['back', parts[0]], ['forward', parts[1]]]) {
      const pv = await shot(s); s.frames = []; s.on = true; const t1 = Date.now() / 1000;
      if (dir === 'back') await s.page.goBack(); else await s.page.goForward();
      await s.page.waitForURL((u) => u.pathname === dest, { timeout: 30000 }).catch(() => {});
      const rf = await reference(s, pv); s.on = false;
      fr = s.frames.filter((f) => f.t >= t1 - 0.02); decs = await Promise.all(fr.map((f) => dec(f.d)));
      const q = classify(fr, t1, rf, decs);
      row[dir] = { together: q.together, firstContent: q.firstContent, early: q.early, drops: q.drops, final: rf.info.path };
    }
  }
  row.marks = marks;
  results.push(row); console.log(JSON.stringify(row));
  await s.ctx.close();
}
fs.writeFileSync(outFile, JSON.stringify({ base, scenario, mobile: MOBILE, dpr: DPR, slow: SLOW, results }, null, 1));
await browser.close();
