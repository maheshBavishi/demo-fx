import { chromium } from '@playwright/test';
import sharp from 'sharp';
const out = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const ctx = await browser.newContext({ viewport: { width: 1536, height: 864 } }); const page = await ctx.newPage();
for (const [p, ys] of [['company', [1900, 3300]], ['', [2600, 4300]]]) {
  await page.goto('http://127.0.0.1:4173/' + p, { waitUntil: 'load' }); await page.waitForTimeout(3500);
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 500) { await page.mouse.wheel(0, 500); await page.waitForTimeout(80); }
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(1500);
  for (const [dir, y] of [['down', ys[0]], ['up', ys[1]]]) {
    if (dir === 'up') { await page.evaluate((v) => scrollTo(0, v + 1400), y); await page.waitForTimeout(1500); }
    await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y);
    const frames = [];
    for (let i = 0; i < 10; i++) { frames.push(await page.screenshot({ type: 'png' })); await page.waitForTimeout(110); }
    const tiles = await Promise.all(frames.map((b) => sharp(b).resize(512, 288).png().toBuffer()));
    const sheet = sharp({ create: { width: 512 * 5, height: 288 * 2, channels: 3, background: '#000' } }).composite(tiles.map((t, i) => ({ input: t, left: (i % 5) * 512, top: Math.floor(i / 5) * 288 })));
    await sheet.png().toFile(`${out}/${p || 'home'}-${dir}.png`);
  }
}
await browser.close(); console.log('done');
