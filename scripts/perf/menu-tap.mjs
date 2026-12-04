// Mobile menu: tap -> visibly open menu, on a cold throttled phone (Slow 4G + 4x CPU, as first-screen.mjs), plus what
// state the menu is in once the page has hydrated.
//
// Tap -> open is measured in the page: tap time = event.timeStamp of the tap's first touchstart/pointerdown (when the
// browser received the input, so time the tap waited for a busy main thread counts); open = the menu's state change
// (MutationObserver on the header, or the popover's beforetoggle), then two requestAnimationFrame callbacks: the
// second one runs once the frame that contains the open menu has been produced ("open frame").
//
// Usage: node scripts/perf/menu-tap.mjs <label=url[,label=url...]> [runs=5] [scenario=early] [page=/] [out.json]
// Labels are run alternately (A,B,B,A,A,B...), each run in a fresh browser + context, cold cache.
// Scenarios:
//   early   one tap on the menu button as soon as it is painted (first contentful paint + button laid out)
//   double  two taps 250 ms apart, as soon as painted (the menu must end closed)
//   during  one tap while React is hydrating (React root exists, header not hydrated yet), if that window is caught
//   settled one tap 1.5 s after the header has hydrated and the load event
//   key     keyboard as soon as painted: Tab to the button, Enter, Tab, Escape; then the same after hydration
//   cta     early tap, then "Open Live Account" in the menu as soon as it is open (before JS where the menu allows)
//   link    early tap, then the menu's "Blog" link as soon as the menu is open: time until /blog has loaded
// Options (env): MENU_RM=1 prefers-reduced-motion; MENU_SLOW=0 no throttling.
import { chromium } from '@playwright/test';
import fs from 'node:fs';

const [basesArg = 'run=http://127.0.0.1:3520', runsArg = '5', scenario = 'early', page0 = '/', outFile = ''] = process.argv.slice(2);
const BASES = basesArg.split(',').map((b) => (b.includes('=') ? b.split('=') : ['run', b]));
const RUNS = +runsArg;
const SLOW_4G = { offline: false, latency: 150 * 3.75, downloadThroughput: (1638.4 * 0.9 * 1024) / 8, uploadThroughput: (750 * 0.9 * 1024) / 8 };
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const BTN = '[aria-label="Toggle navigation menu"]';

// in-page instrumentation, installed before any page script
const INIT = () => {
  const M = (window.__menu = { taps: [], states: [], marks: {}, refs: null, anim: [] });
  // a replayed opening animation (cancel + start again) would show as a flicker of the menu
  for (const type of ['animationstart', 'animationcancel', 'animationend']) {
    addEventListener(type, (e) => {
      const t = e.target;
      if (t && (t.id === 'fx-mobile-menu' || /mobileBackdrop/.test(t.className))) M.anim.push((t.id ? 'drawer' : 'backdrop') + ':' + type.slice(9) + '@' + Math.round(performance.now()));
    }, true);
  }
  const has = (o, p) => !!o && Object.keys(o).some((k) => k.startsWith(p));
  const btn = () => document.querySelector('[aria-label="Toggle navigation menu"]');
  const isOpen = () => {
    const d = document.getElementById('fx-mobile-menu');
    if (!d) return false;
    if (d.hasAttribute('popover')) { try { if (!d.matches(':popover-open')) return false; } catch { return false; } }
    return getComputedStyle(d).display !== 'none' && d.getBoundingClientRect().height > 0;
  };
  M.isOpen = isOpen;
  let last = false;
  const record = (open, why) => {
    if (open === last) return;
    last = open;
    const rec = { open, t: performance.now(), why, frame: null };
    M.states.push(rec);
    requestAnimationFrame(() => requestAnimationFrame(() => { rec.frame = performance.now(); }));
  };
  // the popover's state is tracked by its beforetoggle event only (a DOM-triggered check could run between
  // beforetoggle and the moment the browser actually shows it)
  const check = (why) => { const d = document.getElementById('fx-mobile-menu'); if (d && d.hasAttribute('popover')) return; record(isOpen(), why); };
  // popover: beforetoggle runs synchronously just before the browser shows/hides it
  // (Chrome also fires it when React removes the popover attribute at the takeover; the drawer then stays rendered by
  // React - the attribute is already gone at that point - so that one is not a close)
  addEventListener('beforetoggle', (e) => {
    const t = e.target;
    if (!t || t.id !== 'fx-mobile-menu') return;
    if (e.newState === 'closed' && !t.hasAttribute('popover')) { M.takeoverToggle = performance.now(); return; }
    record(e.newState === 'open', 'popover');
  }, true);
  let header = null;
  const mo = new MutationObserver((recs) => {
    if (!header) {
      header = document.querySelector('[data-fx-header]');
      if (!header) return;
      mo.disconnect();
      mo.observe(header, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'popover', 'aria-expanded', 'style'] });
      return;
    }
    if (recs.length) check('dom');
  });
  mo.observe(document, { childList: true, subtree: true });
  const inMenu = (t) => t && t.closest && t.closest('[aria-label="Toggle navigation menu"], #fx-mobile-menu, [class*="mobileBackdrop"]');
  for (const type of ['touchstart', 'pointerdown', 'keydown', 'click']) {
    addEventListener(type, (e) => {
      if (type !== 'keydown' && !inMenu(e.target)) return;
      if (type === 'keydown' && !['Enter', ' ', 'Escape'].includes(e.key)) return;
      const b = btn();
      M.taps.push({ type, key: e.key, ts: e.timeStamp, at: performance.now(), on: e.target && e.target.closest && e.target.closest('#fx-mobile-menu') ? 'drawer' : (e.target && e.target.closest && e.target.closest('[aria-label="Toggle navigation menu"]') ? 'button' : 'other'),
        root: has(document, '__reactContainer$'), btnHydrated: has(b, '__reactProps$'), native: !!b && b.hasAttribute('popovertarget'), openBefore: isOpen() });
      if (!M.refs) { const main = document.querySelector('main'); M.refs = { header: document.querySelector('[data-fx-header]'), main, section: main && main.querySelector('section') }; }
    }, true);
  }
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') M.marks.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
  const iv = setInterval(() => {
    const b = btn();
    if (!M.marks.root && has(document, '__reactContainer$')) M.marks.root = performance.now();
    if (!M.marks.btnHydrated && has(b, '__reactProps$')) M.marks.btnHydrated = performance.now();
    if (!M.marks.reactOwns && b && has(b, '__reactProps$') && !b.hasAttribute('popovertarget') && b.hasAttribute('aria-expanded')) M.marks.reactOwns = performance.now();
    if (M.marks.reactOwns && M.marks.root) clearInterval(iv);
  }, 25);
  addEventListener('load', () => { M.marks.load = performance.now(); });
};

