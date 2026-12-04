import { chromium } from '@playwright/test';
import fs from 'fs';
const OUT = 'C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-blog/';
const pages = ['/blog', '/blog/institutional-trading-strategies-volatile-forex-markets', '/blog/understanding-multi-asset-liquidity-zero-pip-spreads', '/blog/risk-management-position-sizing-drawdown-control', '/blog/mt5-vs-ctrader-choosing-trading-terminal', '/blog/gold-silver-central-bank-accumulation-trends', '/blog/algorithmic-execution-api-webhooks-retail-traders', '/blog/mastering-candlestick-confirmation-order-flow', '/blog/macroeconomic-catalysts-nfp-cpi-currency-pairs'];
const sizes = (process.argv[2] || '360x780,390x844,430x932,768x1024').split(',').map((s) => s.split('x').map(Number));
const only = process.argv[3] ? process.argv[3].split(',') : null;
const browser = await chromium.launch({ channel: 'chrome' });
const results = {};
for (const [W, H] of sizes) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  for (const p of pages) {
    const slug = p === '/blog' ? 'index' : p.split('/').pop().slice(0, 24);
    if (only && !only.includes(slug)) continue;
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto('http://127.0.0.1:4173' + p, { waitUntil: 'load' }); await page.waitForTimeout(4000);
    const SH = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < SH; y += Math.round(H * 0.4)) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(150); }
    await page.waitForTimeout(800);
    // DOM checks at multiple scroll positions for stuck invisible content
    const dom = await page.evaluate(async () => {
      const iw = innerWidth, ih = innerHeight; const r = { sw: document.documentElement.scrollWidth, bsw: document.body.scrollWidth, iw };
      const desc = (el) => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; const c = (el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 3); if (c.length) s += '.' + c.join('.'); return s; };
      const path = (el) => { const a = []; let e = el; for (let i = 0; e && i < 3 && e !== document.body; i++, e = e.parentElement) a.unshift(desc(e)); return a.join(' > '); };
      const vis = (el) => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden'; };
      const clippedByAncestor = (el) => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (/(hidden|clip|auto|scroll)/.test(cs.overflowX)) { const b = e.getBoundingClientRect(); if (b.right <= iw + 1 && b.left >= -1) return true; } } return false; };
      const all = [...document.body.querySelectorAll('*')];
      r.over = []; r.small = []; r.tap = []; r.clip = []; r.invis = [];
      for (const el of all) {
        if (!vis(el)) continue; const b = el.getBoundingClientRect(); if (!b.width || !b.height) continue;
        if ((b.right > iw + 1 || b.left < -1) && !clippedByAncestor(el) && getComputedStyle(el).position !== 'fixed') r.over.push(path(el) + ` [${Math.round(b.left)}..${Math.round(b.right)}]`);
        const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 2);
        const cs = getComputedStyle(el);
        if (hasText && parseFloat(cs.fontSize) < 12 && parseFloat(cs.opacity) > 0) r.small.push(path(el) + ` ${cs.fontSize} "${el.textContent.trim().slice(0, 30)}"`);
        if (el.matches('a[href],button,input,select,textarea,[role=button],summary') && (b.height < 40 || b.width < 40) && el.closest('body') && b.width > 0) r.tap.push(path(el) + ` ${Math.round(b.width)}x${Math.round(b.height)} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 25)}"`);
        if (hasText && (el.scrollWidth > el.clientWidth + 2) && /(hidden|clip)/.test(cs.overflowX) && cs.textOverflow !== 'ellipsis') r.clip.push(path(el) + ` sw${el.scrollWidth}>cw${el.clientWidth}`);
      }
      // stuck invisible: scroll through and check text elements in viewport with opacity chain ~0
      const H = document.documentElement.scrollHeight; const seen = new Set();
      for (let y = 0; y < H; y += ih * 0.8) {
        scrollTo(0, y); await new Promise((res) => setTimeout(res, 1200));
        for (const el of document.querySelectorAll('h1,h2,h3,h4,p,li,a,img,button,span')) {
          const b = el.getBoundingClientRect(); if (b.bottom < ih * 0.15 || b.top > ih * 0.85 || !b.width) continue; if (!vis(el)) continue;
          let op = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
          if (op < 0.1 && (el.textContent.trim() || el.tagName === 'IMG')) { const k = path(el); if (!seen.has(k)) { seen.add(k); r.invis.push(k + ` op${op.toFixed(2)} y${Math.round(b.top + scrollY)} "${el.textContent.trim().slice(0, 30)}"`); } }
        }
      }
      // fixed/sticky elements
      r.fixed = all.filter((e) => { const cs = getComputedStyle(e); return (cs.position === 'fixed' || cs.position === 'sticky') && vis(e) && e.getBoundingClientRect().height > 0; }).map((e) => { const b = e.getBoundingClientRect(); return path(e) + ` ${getComputedStyle(e).position} ${Math.round(b.top)},${Math.round(b.height)} w${Math.round(b.width)}`; });
      r.imgs = [...document.images].filter((i) => vis(i) && (!i.complete || i.naturalWidth === 0)).map((i) => i.currentSrc || i.src);
      for (const k of ['over', 'small', 'tap', 'clip']) { const n = r[k].length; r[k] = [...new Set(r[k])].slice(0, 25); r[k + 'N'] = n; }
      return r;
    });
    dom.errs = errs;
    // hero fill
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}${slug}-${W}-top.png`, scale: 'css' });
    // full page: scroll-replay animations - scroll through again then full shot
    for (let y = 0; y < SH; y += Math.round(H * 0.5)) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(120); }
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}${slug}-${W}-full.png`, fullPage: true, scale: 'css' });
    results[`${slug}@${W}`] = dom;
    console.log(slug, W, 'sw', dom.sw, 'over', dom.overN, 'small', dom.smallN, 'tap', dom.tapN, 'clip', dom.clipN, 'invis', dom.invis.length, 'errs', errs.length, 'imgs', dom.imgs.length);
    await page.close();
  }
  await ctx.close();
}
fs.writeFileSync(OUT + 'results' + (process.argv[4] || '') + '.json', JSON.stringify(results, null, 1));
await browser.close();
