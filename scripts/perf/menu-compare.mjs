// Mobile menu look and behaviour, before vs after (no throttling, functional): is the header the same?
//   desktop   1440x900 after hydration: header markup (the menu's inline <script> removed) and the Markets dropdown
//   mobile    390x844 (DPR 3, touch) after hydration: computed styles of the open menu (button, icon, backdrop, drawer,
//             Markets list expanded, links, CTA) and the animations that ran when it opened
//   native    the same before React: the page's JavaScript chunks are blocked (inline scripts still run), so the menu
//             stays in its pre-hydration form (native popover) - compared with the hydrated "before" menu
//   nojs      JavaScript disabled: the menu opens, links navigate, outside tap / Escape close it
// Usage: node scripts/perf/menu-compare.mjs <beforeUrl> <afterUrl> [outDir]
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const [beforeUrl = 'http://127.0.0.1:3500', afterUrl = 'http://127.0.0.1:3520', outDir = 'perf-out/menu-compare'] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true };
const BTN = '[aria-label="Toggle navigation menu"]';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--site-per-process'] });
const report = [];
const log = (...a) => { const s = a.join(' '); report.push(s); console.log(s); };

const hydrated = (page) => page.waitForFunction((sel) => {
  const b = document.querySelector(sel);
  return document.readyState === 'complete' && !!b && Object.keys(b).some((k) => k.startsWith('__reactProps$')) && !b.hasAttribute('popovertarget');
}, BTN, { timeout: 30000 });

const HEADER_HTML = () => {
  const h = document.querySelector('[data-fx-header]').cloneNode(true);
  h.querySelectorAll('script').forEach((s) => s.remove());
  // attribute order is not meaningful (React adds aria-expanded after the takeover): sort them
  for (const el of [h, ...h.querySelectorAll('*')]) {
    const at = [...el.attributes].map((x) => [x.name, x.value]).sort((x, y) => (x[0] < y[0] ? -1 : 1));
    for (const [k] of at) el.removeAttribute(k);
    for (const [k, v] of at) el.setAttribute(k, v);
  }
  return h.outerHTML;
};
// computed styles of the menu's parts (only what is rendered)
const STYLES = () => {
  const pick = {
    button: '[aria-label="Toggle navigation menu"]',
    icon: '[aria-label="Toggle navigation menu"] svg:not([style*="display: none"])',
    backdrop: '[class*="mobileBackdrop"]',
    drawer: '#fx-mobile-menu',
    marketsBtn: '#fx-mobile-menu [class*="mobileMarketsBtn"]',
    chevron: '#fx-mobile-menu [class*="mobileMarketsBtn"] svg',
    marketsGridWrap: '#fx-mobile-menu [class*="mobileMarketsBox"] > div',
    marketItem: '#fx-mobile-menu [class*="mobileMarketItem"]',
    navLink: '#fx-mobile-menu [class*="mobileNavLink"]',
    cta: '#fx-mobile-menu [data-cta]',
  };
  const out = {};
  for (const [k, sel] of Object.entries(pick)) {
    const els = [...document.querySelectorAll(sel)].filter((e) => e.checkVisibility());
    const e = els[0];
    if (!e) { out[k] = null; continue; }
    const cs = getComputedStyle(e), o = {};
    for (let i = 0; i < cs.length; i++) o[cs[i]] = cs.getPropertyValue(cs[i]);
    const r = e.getBoundingClientRect();
    o['@rect'] = [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(',');
    o['@visibleCount'] = String(els.length);
    out[k] = o;
  }
  return out;
};
const ANIMS = () => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('[data-fx-header]'))
  .map((a) => `${a.effect.target.id || String(a.effect.target.className).replace(/header-module-scss-module__ME5lHG__/g, '').slice(0, 40)}:${a.animationName || a.transitionProperty}:${a.effect.getTiming().duration}`).sort();

function diff(a, b, ignore = /^(transition|animation)-?/) {
  const d = [];
  for (const part of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (!a[part] || !b[part]) { if (a[part] !== b[part]) d.push(`${part}: ${a[part] ? 'present' : 'missing'} vs ${b[part] ? 'present' : 'missing'}`); continue; }
    for (const p of new Set([...Object.keys(a[part]), ...Object.keys(b[part])])) {
      if (ignore && ignore.test(p) && p !== 'animation-name') continue;
      if (a[part][p] !== b[part][p]) d.push(`${part} ${p}: ${a[part][p]} | ${b[part][p]}`);
    }
  }
  return d;
}

async function openMobile(base, { blockJs = false, js = true, shot }) {
  const ctx = await browser.newContext({ ...MOBILE, javaScriptEnabled: js });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
  if (blockJs) await page.route(/\/_next\/static\/chunks\/.*\.js(\?|$)/, (r) => r.abort());
  await page.goto(base + '/', { waitUntil: 'load' });
  if (!blockJs && js) await hydrated(page); else await page.waitForTimeout(500);
  await page.waitForTimeout(800);
  const box = await page.locator(BTN).boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(80);
  const anims = js ? await page.evaluate(ANIMS) : [];
  await page.waitForTimeout(700);
  if (shot) await page.screenshot({ path: path.join(outDir, `${shot}-open.png`) });
  const open = js ? await page.evaluate(STYLES) : null;
  const markets = page.locator('#fx-mobile-menu').getByRole('button', { name: 'Markets' });
  if (js) { const mb = await markets.boundingBox(); await page.touchscreen.tap(mb.x + mb.width / 2, mb.y + mb.height / 2); await page.waitForTimeout(700); }
  if (shot) await page.screenshot({ path: path.join(outDir, `${shot}-markets.png`) });
  const expanded = js ? await page.evaluate(STYLES) : null;
  return { ctx, page, open, expanded, anims, errors };
}

