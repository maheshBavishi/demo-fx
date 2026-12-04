import { chromium } from '@playwright/test';
import sharp from 'sharp';
const D = 'C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/homehero/';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const vps = { laptop: { viewport: { width: 1536, height: 864 } }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
for (const name of ['laptop', 'phone']) {
  const ctx = await browser.newContext({ ...vps[name], reducedMotion: 'no-preference' });
  await ctx.route(/home-motion\.js/, r => r.abort());
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('[data-fx-flayer].is-live'), null, { timeout: 25000 });
  await page.waitForTimeout(2500);
  // freeze the scene so both shots show the same frame
  const fr = page.frames().find(f => /localhost/.test(f.url()));
  await page.evaluate(() => { const f = document.querySelector('.fx-fstage iframe'); f.contentWindow.postMessage({ fx: 'pause' }, '*'); });
  await page.waitForTimeout(400);
  const a = await page.screenshot();
  await page.addStyleTag({ content: '.fx-fstage{-webkit-mask-image:none!important;mask-image:none!important}' });
  await page.waitForTimeout(300);
  const b = await page.screenshot();
  const box = await page.evaluate(() => { const r = document.querySelector('.fx-fstage').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); });
  const A = await sharp(a).raw().toBuffer({ resolveWithObject: true }), B = await sharp(b).raw().toBuffer();
  let diff = 0, n = 0; const out = Buffer.alloc(A.data.length);
  for (let i = 0; i < A.data.length; i += A.info.channels) { const d = Math.abs(A.data[i] - B[i]) + Math.abs(A.data[i + 1] - B[i + 1]) + Math.abs(A.data[i + 2] - B[i + 2]); if (d > 24) n++; diff += d; out[i] = out[i + 1] = out[i + 2] = Math.min(255, d * 4); if (A.info.channels === 4) out[i + 3] = 255; }
  await sharp(out, { raw: A.info }).png().toFile(D + name + '-maskdiff.png');
  await sharp(a).toFile(D + name + '-mask-on.png'); await sharp(b).toFile(D + name + '-mask-off.png');
  console.log(name, 'stage', box, 'pixels changed >24:', n, 'of', A.info.width * A.info.height);
  await ctx.close();
}
await browser.close();
