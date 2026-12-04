import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const page = await (await browser.newContext({ viewport: { width: 1536, height: 864 } })).newPage();
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' }); await page.waitForTimeout(4000);
console.log(JSON.stringify(await page.evaluate(async () => {
  return [...document.querySelectorAll('.fx-bg')].map(e => { const r = e.getBoundingClientRect(); const c = e.querySelector('canvas'); return { cls: e.className, parent: e.parentElement.className.toString().split('__').pop(), sect: (e.closest('section')||{}).className?.toString().split('__').pop(), top: Math.round(r.top + scrollY), h: Math.round(r.height), canvas: c ? [c.width, c.height] : null, scene: e.dataset.scene || e.getAttribute('data-fx-bg') }; });
})));
await browser.close();
