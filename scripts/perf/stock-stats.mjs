import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
for (const [dev, opt] of [['desk', { viewport: { width: 1440, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true }]]) {
  const page = await (await browser.newContext(opt)).newPage();
  await page.goto(process.argv[2] + '/stock', { waitUntil: 'load' }); await page.waitForTimeout(2000);
  console.log(dev, JSON.stringify(await page.evaluate(() => {
    const hero = document.querySelector('main section, section');
    const nm = (e) => String(e.className).replace(/[A-Za-z]+-module-scss-module__\w+?__/g, '.');
    const stats = hero.querySelector('[class*="statsRow"], [class*="stats"]');
    const kids = [...stats.children].map((c) => { const s = getComputedStyle(c), b = c.getBoundingClientRect(); return nm(c) + ` ${Math.round(b.width)}x${Math.round(b.height)} bg=${s.backgroundColor} ${c.textContent.trim().slice(0, 20)}`; });
    const cont = hero.querySelector('[class*="contentAlignment"]'); const cs = getComputedStyle(cont); const cb = cont.getBoundingClientRect();
    const col = stats.parentElement; const img = hero.querySelector('[class*="imgWrapper"]');
    return { statsParent: nm(col), statsBox: getComputedStyle(stats).display + ' ' + getComputedStyle(stats).justifyContent, kids, contentPad: cs.padding, contentBox: [Math.round(cb.left), Math.round(cb.top), Math.round(cb.width)],
      heroPad: getComputedStyle(hero).padding, imgTop: img && Math.round(img.getBoundingClientRect().top), statsTop: Math.round(stats.getBoundingClientRect().top),
      order: [...cont.querySelectorAll(':scope > *, :scope > * > *')].slice(0, 14).map((e) => nm(e).slice(0, 30) + '@' + Math.round(e.getBoundingClientRect().top)) };
  })));
}
await browser.close();
