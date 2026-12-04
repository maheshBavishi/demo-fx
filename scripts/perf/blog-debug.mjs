import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
await page.goto(process.argv[2] + '/blog', { waitUntil: 'load' });
for (const ms of [1000, 3000, 8000]) {
  await page.waitForTimeout(ms === 1000 ? 1000 : ms === 3000 ? 2000 : 5000);
  console.log(ms, JSON.stringify(await page.evaluate(() => {
    const h = document.querySelector('[class*="blogHero-module-scss-module__TTXdiG__blogBanner"]');
    const k = h && Object.keys(h).find((x) => x.startsWith('__reactFiber$'));
    let f = k && h[k], chain = []; for (let i = 0; f && i < 40; i++, f = f.return) if (f.flags & 4098) chain.push(i + ':' + f.flags + ':' + f.tag);
    return { wait: document.documentElement.classList.contains('fx-bg-wait'), actions: !!document.querySelector('.fx-blog-actions'), blogScript: !!window.__fxBlogHero,
      fx: h && !!h.querySelector(':scope > .fx-bg'), live: h && h.querySelector(':scope > .fx-bg')?.className, hasFiber: !!k, alt: k ? !!h[k].alternate : null, flagged: chain.slice(0, 5),
      marks: performance.getEntriesByType('mark').filter((m) => /fx-bg/.test(m.name)).map((m) => m.name + ' ' + Math.round(m.startTime)) };
  })));
}
console.log('errors', errs.slice(0, 8));
await browser.close();
