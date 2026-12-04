// Which running animations force main-thread work every frame? Lists CSS/WAAPI animations by animated properties (not
// transform/opacity/translate/rotate/scale = main-thread), SVG targets, plus JS rAF callers (sampled) per page.
// Usage: node scripts/perf/anim-audit.mjs <base> "/a,/b"
import { chromium } from '@playwright/test';
const [base, pagesArg] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome' });
for (const r of pagesArg.split(',')) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  await p.addInitScript(() => { const orig = window.requestAnimationFrame; const counts = {}; window.__rafCallers = counts;
    window.requestAnimationFrame = function (cb) { const s = (new Error().stack || '').split('\n')[2] || ''; const k = s.replace(/^\s*at\s*/, '').replace(/\(?https?:\/\/[^/]+/, '').replace(/[?][^:]*/, '').slice(0, 90); counts[k] = (counts[k] || 0) + 1; return orig.call(window, cb); }; });
  await p.goto(base + r, { waitUntil: 'load', timeout: 90000 }); await p.waitForTimeout(5000);
  await p.evaluate(() => { for (const k in window.__rafCallers) window.__rafCallers[k] = 0; });
  await p.waitForTimeout(2000);
  const res = await p.evaluate(() => {
    const COMP = new Set(['transform', 'opacity', 'translate', 'rotate', 'scale', 'offset', 'computedOffset', 'easing', 'composite']);
    const bad = {}; let total = 0, comp = 0;
    for (const a of document.getAnimations()) { if (a.playState !== 'running') continue; total++;
      const t = a.effect && a.effect.target; if (!t) continue;
      const props = new Set(); for (const k of a.effect.getKeyframes()) for (const p of Object.keys(k)) if (!COMP.has(p)) props.add(p);
      const svg = t instanceof SVGElement && t.tagName !== 'svg';
      if (!props.size && !svg) { comp++; continue; }
      const cls = (typeof t.className === 'string' ? t.className : t.getAttribute('class') || t.tagName).replace(/[a-zA-Z]+-module-scss-module__\w+__/g, '.').split(' ')[0].slice(0, 40);
      const key = `${svg ? 'SVG ' : ''}${cls} [${[...props].join(',')}] ${a.animationName || ''}`; bad[key] = (bad[key] || 0) + 1; }
    const raf = Object.entries(window.__rafCallers).filter(([, n]) => n > 10).sort((a, c) => c[1] - a[1]).slice(0, 8);
    return { total, comp, bad: Object.entries(bad).sort((a, c) => c[1] - a[1]).slice(0, 12), raf };
  });
  console.log(`\n== ${r}: running animations ${res.total}, compositor-only ${res.comp}\n  main-thread animations:\n    ${res.bad.map(([k, n]) => n + 'x ' + k).join('\n    ')}\n  rAF callers in 2 s:\n    ${res.raf.map(([k, n]) => n + 'x ' + k).join('\n    ')}`);
  await ctx.close();
}
await b.close();
