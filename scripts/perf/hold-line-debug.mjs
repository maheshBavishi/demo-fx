// Debug: is the loading line (html.fx-bg-hold::before) animating and painted?
import { chromium } from '@playwright/test';
import sharp from 'sharp';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })).newPage();
await page.goto(process.argv[2] + '/stock', { waitUntil: 'load' }); await page.waitForTimeout(3000);
await page.evaluate(() => document.documentElement.classList.add('fx-bg-hold'));
for (let k = 0; k < 4; k++) {
  await page.waitForTimeout(250);
  const info = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement, '::before');
    return { op: cs.opacity, tf: cs.transform, anims: document.getAnimations().filter((a) => /hold/.test(a.animationName || '')).map((a) => `${a.animationName}:${a.playState}:${Math.round(a.currentTime)}`) };
  });
  const buf = await page.screenshot({ clip: { x: 0, y: 0, width: 390, height: 6 } });
  if (k === 2) await page.screenshot({ path: "../fxlyf-perf-reports/l4173/bgready/hold-line/line-look.png", clip: { x: 0, y: 0, width: 390, height: 70 } });
  const { data } = await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let lime = 0; for (let i = 0; i < data.length; i += 3) if (data[i + 1] > 45 && data[i + 1] > data[i + 2] + 25 && data[i] > data[i + 2]) lime++;
  console.log(JSON.stringify({ ...info, lime }));
}
await browser.close();
