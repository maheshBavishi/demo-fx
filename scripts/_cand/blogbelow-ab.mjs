import { chromium } from '@playwright/test';
const VARIANT = process.argv[2] || 'A';
const OUT = 'C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/blogbelow/';
const P = 'blogList-module-scss-module__SJJH5G__';
const CSS_B = `
.${P}blogCard,.${P}subCard,.${P}leadCard{transition:translate .55s cubic-bezier(.16,1,.3,1),border-color .35s ease!important;position:relative}
.${P}blogCard::after,.${P}subCard::after,.${P}leadCard::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;box-shadow:0 24px 60px #000000d9,0 0 25px #c5ed511f;transition:opacity .55s cubic-bezier(.16,1,.3,1)}
.${P}blogCard:hover,.${P}subCard:hover,.${P}leadCard:hover{transform:none;translate:0 -4px}
.${P}blogCard:hover::after,.${P}subCard:hover::after,.${P}leadCard:hover::after{opacity:1}
.${P}blogCard .${P}thumbnailWrapper .${P}thumbImg,.${P}leadCard .${P}leadImageWrap .${P}leadImg{transition:transform .9s cubic-bezier(.16,1,.3,1),scale .9s cubic-bezier(.16,1,.3,1)!important}
.${P}blogCard:hover .${P}thumbImg{transform:none!important;scale:1.04!important}
.${P}leadCard:hover .${P}leadImg{transform:none!important;scale:1.03!important}
.${P}quickLinks .${P}categoryBtn{transition:color .3s ease,background-color .3s ease,border-color .3s ease!important}
.${P}quickLinks .${P}categoryBtn.${P}active{box-shadow:none}
`;
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const res = {};
for (const [name, opt] of [['laptop', { viewport: { width: 1536, height: 864 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const ctx = await browser.newContext(opt); const page = await ctx.newPage();
  if (VARIANT === 'B') {
    await page.route(/quality-33658bb36637\.js/, async (route) => {
      const r = await route.fetch(); let b = await r.text(); const n0 = b.length;
      b = b.replace('exit:{opacity:0,y:-10},transition:{duration:.5}', 'exit:{opacity:0,transition:{duration:.14,ease:"easeIn"}},transition:{duration:.6,ease:[.16,1,.3,1]}');
      b = b.replace('(r.motion.div,{className:o.default.articlesGrid,initial:{opacity:0},animate:{opacity:1},transition:{duration:.5,staggerChildren:.08}', '(r.motion.div,{key:"g-"+e+"-"+c,className:o.default.articlesGrid,initial:{opacity:0},animate:{opacity:1},transition:{duration:.35,delay:.16}');
      b = b.replace('initial:{opacity:0,y:20},animate:{opacity:1,y:0},transition:{duration:.45,delay:.06*i}', 'initial:{opacity:0,y:24},animate:{opacity:1,y:0},transition:{duration:.7,delay:.16+.07*i,ease:[.16,1,.3,1]}');
      console.error('patched', n0 !== b.length);
      await route.fulfill({ response: r, body: b });
    });
    await page.addInitScript((css) => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }); }, CSS_B);
  }
  await page.goto('http://127.0.0.1:4173/blog', { waitUntil: 'load' }); await page.waitForTimeout(3500);
  const out = {};
  // infinite animations
  out.loops = await page.evaluate(() => document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations === Infinity).map((a) => { const t = a.effect.target; const r = t?.getBoundingClientRect?.(); return (a.animationName || a.id || 'waapi') + '@' + (t?.className?.baseVal ?? t?.className ?? '').toString().slice(0, 50) + ' y=' + Math.round((r?.top ?? 0) + scrollY); }));
  // go to quick links
  const y = await page.evaluate((P) => { const s = document.querySelector('.' + P + 'quickLinks'); return s.getBoundingClientRect().top + scrollY - 90; }, P);
  // slow scroll to section
  const frames = (ms) => page.evaluate((ms) => new Promise((res) => { const t = []; let l = performance.now(); const st = l; const f = (x) => { t.push(x - l); l = x; if (x - st < ms) requestAnimationFrame(f); else { t.sort((a, b) => a - b); res({ p50: +t[t.length >> 1].toFixed(1), p95: +t[Math.floor(t.length * .95)].toFixed(1), max: +t[t.length - 1].toFixed(1), over25: t.filter((v) => v > 25).length, n: t.length }); } }; requestAnimationFrame(f); }), ms);
  const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const fp = frames(4200); for (let v = 0; v < H; v += 120) { await page.mouse.wheel(0, 120); await page.waitForTimeout(50); } out.scroll = await fp;
  await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(1500);
  // card entrance smear check: CSS transition on transform vs framer inline transform
  out.cardStyle = await page.evaluate((P) => { const c = document.querySelector('.' + P + 'blogCard'); return { inline: c.style.transform, computedTr: getComputedStyle(c).transition.slice(0, 80) }; }, P);
  const cats = await page.$$eval('.' + P + 'categoryBtn', (b) => b.map((x) => x.textContent.trim()));
  out.clicks = [];
  for (const cat of [...cats.slice(1), cats[0]]) {
    await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(300);
    const probe = page.evaluate((P) => new Promise((res) => { const jumps = []; let last = null; const st = performance.now(); const tt = []; let l = st; let maxOpaJump = 0; const f = (x) => { tt.push(x - l); l = x; const g = document.querySelector('.' + P + 'latestHeader') || document.querySelector('.' + P + 'articlesGrid'); const top = g ? g.getBoundingClientRect().top : 0; if (last !== null && Math.abs(top - last) > 2) jumps.push([Math.round(x - st), Math.round(top - last)]); last = top; if (x - st < 1400) requestAnimationFrame(f); else { tt.sort((a, b) => a - b); res({ jumps, p95: +tt[Math.floor(tt.length * .95)].toFixed(1), max: +tt[tt.length - 1].toFixed(1), over25: tt.filter((v) => v > 25).length }); } }; requestAnimationFrame(f); }), P);
    await page.click(`.${P}categoryBtn:has-text("${cat}")`);
    const r = await probe; out.clicks.push({ cat, ...r });
    await page.screenshot({ path: OUT + `${VARIANT}-${name}-${cat.replace(/\W+/g, '_')}.png` });
  }
  // hover
  await page.evaluate((v) => scrollTo(0, v), y + 300); await page.waitForTimeout(500);
  const card = await page.$('.' + P + 'blogCard');
  if (card) { await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(800); const hf = frames(900); await card.hover(); await page.waitForTimeout(80); const mid = await page.evaluate((P) => { const c = document.querySelector('.' + P + 'blogCard:hover'); return c ? Math.round(c.getBoundingClientRect().top * 10) / 10 : null; }, P); out.hoverFrames = await hf;
    out.hover = await page.evaluate((P) => { const c = document.querySelector('.' + P + 'blogCard'); const i = c.querySelector('img'); const cs = getComputedStyle(c); const is = getComputedStyle(i); return { cardTransform: cs.transform, cardTranslate: cs.translate, inline: c.style.transform, imgTransform: is.transform, imgScale: is.scale }; }, P); }
  res[name] = out; await ctx.close();
}
console.log(VARIANT, JSON.stringify(res, null, 1));
await browser.close();
