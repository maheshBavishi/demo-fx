import { chromium } from '@playwright/test';
const variants = {
  base: '',
  arrowNoFilter: `@keyframes fxArrow1{0%,to{transform:translate(0)}50%{transform:translate(3px,3px)}}@keyframes fxArrow2{0%,to{transform:translate(0)}50%{transform:translate(-3px,3px)}} [class*="stepsSection"] [class*="__pulsingArrowHead1"]{animation-name:fxArrow1!important;filter:drop-shadow(0 0 6px #c5ed51cc)} [class*="stepsSection"] [class*="__pulsingArrowHead2"]{animation-name:fxArrow2!important;filter:drop-shadow(0 0 6px #c5ed51cc)}`,
  dashOff: `[class*="stepsSection"] [class*="__flowingPath"]{animation:none!important}`,
};
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (let run = 0; run < 3; run++) for (const [name, css] of Object.entries(variants)) {
  const page = await (await browser.newContext({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.25 })).newPage();
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' }); if (css) await page.addStyleTag({ content: css }); await page.waitForTimeout(4000);
  const r = await page.evaluate(async () => {
    const sec = document.querySelector('section[class*="stepsSection"]'); const row = sec.querySelector('[class*="__connectorRow"]');
    row.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 2500));
    const idle = []; let last = performance.now(); const t0 = last;
    await new Promise(res => { function f(t) { idle.push(t - last); last = t; if (t - t0 < 4000) requestAnimationFrame(f); else res(); } requestAnimationFrame(f); });
    idle.shift(); const s = [...idle].sort((a, b) => a - b);
    return `idle n=${s.length} p95=${s[Math.floor(s.length * .95)].toFixed(1)} >20:${s.filter(x => x > 20).length}`;
  });
  // FAQ click timing (2 clicks)
  const f = await page.evaluate(async () => {
    const items = document.querySelectorAll('[class*="__accordionItem"]'); items[2].scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 1800));
    const res = [];
    for (const i of [2, 3]) { const d = []; let last = performance.now(); const t0 = last; items[i].querySelector('[class*="__questionRow"]').click();
      await new Promise(r => { function fr(t) { d.push(t - last); last = t; if (t - t0 < 700) requestAnimationFrame(fr); else r(); } requestAnimationFrame(fr); });
      d.shift(); res.push(`max=${Math.max(...d).toFixed(0)} >20:${d.filter(x => x > 20).length}/${d.length}`); await new Promise(r => setTimeout(r, 600)); }
    return res.join(' ; ');
  });
  console.log(run, name.padEnd(14), r, '| FAQ', f);
  await page.context().close();
}
await browser.close();
