import { chromium } from '@playwright/test';
const OUT = 'C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-blog/vp/';
import fs from 'fs'; fs.mkdirSync(OUT, { recursive: true });
const pages = process.argv[3].split(',');
const sizes = process.argv[2].split(',').map((s) => s.split('x').map(Number));
const browser = await chromium.launch({ channel: 'chrome' });
for (const [W, H] of sizes) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  for (const p of pages) {
    const slug = p === 'blog' ? 'index' : p.split('/').pop().slice(0, 24);
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:4173/' + p, { waitUntil: 'load' }); await page.waitForTimeout(4000);
    const SH = await page.evaluate(() => document.documentElement.scrollHeight);
    let i = 0;
    for (let y = 0; y < SH; y += Math.round(H * 0.85)) {
      await page.evaluate((v) => scrollTo(0, v), y - 120); await page.waitForTimeout(250);
      await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(1300);
      await page.screenshot({ path: `${OUT}${slug}-${W}-${String(i++).padStart(2, '0')}.png` });
    }
    await page.close();
  }
  await ctx.close();
}
await browser.close();