const SUMMARY = () => {
  const M = window.__menu;
  const b = document.querySelector('[aria-label="Toggle navigation menu"]');
  const d = document.getElementById('fx-mobile-menu');
  const has = (o, p) => !!o && Object.keys(o).some((k) => k.startsWith(p));
  const main = document.querySelector('main');
  return {
    nav: performance.getEntriesByType('navigation')[0]?.nextHopProtocol,
    marks: M.marks, taps: M.taps, states: M.states, anim: M.anim, takeoverToggle: M.takeoverToggle,
    final: { open: M.isOpen(), drawerInDom: !!d, popover: !!d && d.hasAttribute('popover'), ariaExpanded: b && b.getAttribute('aria-expanded'),
      btnActive: !!b && /__active/.test(b.className), icons: b ? b.querySelectorAll('svg').length : 0, reactOwns: has(b, '__reactProps$') && !b.hasAttribute('popovertarget'),
      focus: document.activeElement && (document.activeElement.getAttribute('aria-label') || document.activeElement.tagName) },
    sameNodes: M.refs ? { header: M.refs.header === document.querySelector('[data-fx-header]'), main: M.refs.main === main, section: !!M.refs.section && M.refs.section === (main && main.querySelector('section')) } : null,
  };
};

async function waitPainted(page) {
  await page.waitForFunction((sel) => {
    const b = document.querySelector(sel);
    return !!b && performance.getEntriesByName('first-contentful-paint').length > 0 && b.getBoundingClientRect().width > 0;
  }, BTN, { polling: 'raf', timeout: 45000 });
}
async function tapCenter(page, locator) {
  const box = await locator.boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
const waitOpenState = (page, open, ms = 15000) => page.waitForFunction((o) => window.__menu.isOpen() === o, open, { timeout: ms, polling: 100 }).then(() => true, () => false);
const waitOwned = (page) => page.waitForFunction(() => { const m = window.__menu.marks; return !!m.btnHydrated && !!m.load && (!document.querySelector('[popovertarget]')); }, null, { timeout: 45000, polling: 100 });

async function runOnce(label, base, run) {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--site-per-process'] });
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA,
    reducedMotion: process.env.MENU_RM === '1' ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 160)));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_ABORTED|net::ERR_FAILED/.test(m.text())) errors.push('console: ' + m.text().slice(0, 160)); });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  if (process.env.MENU_SLOW !== '0') { await cdp.send('Network.emulateNetworkConditions', SLOW_4G); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  await page.addInitScript(INIT);
  const out = { label, run, scenario, steps: {} };
  await page.goto(base + page0, { waitUntil: 'commit' });
  const btn = page.locator(BTN);
  const drawer = page.locator('#fx-mobile-menu');

  if (scenario === 'link') {
    await waitPainted(page);
    await tapCenter(page, btn);
    if (await waitOpenState(page, true)) {
      const link = drawer.getByRole('link', { name: 'Blog' });
      await link.waitFor({ state: 'visible', timeout: 5000 });
      out.steps.linkTapBeforeReact = await page.evaluate(() => !document.querySelector('[aria-label="Toggle navigation menu"]')?.hasAttribute('aria-expanded'));
      out.taps = await page.evaluate(() => window.__menu.taps); out.states = await page.evaluate(() => window.__menu.states);
      out.marks = await page.evaluate(() => window.__menu.marks);
      out.nav = await page.evaluate(() => performance.getEntriesByType('navigation')[0]?.nextHopProtocol);
      const t0 = Date.now();
      await tapCenter(page, link);
      out.steps.blogLoaded = await page.waitForURL(/\/blog$/, { timeout: 30000, waitUntil: 'domcontentloaded' }).then(() => Date.now() - t0, () => null);
    }
    out.final = {}; out.anim = []; out.sameNodes = null; out.errors = errors;
    await ctx.close(); await browser.close();
    return out;
  }
  if (scenario === 'early' || scenario === 'double' || scenario === 'cta') {
    await waitPainted(page);
    const box = await btn.boundingBox();
    const at = [box.x + box.width / 2, box.y + box.height / 2];
    await page.touchscreen.tap(...at);
    if (scenario === 'double') {   // the same spot again (with the menu open, the backdrop covers the button, as before)
      await page.waitForTimeout(250);
      await page.touchscreen.tap(...at);
      await page.waitForFunction(() => window.__menu.states.length >= 2, null, { timeout: 20000, polling: 100 }).catch(() => {});
    }
    if (scenario === 'cta') {
      const opened = await waitOpenState(page, true);
      if (opened) {
        const cta = drawer.getByRole('button', { name: 'Open Live Account' });
        await cta.waitFor({ state: 'visible', timeout: 5000 });
        out.steps.ctaTap = await page.evaluate(() => performance.now());
        out.steps.ctaTapBeforeReact = await page.evaluate(() => !document.querySelector('[aria-label="Toggle navigation menu"]')?.hasAttribute('aria-expanded'));
        await tapCenter(page, cta);
        const ok = await page.getByRole('dialog').waitFor({ state: 'visible', timeout: 20000 }).then(() => true, () => false);
        out.steps.dialog = ok ? Math.round((await page.evaluate(() => performance.now())) - out.steps.ctaTap) : null;
      }
    } else if (scenario === 'early') {
      await waitOpenState(page, true);
    }
  } else if (scenario === 'during') {
    // tap in the window between React's root being created and the header being hydrated
    await waitPainted(page);
    const box = await btn.boundingBox();
    out.steps.caught = await page.waitForFunction(() => {
      const has = (o, p) => !!o && Object.keys(o).some((k) => k.startsWith(p));
      return has(document, '__reactContainer$') && !has(document.querySelector('[aria-label="Toggle navigation menu"]'), '__reactProps$');
    }, null, { polling: 'raf', timeout: 45000 }).then(() => true, () => false);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await waitOpenState(page, true);
  } else if (scenario === 'settled') {
    await waitOwned(page);
    await page.waitForTimeout(1500);
    await tapCenter(page, btn);
    await waitOpenState(page, true);
  } else if (scenario === 'key') {
    await waitPainted(page);
    const k = out.steps.keyEarly = {};
    let reached = false;
    for (let i = 0; i < 8 && !reached; i++) { await page.keyboard.press('Tab'); reached = await page.evaluate((s) => document.activeElement?.matches(s), BTN); }
    k.reachedByTab = reached;
    k.beforeReact = await page.evaluate(() => !document.querySelector('[aria-label="Toggle navigation menu"]')?.hasAttribute('aria-expanded'));
    await page.keyboard.press('Enter');
    k.openedByEnter = await waitOpenState(page, true, 15000);
    k.focusAfterOpen = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName);
    await page.keyboard.press('Tab');
    k.tabIntoMenu = await page.evaluate(() => !!document.activeElement?.closest('#fx-mobile-menu'));
    k.tabTarget = await page.evaluate(() => (document.activeElement?.textContent || '').trim().slice(0, 30));
    await page.keyboard.press('Escape');
    k.closedByEscape = await waitOpenState(page, false, 15000);
    k.focusAfterEscape = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName);
  }

  await waitOwned(page).catch(() => {});
  await page.waitForTimeout(1500);
  Object.assign(out, await page.evaluate(SUMMARY));

  if (scenario === 'key') {   // the same after hydration (also Space)
    const k = out.steps.keyLate = {};
    await btn.focus();
    await page.keyboard.press('Enter'); k.openedByEnter = await waitOpenState(page, true, 5000);
    k.focusAfterOpen = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName);
    await page.keyboard.press('Tab'); k.tabIntoMenu = await page.evaluate(() => !!document.activeElement?.closest('#fx-mobile-menu'));
    await page.keyboard.press('Escape'); k.closedByEscape = await waitOpenState(page, false, 5000);
    k.focusAfterEscape = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName);
    await page.keyboard.press(' '); k.openedBySpace = await waitOpenState(page, true, 5000);
    await page.keyboard.press('Escape'); k.closedBySpaceEscape = await waitOpenState(page, false, 5000);
  }
  if (scenario === 'early' || scenario === 'settled' || scenario === 'during') {   // (d) account dialog from the open menu, after hydration
    if (out.final.open) {
      await tapCenter(page, drawer.getByRole('button', { name: 'Open Live Account' }));
      out.steps.dialogAfterHydration = await page.getByRole('dialog').waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false);
      await page.getByRole('button', { name: 'Close' }).tap().catch(() => {});
      out.steps.dialogClosed = await page.getByRole('dialog').waitFor({ state: 'hidden', timeout: 5000 }).then(() => true, () => false);
    }
  }
  out.errors = errors;
  await ctx.close();
  await browser.close();
  return out;
}

