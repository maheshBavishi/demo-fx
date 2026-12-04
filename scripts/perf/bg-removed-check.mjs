// After removing the animated backgrounds from Partners and Blog: no WebGL layer there, pages revealed promptly, Crypto
// still has its scene, no errors. Usage: node bg-removed-check.mjs <base>
import { chromium } from '@playwright/test';
const base = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
for (const [route, part] of [['/introducing-broker', '__introducingHero'], ['/blog', '__blogBanner'], ['/crypto', '__marketHeroSection'], ['/metals', '__marketHeroSection']]) {
  await page.goto(base + route, { waitUntil: 'load' }); await page.waitForTimeout(4000);
  console.log(route, JSON.stringify(await page.evaluate((part) => {
    const h = document.querySelector(`[class*="${part}"]`);
    const layer = h && h.querySelector(':scope > .fx-bg');
    return { layer: layer ? layer.className + ' display=' + getComputedStyle(layer).display : 'none mounted', canvases: h ? h.querySelectorAll('canvas').length : 0,
      marks: performance.getEntriesByType('mark').filter((m) => /fx-bg/.test(m.name)).map((m) => m.name + ' ' + Math.round(m.startTime)),
      hidden: document.documentElement.classList.contains('fx-bg-wait') };
  }, part)));
}
console.log('errors', JSON.stringify(errs));
await browser.close();
