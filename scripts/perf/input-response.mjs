// Input → first visible response (menu, tabs, accordion, dialog, table of contents), and whether the FIRST click works.
// Per control: the page is loaded, then the control is clicked either "settled" (2.5 s after load) or "early" (as soon
// as it is painted, before the page's scripts may be ready). Response = the first frame after the click that contains
// a DOM change under the control's area of effect (MutationObserver on the document, then two animation frames, i.e.
// the frame that shows it has been produced). Runs alternate between the labels.
// Usage: node scripts/perf/input-response.mjs <label=url[,label=url]> <out.json> <runs> <timing early|settled>
// Env: VC_MOBILE=1 phone (390x844 DPR 3, Slow 4G, 4x CPU).
import { chromium } from '@playwright/test';
import fs from 'node:fs';

const [basesArg, outFile, runsArg = '5', timing = 'settled'] = process.argv.slice(2);
const BASES = basesArg.split(',').map((b) => b.split('='));
const MOBILE = process.env.VC_MOBILE === '1';
const SLOW_4G = { offline: false, latency: 150 * 3.75, downloadThroughput: (1638.4 * 0.9 * 1024) / 8, uploadThroughput: (750 * 0.9 * 1024) / 8 };
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const CTX = MOBILE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA } : { viewport: { width: 1440, height: 900 } };
const CONTROLS = MOBILE ? [
  { name: 'mobile menu', route: '/', sel: '[aria-label="Toggle navigation menu"]' },
  { name: 'CTA dialog', route: '/forex', sel: 'main button:has-text("Start Trading")' },
  { name: 'FAQ accordion', route: '/account-type', sel: 'main button[aria-expanded]', scroll: true },
] : [
  { name: 'Markets menu', route: '/', sel: 'header button[aria-expanded]' },
  { name: 'CTA dialog', route: '/forex', sel: 'main button:has-text("Start Trading")' },
  { name: 'FAQ accordion', route: '/account-type', sel: 'main button[aria-expanded="false"]', scroll: true },
  { name: 'terms TOC', route: '/terms', sel: 'main ul li:nth-child(5) button', scroll: true },
];
const INIT = () => { window.__ir = { t0: 0, t1: 0, armed: false }; new MutationObserver(() => { const v = window.__ir; if (v.armed && !v.t1) { v.armed = false; requestAnimationFrame(() => requestAnimationFrame(() => { v.t1 = performance.now(); })); } }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true }); };
const browser = await chromium.launch({ channel: 'chrome' });
const all = [];
for (const c of CONTROLS) for (let r = 1; r <= +runsArg; r++) for (const [label, base] of r % 2 ? BASES : [...BASES].reverse()) {
  const ctx = await browser.newContext({ ...CTX, ignoreHTTPSErrors: true });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  if (MOBILE) { const cdp = await ctx.newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', SLOW_4G); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  let res;
  try {
    await page.goto(base + c.route, { waitUntil: timing === 'early' ? 'commit' : 'load', timeout: 90000 });
    const el = page.locator(c.sel).first();
    await el.waitFor({ state: c.scroll ? 'attached' : 'visible', timeout: 60000 });
    if (timing === 'settled') await page.waitForTimeout(MOBILE ? 5000 : 2500);
    if (c.scroll) { await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(timing === 'settled' ? 1200 : 0); }
    const hydrated = await el.evaluate((n) => Object.keys(n).some((k) => k.startsWith('__reactProps$')));
    await page.evaluate(() => { const v = window.__ir; v.t1 = 0; v.armed = true; v.t0 = performance.now(); });
    if (MOBILE) await el.tap(); else await el.click();
    await page.waitForFunction(() => window.__ir.t1 > 0, null, { timeout: 5000 }).catch(() => {});
    const t = await page.evaluate(() => (window.__ir.t1 ? Math.round(window.__ir.t1 - window.__ir.t0) : null));
    res = { ms: t, hydratedAtClick: hydrated };
  } catch (e) { res = { error: e.message.split('\n')[0] }; }
  await ctx.close();
  all.push({ label, control: c.name, route: c.route, timing, run: r, ...res });
  console.log(`${label.padEnd(5)} ${c.name.padEnd(18)} ${timing} r${r} ${res.ms ?? '-'} ms ${res.hydratedAtClick === false ? '(before scripts)' : ''} ${res.error || ''}`);
}
await browser.close();
if (outFile) fs.writeFileSync(outFile, JSON.stringify(all, null, 1));
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[(s.length - 1) >> 1] : null; };
console.log('\nMEDIANS (slowest, responded/runs)');
const g = {}; for (const x of all) (g[`${x.control} | ${x.label}`] ||= []).push(x);
for (const [k, v] of Object.entries(g)) console.log(`${k.padEnd(34)} ${med(v.map((x) => x.ms))} ms (${Math.max(...v.map((x) => x.ms ?? 0))})  ${v.filter((x) => x.ms != null).length}/${v.length}`);