const firstTap = (o) => o.taps.find((t) => t.type === 'touchstart' || t.type === 'pointerdown' || (t.type === 'keydown' && t.key === 'Enter'));
function line(o) {
  o.taps = o.taps || []; o.states = o.states || []; o.marks = o.marks || {}; o.anim = o.anim || [];
  const tap = firstTap(o);
  const op = o.states.find((s) => s.open);
  const click = o.taps.find((t) => t.type === 'click');
  const f = (x) => (x == null ? '-' : Math.round(x));
  const tapToOpen = tap && op && op.frame ? op.frame - tap.ts : null;
  o.tapToOpen = tapToOpen;
  o.inputDelay = tap && click ? click.at - tap.ts : null;
  const trans = o.states.map((s) => (s.open ? 'O' : 'C') + f(s.t) + (s.why === 'popover' ? 'p' : '')).join(' ');
  return `${o.label.padEnd(5)} r${o.run} ${o.nav} fcp ${f(o.marks.fcp)} root ${f(o.marks.root)} hdrHydrated ${f(o.marks.btnHydrated)} load ${f(o.marks.load)} | tap ${f(tap?.ts)} (${click ? (click.native ? 'native' : click.btnHydrated ? 'react' : click.root ? 'hydrating' : 'pre-react') : '?'}) input delay ${f(o.inputDelay)} -> OPEN FRAME +${f(tapToOpen)} ms | states ${trans} | final open=${o.final.open} aria=${o.final.ariaExpanded} active=${o.final.btnActive} inDom=${o.final.drawerInDom} reactOwns=${o.final.reactOwns} | anim ${o.anim.join(' ')} | same nodes ${o.sameNodes ? Object.values(o.sameNodes).every(Boolean) : '-'} | ${JSON.stringify(o.steps)} | errors ${o.errors.length ? o.errors.join(' | ') : 0}`;
}

const all = [];
for (let r = 1; r <= RUNS; r++) {
  const order = r % 2 ? BASES : [...BASES].reverse();
  for (const [label, base] of order) {
    let o;
    try { o = await runOnce(label, base, r); } catch (e) { console.log(`${label} r${r} FAILED ${e.message.split('\n')[0]}`); continue; }
    console.log(line(o));
    all.push(o);
  }
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
for (const [label] of BASES) {
  const v = all.filter((o) => o.label === label && o.tapToOpen != null).map((o) => o.tapToOpen);
  const n = all.filter((o) => o.label === label).length;
  console.log(`${label}: tap -> open frame median ${v.length ? Math.round(med(v)) : '-'} ms [${v.length ? Math.round(Math.min(...v)) + '-' + Math.round(Math.max(...v)) : '-'}], opened ${v.length}/${n} runs; protocols ${[...new Set(all.filter((o) => o.label === label).map((o) => o.nav))].join(',')}`);
}
if (outFile) fs.writeFileSync(outFile, JSON.stringify(all, null, 1));
