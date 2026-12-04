import { chromium } from '@playwright/test';
const variants = {
  base: '',
  stepsFix: `[class*="stepsSection"] [class*="__flowingPath"],[class*="stepsSection"] [class*="__pulsingArrowHead"]{animation:none!important}`,
  laptopFlat: `[class*="poweredTrading"] [class*="__laptopContainer"]{transform:none!important}`,
};
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (let run = 0; run < 2; run++) for (const [name, css] of Object.entries(variants)) {
  const page = await (await browser.newContext({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.25 })).newPage();
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' }); if (css) await page.addStyleTag({ content: css }); await page.waitForTimeout(4500);
  const r = await page.evaluate(async () => {
    const out = {};
    for (const s of ['stepsSection', 'poweredTrading']) {
      const sec = document.querySelector(`section[class*="${s}"]`); const top = sec.getBoundingClientRect().top + scrollY;
      // pre-pass to trigger one-shot reveals so we measure steady state
      for (let y = top - innerHeight; y < top + sec.offsetHeight; y += 200) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
      await new Promise(r => setTimeout(r, 1500));
      let y = top - innerHeight * .8; scrollTo(0, y); await new Promise(r => setTimeout(r, 500));
      const d = []; let last = performance.now();
      await new Promise(res => { function f(t) { d.push(t - last); last = t; y += 3; if (y > top + sec.offsetHeight - innerHeight * .3) return res(); scrollTo(0, y); requestAnimationFrame(f); } requestAnimationFrame(f); });
      // idle (no scroll) 3s in the middle
      scrollTo(0, top + sec.offsetHeight / 2 - innerHeight / 2); await new Promise(r => setTimeout(r, 400));
      const idle = []; last = performance.now(); const t0 = last;
      await new Promise(res => { function f(t) { idle.push(t - last); last = t; if (t - t0 < 3000) requestAnimationFrame(f); else res(); } requestAnimationFrame(f); });
      d.shift(); idle.shift(); d.sort((a, b) => a - b); idle.sort((a, b) => a - b);
      out[s] = `scroll n=${d.length} p95=${d[Math.floor(d.length * .95)].toFixed(1)} >20:${d.filter(x => x > 20).length} | idle p95=${idle[Math.floor(idle.length * .95)].toFixed(1)} >20:${idle.filter(x => x > 20).length}`;
    }
    return out;
  });
  console.log(run, name.padEnd(10), JSON.stringify(r));
  await page.context().close();
}
await browser.close();