// ---- desktop: header markup and Markets dropdown
{
  const html = {};
  for (const [label, base] of [['before', beforeUrl], ['after', afterUrl]]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ignoreHTTPSErrors: true });
    const page = await ctx.newPage();
    await page.goto(base + '/', { waitUntil: 'load' });
    await hydrated(page);
    await page.waitForTimeout(500);
    html[label] = { closed: await page.evaluate(HEADER_HTML) };
    await page.screenshot({ path: path.join(outDir, `desktop-${label}.png`), clip: { x: 0, y: 0, width: 1440, height: 110 } });
    await page.locator('nav[aria-label="Main navigation"]').getByRole('button', { name: 'Markets' }).hover();
    await page.waitForTimeout(500);
    html[label].markets = await page.evaluate(HEADER_HTML);
    await page.screenshot({ path: path.join(outDir, `desktop-${label}-markets.png`), clip: { x: 0, y: 0, width: 1440, height: 480 } });
    await ctx.close();
  }
  log(`desktop header markup identical (closed): ${html.before.closed === html.after.closed}`);
  log(`desktop header markup identical (Markets dropdown open): ${html.before.markets === html.after.markets}`);
  if (html.before.closed !== html.after.closed) { fs.writeFileSync(path.join(outDir, 'desktop-before.html'), html.before.closed); fs.writeFileSync(path.join(outDir, 'desktop-after.html'), html.after.closed); }
}

// ---- mobile: hydrated before vs hydrated after vs native (scripts blocked) after
{
  const b = await openMobile(beforeUrl, { shot: 'mobile-before' });
  const a = await openMobile(afterUrl, { shot: 'mobile-after' });
  const n = await openMobile(afterUrl, { blockJs: true, shot: 'mobile-native' });
  log(`mobile open menu, hydrated before vs hydrated after: ${diff(b.open, a.open).length} differing computed values ${diff(b.open, a.open).slice(0, 12).join('; ')}`);
  log(`mobile Markets expanded, hydrated before vs after: ${diff(b.expanded, a.expanded).length} ${diff(b.expanded, a.expanded).slice(0, 12).join('; ')}`);
  log(`mobile open menu, hydrated before vs NATIVE after (no page JS): ${diff(b.open, n.open).length} ${diff(b.open, n.open).slice(0, 20).join('; ')}`);
  log(`mobile Markets expanded, hydrated before vs NATIVE after: ${diff(b.expanded, n.expanded).length} ${diff(b.expanded, n.expanded).slice(0, 20).join('; ')}`);
  log(`opening animations before: ${b.anims.join(', ')}`);
  log(`opening animations after:  ${a.anims.join(', ')}`);
  log(`opening animations native: ${n.anims.join(', ')}`);
  // native: links navigate, outside tap and Escape close
  const p = n.page;
  const blog = p.locator('#fx-mobile-menu').getByRole('link', { name: 'Blog' });
  await blog.tap();
  await p.waitForURL(/\/blog$/, { timeout: 15000 }).then(() => log('native: Blog link navigates: true'), () => log('native: Blog link navigates: FALSE'));
  log(`errors before ${b.errors.length} after ${a.errors.length} native ${n.errors.length} (native: chunks blocked on purpose)`);
  for (const x of [b, a, n]) await x.ctx.close();
}

// ---- JavaScript disabled
{
  const ctx = await browser.newContext({ ...MOBILE, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(afterUrl + '/', { waitUntil: 'load' });
  const drawer = page.locator('#fx-mobile-menu');
  const tapBtn = async () => { const box = await page.locator(BTN).boundingBox(); await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(400); };
  await tapBtn();
  log(`nojs: menu opens on tap: ${await drawer.isVisible()}`);
  log(`nojs: Markets list shown expanded (Forex link visible): ${await drawer.getByRole('link', { name: /Forex/ }).isVisible()}`);
  await page.screenshot({ path: path.join(outDir, 'mobile-nojs-open.png') });
  await page.touchscreen.tap(195, 800); await page.waitForTimeout(300);
  log(`nojs: tap outside closes: ${!(await drawer.isVisible())}`);
  await tapBtn(); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  log(`nojs: Escape closes: ${!(await drawer.isVisible())}`);
  await tapBtn(); await tapBtn();
  log(`nojs: second tap on the button (X) closes: ${!(await drawer.isVisible())}`);
  await tapBtn();
  await drawer.getByRole('link', { name: 'Company' }).tap();
  await page.waitForURL(/\/company$/, { timeout: 15000 }).then(() => log('nojs: Company link navigates: true'), () => log('nojs: Company link navigates: FALSE'));
  await ctx.close();
}
fs.writeFileSync(path.join(outDir, 'report.txt'), report.join('\n') + '\n');
await browser.close();
