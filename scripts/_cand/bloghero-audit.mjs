import { chromium } from '@playwright/test';
const OUT = 'C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/bloghero/';
const variant = process.argv[2] || 'base';
const film = process.argv.includes('--film');
const FIX = `
/* A: no backdrop blur on moving tags (bg already .84 opaque) */
html body .fx-blog-tag{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:rgba(14,19,25,.9)!important}
/* B: ground shadow: transform-only, pre-composited */
html .blogHero-module-scss-module__TTXdiG__blogBanner .blogHero-module-scss-module__TTXdiG__imageWrapper::after{will-change:transform,opacity}
/* C: emblem layer promoted so drop-shadow is rasterised once */
html .blogHero-module-scss-module__TTXdiG__blogBanner .blogHero-module-scss-module__TTXdiG__floatingGraphic{will-change:transform}
/* D: fewer masked repaints: shine/run children */
`;
const ENTR = `
@media (prefers-reduced-motion:no-preference){
.fx-blog-actions{animation:fxb-up .9s cubic-bezier(.22,1,.36,1) both}
.fx-blog-stats>li{animation:fxb-up .9s cubic-bezier(.22,1,.36,1) both}
.fx-blog-stats>li:nth-child(2){animation-delay:.08s}.fx-blog-stats>li:nth-child(3){animation-delay:.16s}.fx-blog-stats>li:nth-child(4){animation-delay:.24s}
.fx-blog-tag--a,.fx-blog-tag--b,.fx-blog-tag--c{opacity:1}
}
@keyframes fxb-up{from{opacity:0;transform:translate3d(0,16px,0)}to{opacity:1;transform:none}}
`;
async function run(vp, label) {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: vp.width < 600 ? 3 : 1.25, isMobile: vp.width < 600, hasTouch: vp.width < 600 });
  const p = await ctx.newPage();
  await p.addInitScript(({ css }) => {
    window.__ft = []; let last = 0;
    const loop = (t) => { if (last) window.__ft.push([t, t - last]); last = t; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    if (css) document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); });
    window.__ls = 0; try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__ls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch {}
  }, { css: variant === 'fix' ? FIX : variant === 'entr' ? FIX + ENTR : '' });
  const t0 = Date.now();
  await p.goto('http://127.0.0.1:4173/blog/', { waitUntil: 'commit' });
  if (film) { for (let i = 0; i < 14; i++) { try { await p.screenshot({ path: OUT + label + "-" + variant + "-f" + String(i).padStart(2,"0") + ".jpg", type: "jpeg", quality: 55, scale: "css", timeout: 3000 }); } catch (e) {} await p.waitForTimeout(250); } }
  await p.waitForTimeout(Math.max(0, 6000 - (Date.now() - t0)));
  const early = await p.evaluate(() => window.__ft.slice());
  await p.waitForTimeout(6000);
  await p.evaluate(() => { window.__ft = []; });
  await p.waitForTimeout(12000);
  const idle = await p.evaluate(() => window.__ft.slice());
  const ls = await p.evaluate(() => window.__ls);
  const anims = film ? await p.evaluate(() => document.getAnimations().filter(a => { const t = a.effect?.target; return t && t.closest && t.closest('[class*="blogBanner"]'); }).map(a => { const t = a.effect.target; const kf = a.effect.getKeyframes(); const props = [...new Set(kf.flatMap(k => Object.keys(k).filter(x => !['offset','easing','composite','computedOffset'].includes(x))))]; return (t.className?.baseVal ?? t.className).toString().slice(-40) + ' ' + (a.animationName || '') + ' [' + props.join(',') + '] ' + a.playState; })) : [];
  await b.close();
  const st = (a) => { const d = a.map(x => x[1]).sort((x, y) => x - y); const dur = a.length ? (a[a.length-1][0] - a[0][0]) / 1000 : 1; return { fps: +(a.length / dur).toFixed(1), p95: +d[Math.floor(d.length * .95)].toFixed(1), max: +d[d.length-1].toFixed(1), over25: d.filter(x => x > 25).length, over50: d.filter(x => x > 50).length }; };
  const earlyAfter1s = early.filter(x => x[0] > early[0][0] + 0);
  return { label, variant, early: st(earlyAfter1s), idle: st(idle), cls: +ls.toFixed(4), anims };
}
const r1 = await run({ width: 1536, height: 864 }, 'desk');
const r2 = await run({ width: 390, height: 844 }, 'phone');
console.log(JSON.stringify([r1, r2], null, 1));
