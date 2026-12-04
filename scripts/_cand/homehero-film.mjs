import { chromium } from '@playwright/test';
import sharp from 'sharp';
const D = 'C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/homehero/';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const vps = { laptop: { viewport: { width: 1536, height: 864 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
async function sheet(bufs, name, w, h, labels) {
  const cols = 4, tw = w, th = h; const rows = Math.ceil(bufs.length / cols);
  const comp = await Promise.all(bufs.map(async (b, i) => ({ input: await sharp(b).resize(tw, th).composite([{ input: Buffer.from(`<svg width="${tw}" height="24"><rect width="120" height="24" fill="black"/><text x="4" y="17" fill="yellow" font-size="16" font-family="Arial">${labels[i]}</text></svg>`), top: 0, left: 0 }]).png().toBuffer(), left: (i % cols) * tw, top: Math.floor(i / cols) * th })));
  await sharp({ create: { width: cols * tw, height: rows * th, channels: 3, background: '#000' } }).composite(comp).jpeg({ quality: 82 }).toFile(D + name);
}
for (const name of ['laptop', 'phone']) {
  const ctx = await browser.newContext(vps[name]);
  await ctx.addInitScript(() => { if (window.top !== window) return; const iv = setInterval(() => { const L = document.querySelector('[data-fx-flayer]'); if (L && L.classList.contains('is-live') && !window.__live) { window.__live = performance.now(); clearInterval(iv); } }, 10); });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' });
  const t0 = await page.evaluate(() => performance.now());
  const A = [], LA = [];
  for (let i = 0; i < 12; i++) { const s = Date.now(); A.push(await page.screenshot({ type: 'jpeg', quality: 70 })); LA.push(Math.round(t0 + i * 150) + 'ms'); const w = 150 - (Date.now() - s); if (w > 0) await page.waitForTimeout(w); }
  await page.waitForFunction(() => window.__live, null, { timeout: 20000, polling: 20 });
  const tl = await page.evaluate(() => [window.__live, performance.now()]);
  const B = [], LB = [];
  for (let i = 0; i < 12; i++) { const s = Date.now(); const t = await page.evaluate(() => performance.now()); B.push(await page.screenshot({ type: 'jpeg', quality: 70 })); LB.push('L+' + Math.round(t - tl[0])); const w = 150 - (Date.now() - s); if (w > 0) await page.waitForTimeout(w); }
  const [w, h] = name === 'laptop' ? [480, 270] : [195, 422];
  await sheet(A, name + '-load.jpg', w, h, LA); await sheet(B, name + '-live.jpg', w, h, LB);
  // F crop at full res for live
  console.log(name, 'load@', Math.round(t0), 'live@', Math.round(tl[0]));
  await ctx.close();
}
await browser.close();
