// What the visitor sees: screenshots of every frame (CDP screencast) from navigation start; "first content" = first
// frame that differs from a blank/previous page in the viewport, "visually complete" = first frame from which the
// viewport stays within 2 % of changed pixels of the settled frame (counters and live animations change a few pixels;
// a missing card, image or text block changes many more). Clock: navigation start (reload) or the click (link).
// Usage: node scripts/perf/visual-complete.mjs <url> <runs> <routes,comma> <out.json> [cold|warm] [stripDir]
//   env VC_MOBILE=1: 390x844 DPR 3, Slow 4G, 4x CPU.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import sharp from 'sharp';

const [base, runsArg = '5', routesArg = '/', outFile = '', cond = 'warm', stripDir = ''] = process.argv.slice(2);
const MOBILE = process.env.VC_MOBILE === '1';
const SLOW_4G = { offline: false, latency: 150 * 3.75, downloadThroughput: (1638.4 * 0.9 * 1024) / 8, uploadThroughput: (750 * 0.9 * 1024) / 8 };
const CTX = MOBILE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } };
const TOL = +(process.env.VC_TOL || 0.08);   // share of changed pixels still counted as "complete" (floating artwork, counters keep moving)
const W = 240;   // frames scaled to this width for comparison
const raw = async (b64) => { const { data, info } = await sharp(Buffer.from(b64, 'base64')).resize({ width: W }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, h: info.height }; };
const diff = (a, b) => { let n = 0; const len = Math.min(a.data.length, b.data.length); for (let i = 0; i < len; i += 3) if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 60) n++; return n / (len / 3); };
const browser = await chromium.launch({ channel: 'chrome' });
const all = [];
for (const route of routesArg.split(',')) for (let r = 1; r <= +runsArg; r++) {
  const ctx = await browser.newContext({ ...CTX, ignoreHTTPSErrors: true });
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  if (MOBILE) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', SLOW_4G); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  if (cond === 'warm') { await page.goto(base + route, { waitUntil: 'load' }); await page.waitForTimeout(1500); } else await page.goto('about:blank');
  const frames = [];
  cdp.on('Page.screencastFrame', (f) => { frames.push({ t: f.metadata.timestamp, d: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: 720, maxHeight: 720, everyNthFrame: 1 });
  await page.waitForTimeout(300);
  const t0 = Date.now() / 1000;
  if (cond === 'warm') await page.reload({ waitUntil: 'load' }); else await page.goto(base + route, { waitUntil: 'load' });
  await page.waitForTimeout(MOBILE ? 6000 : 2500);
  await cdp.send('Page.stopScreencast');
  const fr = frames.filter((f) => f.t >= t0 - 0.02);
  const before = frames.filter((f) => f.t < t0).pop();
  const dec = await Promise.all(fr.map((f) => raw(f.d)));
  const fin = dec[dec.length - 1], prev = before ? await raw(before.d) : null;
  let first = null, complete = null;
  for (let i = 0; i < dec.length; i++) {
    const t = Math.round((fr[i].t - t0) * 1000);
    if (first == null && prev && diff(dec[i], prev) > 0.02 && diff(dec[i], fin) < 0.85) first = t;
    if (complete == null && dec.slice(i).every((d) => diff(d, fin) < TOL)) complete = t;
  }
  if (first == null) first = complete;
  const row = { route, cond, run: r, first, complete, gap: complete != null && first != null ? complete - first : null, frames: fr.length };
  all.push(row);
  console.log(`${route.padEnd(14)} ${cond} r${r} first ${first} complete ${complete} gap ${row.gap}`);
  if (stripDir && r === 1) {
    fs.mkdirSync(stripDir, { recursive: true });
    const want = [first, ...[100, 200, 300, 400, 500, 700].map((x) => (first ?? 0) + x)];
    const pick = want.map((w) => fr.reduce((b, f) => (Math.abs((f.t - t0) * 1000 - w) < Math.abs((b.t - t0) * 1000 - w) ? f : b), fr[0]));
    const m = await sharp(Buffer.from(pick[0].d, 'base64')).metadata();
    const comp = await Promise.all(pick.map(async (p, i) => ({ input: await sharp(Buffer.from(p.d, 'base64')).composite([{ input: Buffer.from(`<svg width="${m.width}" height="44"><rect width="150" height="40" fill="black"/><text x="8" y="30" font-size="28" fill="#C5ED51" font-family="Arial">${Math.round((p.t - t0) * 1000)} ms</text></svg>`), top: 0, left: 0 }]).toBuffer(), left: (i % 4) * m.width, top: Math.floor(i / 4) * m.height })));
    await sharp({ create: { width: m.width * 4, height: m.height * 2, channels: 3, background: '#000' } }).composite(comp).png().toFile(`${stripDir}/${(route.slice(1) || 'home').replace(/\//g, '_')}_${cond}.png`);
  }
  await ctx.close();
}
await browser.close();
if (outFile) fs.writeFileSync(outFile, JSON.stringify(all, null, 1));
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[(s.length - 1) >> 1] : null; };
console.log('\nMEDIANS (slowest)');
for (const route of routesArg.split(',')) { const v = all.filter((x) => x.route === route); console.log(`${route.padEnd(14)} ${cond} first ${med(v.map((x) => x.first))} complete ${med(v.map((x) => x.complete))} (${Math.max(...v.map((x) => x.complete ?? 0))}) gap ${med(v.map((x) => x.gap))} (${Math.max(...v.map((x) => x.gap ?? 0))})`); }
