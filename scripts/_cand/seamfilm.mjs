import { chromium } from '@playwright/test';
import sharp from 'sharp';
const out = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
for (const [name, opt, kind, seam] of [
  ['laptop', { viewport: { width: 1536, height: 864 } }, 'land', [[700, 774], [1060, 690]]],
  ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, 'port', [[240, 1521], [500, 1413]]]]) {
  const ctx = await browser.newContext(opt); const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('http://127.0.0.1:4173/contact', { waitUntil: 'load' }); await page.waitForTimeout(2500);
  // where does the seam land on screen (through the art box transform)?
  const info = await page.evaluate(([seam]) => { const a = document.querySelector('.cnt__art'); if (!a) return null; const r = a.getBoundingClientRect(); const k = r.width / parseFloat(a.style.width);
    return { cls: a.className, k: +k.toFixed(4), box: [r.left, r.top + scrollY, r.width, r.height].map(Math.round), seamScreen: seam.map(([x, y]) => [Math.round(r.left + x * k), Math.round(r.top + scrollY + y * k)]), img: document.querySelector('.cnt__img')?.currentSrc.split('/').pop() }; }, [seam]);
  console.log(name, JSON.stringify(info), 'errors', errs.length);
  if (!info) { await ctx.close(); continue; }
  const [[x0, y0], [x1, y1]] = info.seamScreen; const pad = 60;
  const clip = { x: Math.max(0, Math.min(x0, x1) - pad), y: Math.max(0, Math.min(y0, y1) - pad), width: Math.abs(x1 - x0) + pad * 2, height: Math.abs(y1 - y0) + pad * 2 };
  await page.evaluate((y) => scrollTo(0, Math.max(0, y - 300)), clip.y); await page.waitForTimeout(400);
  const sy = await page.evaluate(() => scrollY); clip.y -= sy;
  const frames = []; for (let i = 0; i < 30; i++) { frames.push(await page.screenshot({ clip })); await page.waitForTimeout(375); }
  const tw = 360, th = Math.round(360 * clip.height / clip.width);
  const tiles = await Promise.all(frames.map((b) => sharp(b).resize(tw, th).png().toBuffer()));
  await sharp({ create: { width: tw * 5, height: th * 6, channels: 3, background: '#000' } }).composite(tiles.map((t, i) => ({ input: t, left: (i % 5) * tw, top: Math.floor(i / 5) * th }))).png().toFile(`${out}/seam-${name}.png`);
  await ctx.close();
}
await browser.close(); console.log('done');
