import { chromium } from '@playwright/test';
import fs from 'fs';
const OUT = 'C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-markets/';
fs.mkdirSync(OUT, { recursive: true });
const pages = (process.argv[2] || 'forex,metals,indices,commodities,stock,crypto').split(',');
const sizes = (process.argv[3] || '360x780,390x844,430x932,768x1024').split(',').map(s => s.split('x').map(Number));
const browser = await chromium.launch({ channel: 'chrome' });
const results = {};
for (const p of pages) for (const [W, H] of sizes) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await page.goto('http://127.0.0.1:4173/' + p, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(4000);
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < total; y += Math.round(H * 0.5)) { await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(250); }
  await page.waitForTimeout(800);
  // viewport shots going downward (with reveal triggered)
  const H2 = await page.evaluate(() => document.documentElement.scrollHeight);
  let i = 0;
  if (W < 768) for (let y = 0; y < H2; y += H) { await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(900); await page.screenshot({ path: `${OUT}${p}-${W}-v${String(i++).padStart(2,'0')}.png`, scale: 'css' }); }
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}${p}-${W}-full.png`, fullPage: true, scale: 'css' }).catch(e => errs.push('fullshot ' + e.message));
  const dom = await page.evaluate(() => {
    const vw = innerWidth, r = {};
    r.scrollW = document.documentElement.scrollWidth; r.vw = vw; r.bodyScrollW = document.body.scrollWidth; r.height = document.documentElement.scrollHeight;
    const sel = el => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; if (el.className && typeof el.className === 'string') s += '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.'); return s; };
    const path = el => { const a = []; let e = el; for (let k = 0; e && k < 4 && e !== document.body; k++, e = e.parentElement) a.unshift(sel(e)); return a.join(' > '); };
    const vis = el => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden'; };
    const hiddenByAncestorClip = el => { let e = el.parentElement; while (e && e !== document.body) { const cs = getComputedStyle(e); if (cs.overflowX === 'hidden' || cs.overflowX === 'clip' || cs.overflow === 'hidden') { const rr = e.getBoundingClientRect(); if (rr.right <= vw + 1) return true; } e = e.parentElement; } return false; };
    r.overflow = []; r.tiny = []; r.taps = []; r.clipped = [];
    for (const el of document.querySelectorAll('body *')) {
      if (!vis(el)) continue;
      const b = el.getBoundingClientRect(); if (b.width === 0 || b.height === 0) continue;
      if ((b.right > vw + 1 || b.left < -1) && !el.closest('header,nav') ) { if (!hiddenByAncestorClip(el) && r.overflow.length < 25) r.overflow.push([path(el), Math.round(b.left), Math.round(b.right), Math.round(b.top + scrollY)]); }
      const cs = getComputedStyle(el);
      const hasText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 2);
      if (hasText && parseFloat(cs.fontSize) < 12 && r.tiny.length < 30) r.tiny.push([path(el), cs.fontSize, el.textContent.trim().slice(0, 40)]);
      if (hasText && (el.scrollWidth > el.clientWidth + 2) && (cs.overflow === 'hidden' || cs.overflowX === 'hidden') && cs.textOverflow !== 'ellipsis' && r.clipped.length < 20) r.clipped.push([path(el), el.scrollWidth, el.clientWidth, el.textContent.trim().slice(0, 40)]);
      if ((el.matches('a,button,[role=button],input,select,textarea,summary')) && (b.height < 40 || b.width < 40) && r.taps.length < 40 && !el.closest('footer')) r.taps.push([path(el), Math.round(b.width), Math.round(b.height), (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)]);
    }
    // footer taps separately (count)
    r.footerTaps = [...document.querySelectorAll('footer a, footer button')].filter(el => { const b = el.getBoundingClientRect(); return vis(el) && b.height > 0 && b.height < 32; }).map(el => [sel(el), Math.round(el.getBoundingClientRect().height), el.textContent.trim().slice(0,25)]).slice(0, 12);
    // invisible stuck: elements with text, opacity 0 (computed incl. ancestors)
    r.stuck = [];
    for (const el of document.querySelectorAll('main *, section *')) {
      const cs = getComputedStyle(el); if (cs.opacity !== '0') continue;
      if (!el.textContent.trim() && !el.querySelector('img,svg,canvas')) continue;
      const b = el.getBoundingClientRect(); if (b.width < 20 || b.height < 10) continue;
      if (r.stuck.length < 20) r.stuck.push([path(el), Math.round(b.top + scrollY), el.textContent.trim().slice(0, 40)]);
    }
    // fixed/sticky
    r.fixed = [...document.querySelectorAll('body *')].filter(el => { const p = getComputedStyle(el).position; return (p === 'fixed' || p === 'sticky') && vis(el); }).map(el => { const b = el.getBoundingClientRect(); return [path(el), Math.round(b.top), Math.round(b.height), Math.round(b.width)]; }).filter(x => x[2] > 0).slice(0, 15);
    // hero
    const hero = document.querySelector('section') ; if (hero) { const b = hero.getBoundingClientRect(); r.hero = [sel(hero), Math.round(b.width), Math.round(b.height)]; }
    r.imgs = [...document.images].filter(im => vis(im) && im.getBoundingClientRect().width > 0 && (!im.complete || im.naturalWidth === 0)).map(im => im.currentSrc || im.src).slice(0, 10);
    return r;
  });
  dom.errs = errs;
  // menu test
  try {
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(400);
    const cand = await page.evaluate(() => {
      const els = [...document.querySelectorAll('header button, header [aria-label], button[aria-label*=menu i], [class*=burger i], [class*=hamburger i], [class*=menu-toggle i], [class*=menuToggle i]')];
      const v = els.filter(e => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; });
      return v.map(e => { const b = e.getBoundingClientRect(); return { s: e.tagName + '.' + (typeof e.className === 'string' ? e.className : '') + ' ' + (e.getAttribute('aria-label') || ''), x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height }; });
    });
    dom.menuCand = cand;
    const btn = cand.filter(c => /menu|burger|toggle|nav/i.test(c.s)).pop() || cand[cand.length - 1];
    if (btn) {
      await page.mouse.click(btn.x, btn.y); await page.waitForTimeout(1200);
      await page.screenshot({ path: `${OUT}${p}-${W}-menu.png`, scale: 'css' });
      dom.menuOpen = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, bodyOverflow: getComputedStyle(document.body).overflow, htmlOverflow: getComputedStyle(document.documentElement).overflow }));
      await page.mouse.click(btn.x, btn.y); await page.waitForTimeout(1200);
      await page.screenshot({ path: `${OUT}${p}-${W}-menuclosed.png`, scale: 'css' });
    }
  } catch (e) { dom.menuErr = e.message; }
  results[`${p}-${W}`] = dom;
  await ctx.close();
}
await browser.close();
fs.writeFileSync(OUT + 'results-' + pages.join('_') + '.json', JSON.stringify(results, null, 1));
console.log('done');
