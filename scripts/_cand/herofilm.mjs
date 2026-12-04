import { chromium } from '@playwright/test';
import sharp from 'sharp';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const ctx = await browser.newContext({ viewport: { width: 1536, height: 864 } }); const page = await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('http://127.0.0.1:4173/contact', { waitUntil: 'load' }); await page.waitForTimeout(3000);
console.log(await page.evaluate(() => { const a = document.querySelector('.cnt__art'); if (!a) return 'no art'; const r = a.getBoundingClientRect(); return { art: [r.left, r.top, r.width, r.height].map(Math.round), k: a.style.getPropertyValue('--k'), kids: a.children.length, mask: getComputedStyle(document.querySelector('.cnt__sheen')).maskImage.slice(0, 60) }; }));
const frames = [];
for (let i = 0; i < 12; i++) { frames.push(await page.screenshot()); await page.waitForTimeout(420); }
const tiles = await Promise.all(frames.map((b) => sharp(b).resize(640, 360).png().toBuffer()));
await sharp({ create: { width: 640 * 4, height: 360 * 3, channels: 3, background: '#000' } }).composite(tiles.map((t, i) => ({ input: t, left: (i % 4) * 640, top: Math.floor(i / 4) * 360 }))).png().toFile(process.argv[2]);
console.log('errors', errs.length ? errs : 'none'); await browser.close();
