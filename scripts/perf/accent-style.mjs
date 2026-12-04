import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto(process.argv[2] + '/introducing-broker', { waitUntil: 'load' }); await page.waitForTimeout(1500);
console.log(JSON.stringify(await page.evaluate(() => {
  const h = [...document.querySelectorAll('h2')].find((e) => /pillars/.test(e.textContent)); const s = h.querySelector('span');
  const c = getComputedStyle(s), hc = getComputedStyle(h);
  return { h2: `${hc.fontWeight} ${hc.fontSize}/${hc.lineHeight} ${hc.fontFamily} ls ${hc.letterSpacing}`, color: c.color, bg: c.backgroundImage, clip: c.webkitBackgroundClip || c.backgroundClip, fill: c.webkitTextFillColor, display: c.display };
})));
await browser.close();
