// "What I see" timing from screenshots (CDP screencast, every frame), for the 4173 site and others.
// For each run it records the frames from the clock start (navigation start for reloads, the click for links,
// the jump for section links) and compares each frame with the settled view of the same page:
//   - pixels that keep changing on the settled page by themselves (floating artwork, live chart, pulsing dots)
//     are masked out: two settled screenshots 700 ms apart are compared, every changing pixel (dilated) is ignored;
//   - count-up numbers are masked too (elements whose class contains "stat"/"counter"/"count");
//   first content = first frame in which more than 3 % of the unmasked pixels differ from the previous page/blank;
//   complete      = first frame from which every later frame stays within 1.5 % of the settled frame (unmasked);
//   gap           = complete - first.
// Usage: node scripts/perf/vc2.mjs <base> <out.json> <runs> <scenario> <items> [stripDir]
//   load   items "/,/forex"            cold + warm (VC_COND=cold|warm to pick one)
//   link   items "/~/forex,..."        warm (destination visited before), click with element.click() (no hover)
//   jump   items "/route#id,..."       in-page jump after load (location.hash) and a direct cold visit of route#id
// Env: VC_MOBILE=1 phone 390x844 DPR 3 + Slow 4G + 4x CPU.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import sharp from 'sharp';

const [base, outFile, runsArg = '5', scenario = 'load', itemsArg = '/', stripDir = ''] = process.argv.slice(2);
const MOBILE = process.env.VC_MOBILE === '1', COND = process.env.VC_COND || 'both';
const SLOW_4G = { offline: false, latency: 150 * 3.75, downloadThroughput: (1638.4 * 0.9 * 1024) / 8, uploadThroughput: (750 * 0.9 * 1024) / 8 };
const CTX = MOBILE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };
const W = 200;
const dec = async (b64) => { const { data, info } = await sharp(Buffer.from(b64, 'base64')).resize({ width: W, height: Math.round(W * CTX.viewport.height / CTX.viewport.width), fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
const px = (a, i) => a.data[i] + a.data[i + 1] + a.data[i + 2];
function frac(a, b, mask) { let n = 0, d = 0; for (let p = 0, i = 0; p < a.w * a.h; p++, i += 3) { if (mask[p]) continue; n++; if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 60) d++; } return n ? d / n : 0; }

const browser = await chromium.launch({ channel: 'chrome' });
async function session() {
  const ctx = await browser.newContext({ ...CTX, ignoreHTTPSErrors: true }); const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  if (MOBILE) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', SLOW_4G); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  const frames = []; cdp.on('Page.screencastFrame', (f) => { frames.push({ t: f.metadata.timestamp, d: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  return { ctx, page, cdp, frames };
}
async function settledMask(page, cdp) {
  const shot = async () => (await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 })).data;
  const a = await dec(await shot()); await page.waitForTimeout(700); const b = await dec(await shot()); await page.waitForTimeout(700); const c = await dec(await shot());
  const m = new Uint8Array(a.w * a.h);
  for (let p = 0, i = 0; p < m.length; p++, i += 3) if (Math.abs(px(a, i) - px(b, i)) > 45 || Math.abs(px(b, i) - px(c, i)) > 45) m[p] = 1;
  const rects = await page.evaluate(() => [...document.querySelectorAll('span, div, strong, p, canvas, video, iframe')].filter((e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom <= 0 || r.top >= innerHeight) return false; if (/^(CANVAS|VIDEO|IFRAME)$/.test(e.tagName)) return r.width * r.height < 0.5 * innerWidth * innerHeight; /* count-up numbers: small elements whose own text is a number */ const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim(); return r.width * r.height < 0.03 * innerWidth * innerHeight && /^[<>~+$-]?\s*[\d.,:]+\s*%?$/.test(own); }).map((e) => e.getBoundingClientRect()).map((r) => [r.left / innerWidth, r.top / innerHeight, r.right / innerWidth, r.bottom / innerHeight]));
  for (const [x0, y0, x1, y1] of rects) for (let y = Math.max(0, Math.floor(y0 * a.h)); y < Math.min(a.h, Math.ceil(y1 * a.h)); y++) for (let x = Math.max(0, Math.floor(x0 * a.w)); x < Math.min(a.w, Math.ceil(x1 * a.w)); x++) m[y * a.w + x] = 1;
  const d = new Uint8Array(m); for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) if (m[y * a.w + x]) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < a.h && xx >= 0 && xx < a.w) d[yy * a.w + xx] = 1; }
  return { fin: c, mask: d, masked: d.reduce((s, v) => s + v, 0) / d.length };
}
async function analyse(frames, t0, prevFrame, fin, mask, fcp) {
  // a full load: frames before the new document's first contentful paint still show the previous page
  const fr = frames.filter((f) => f.t >= t0 + (fcp ? fcp / 1000 - 0.012 : -0.01)); const decs = await Promise.all(fr.map((f) => dec(f.d))); const prev = prevFrame ? await dec(prevFrame.d) : null;
  let first = null, complete = null;
  if (fcp && decs.length) first = Math.round((fr[0].t - t0) * 1000);
  for (let i = 0; i < decs.length; i++) { const t = Math.round((fr[i].t - t0) * 1000); if (first == null && prev && frac(decs[i], prev, mask) > 0.03) first = t; }
  for (let i = decs.length - 1; i >= 0; i--) { if (frac(decs[i], fin, mask) > 0.015) { complete = i + 1 < decs.length ? Math.round((fr[i + 1].t - t0) * 1000) : null; break; } if (i === 0) complete = Math.round((fr[0].t - t0) * 1000); }
  return { first: first ?? complete, complete, gap: complete != null && first != null ? Math.max(0, complete - first) : null, fr };
}
async function strip(fr, t0, first, file) {
  if (!file || !fr.length) return;
  const want = [0, 100, 200, 300, 450, 600, 800, 1100].map((x) => (first ?? 0) + x - 100);
  const pick = want.map((w) => fr.reduce((b, f) => (Math.abs((f.t - t0) * 1000 - w) < Math.abs((b.t - t0) * 1000 - w) ? f : b), fr[0]));
  const m = await sharp(Buffer.from(pick[0].d, 'base64')).metadata();
  const comp = await Promise.all(pick.map(async (p, i) => ({ input: await sharp(Buffer.from(p.d, 'base64')).composite([{ input: Buffer.from(`<svg width="${m.width}" height="44"><rect width="160" height="40" fill="black"/><text x="8" y="30" font-size="28" fill="#C5ED51" font-family="Arial">${Math.round((p.t - t0) * 1000)} ms</text></svg>`), top: 0, left: 0 }]).toBuffer(), left: (i % 4) * m.width, top: Math.floor(i / 4) * m.height })));
  await sharp({ create: { width: m.width * 4, height: m.height * 2, channels: 3, background: '#000' } }).composite(comp).png().toFile(file);
}

