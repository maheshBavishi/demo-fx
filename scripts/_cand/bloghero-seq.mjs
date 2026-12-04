import { chromium } from '@playwright/test';
const vp = process.argv[2]==='phone'?{width:390,height:844}:{width:1536,height:864};
const css = process.argv[3]==='entr' ? (await import('fs')).readFileSync(process.argv[4],'utf8') : '';
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: vp.width<600?3:1.25, isMobile: vp.width<600, hasTouch: vp.width<600 });
const p = await ctx.newPage();
await p.addInitScript(({css}) => {
  if (css) document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); });
  window.__seq = []; window.__long=[]; let last=0;
  const sel = { nav:'header', pill:'[class*="pillBadge"]', h1:'[class*="blogBanner"] h1', para:'[class*="blogBanner"] p', btns:'.fx-blog-actions', stats:'.fx-blog-stats', tagA:'.fx-blog-tag--a', emb:'[class*="floatingGraphic"]', fxbm:'.fxbm', bg:'[class*="blogBanner"]' };
  const eff = (el) => { let o=1; for (let n=el;n&&n.nodeType===1;n=n.parentElement){ o*=parseFloat(getComputedStyle(n).opacity);} return +o.toFixed(2); };
  const loop = (t) => { const r={t:Math.round(t)}; if (last && t-last>25) window.__long.push([Math.round(last),Math.round(t-last)]); last=t;
    for (const k in sel){ const e=document.querySelector(sel[k]); if(!e){r[k]='-';continue;} const bb=e.getBoundingClientRect(); r[k]=eff(e)+'@'+Math.round(bb.top);} r.cls=[...document.documentElement.classList].filter(c=>/wait|hold|instant/.test(c)).join("+")||"none";
    window.__seq.push(r); if (t<5000) requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}, {css});
await p.goto('http://127.0.0.1:4173/blog/', { waitUntil: 'commit' });
await p.waitForTimeout(5500);
const seq = await p.evaluate(()=>window.__seq), lg = await p.evaluate(()=>window.__long);
const keys=Object.keys(seq[seq.length-1]); let prev='';
for (const r of seq){ const s=keys.filter(k=>k!=='t').map(k=>k+'='+r[k]).join(' '); if(s!==prev){ console.log(r.t, s); prev=s; } }
console.log('LONG', JSON.stringify(lg));
await b.close();