const jobs = [];
for (const it of itemsArg.split(',')) {
  if (scenario === 'load') for (const c of COND === 'both' ? ['cold', 'warm'] : [COND]) jobs.push({ kind: 'load', route: it, cond: c });
  if (scenario === 'link') { const [from, to] = it.split('~'); jobs.push({ kind: 'link', from, to }); }
  if (scenario === 'jump') { const [route, id] = it.split('#'); jobs.push({ kind: 'jump', route, id }); jobs.push({ kind: 'direct', route, id }); }
}
const all = [];
for (const job of jobs) for (let r = 1; r <= +runsArg; r++) {
  const { ctx, page, cdp, frames } = await session(); let res = {};
  try {
    const target = job.kind === 'link' ? job.to : job.route;
    // settle the destination once in this context (fills the cache for warm/link runs) and build its mask
    if ((job.kind !== 'load' && job.kind !== 'link') || job.cond === 'warm' || (job.kind === 'link' && process.env.VC_NOPRE !== '1')) {   /* VC_NOPRE=1: first visit of the destination */ await page.goto(base + target + (job.kind === 'direct' ? '#' + job.id : ''), { waitUntil: 'load', timeout: 90000 }); await page.waitForTimeout(MOBILE ? 5000 : 2500); }
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: 720, maxHeight: 900, everyNthFrame: 1 });
    let t0;
    if (job.kind === 'load') {
      if (job.cond === 'cold') await page.goto('about:blank'); await page.waitForTimeout(400);
      t0 = Date.now() / 1000;
      if (job.cond === 'warm') await page.reload({ waitUntil: 'load', timeout: 90000 }); else await page.goto(base + job.route, { waitUntil: 'load', timeout: 90000 });
    } else if (job.kind === 'direct') {
      await page.goto('about:blank'); await page.waitForTimeout(400); t0 = Date.now() / 1000;
      await page.goto(`${base}${job.route}#${job.id}`, { waitUntil: 'load', timeout: 90000 });
    } else if (job.kind === 'link') {
      await page.goto(base + job.from, { waitUntil: 'load', timeout: 90000 }); await page.waitForTimeout(MOBILE ? 5000 : 2500);
      // market pages are linked from the header Markets menu, whose links exist only while it is open
      if (!(await page.locator(`a[href="${job.to}"]`).count())) { await page.locator('header button', { hasText: 'Markets' }).first().hover(); await page.waitForTimeout(600); }
      const a = page.locator(`a[href="${job.to}"]`).first(); await a.evaluate((el) => el.scrollIntoView({ block: 'center' })); await page.waitForTimeout(500);
      t0 = Date.now() / 1000; await a.evaluate((el) => el.click());
      await page.waitForURL((u) => u.pathname === job.to, { timeout: 30000 }); await page.evaluate(() => window.scrollTo(0, 0));
    } else if (job.kind === 'jump') {
      await page.goto(base + job.route, { waitUntil: 'load', timeout: 90000 }); await page.waitForTimeout(MOBILE ? 5000 : 2500);
      t0 = Date.now() / 1000; await page.evaluate((id) => { location.hash = id; }, job.id);
    }
    await page.waitForTimeout(MOBILE ? 6000 : 3000);
    await cdp.send('Page.stopScreencast');
    const prev = frames.filter((f) => f.t < t0).pop();
    const { fin, mask, masked } = await settledMask(page, cdp);
    const fcp = job.kind === 'load' || job.kind === 'direct' ? await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime || null) : null;
    const a = await analyse(frames, t0, prev, fin, mask, fcp);
    res = { first: a.first, complete: a.complete, gap: a.gap, masked: +masked.toFixed(2) };
    if (r === 1 && stripDir) { fs.mkdirSync(stripDir, { recursive: true }); await strip(a.fr, t0, a.first, `${stripDir}/${job.kind}_${(target === '/' ? 'home' : target.slice(1)).replace(/\//g, '_')}${job.cond ? '_' + job.cond : ''}${job.id ? '_' + job.id : ''}.png`); }
  } catch (e) { res = { error: e.message.split('\n')[0] }; }
  await ctx.close();
  const row = { ...job, run: r, ...res }; all.push(row);
  console.log(`${job.kind.padEnd(6)} ${(job.route || job.from + '~' + job.to).padEnd(34)} ${(job.cond || job.id || '').padEnd(16)} r${r} first ${res.first} complete ${res.complete} gap ${res.gap} masked ${res.masked} ${res.error || ''}`);
}
await browser.close();
if (outFile) fs.writeFileSync(outFile, JSON.stringify(all, null, 1));
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[(s.length - 1) >> 1] : null; };
console.log('\nMEDIANS (slowest)');
const g = {}; for (const x of all) (g[`${x.kind} ${x.route || x.from + '~' + x.to} ${x.cond || x.id || ''}`] ||= []).push(x);
for (const [k, v] of Object.entries(g)) console.log(`${k.padEnd(56)} complete ${med(v.map((x) => x.complete))} (${Math.max(...v.map((x) => x.complete ?? 0))})  first ${med(v.map((x) => x.first))}  gap ${med(v.map((x) => x.gap))} (${Math.max(...v.map((x) => x.gap ?? 0))})`);
