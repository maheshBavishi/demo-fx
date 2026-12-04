import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:4173/blog/macroeconomic-catalysts-nfp-cpi-currency-pairs', { waitUntil: 'load' }); await page.waitForTimeout(2500);
const H = await page.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < H; y += 400) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(150); }
await page.locator('[class*="relatedThumbWrapper"]').nth(2).scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
console.log(await page.evaluate(() => [...document.querySelectorAll('img')].filter(i => i.closest('[class*="relatedThumbWrapper"],[class*="bannerWrapper"]')).map(i => { const b = i.getBoundingClientRect(); const c = getComputedStyle(i); return `${i.currentSrc.split('/').slice(-1)} nat ${i.naturalWidth}x${i.naturalHeight} box ${Math.round(b.width)}x${Math.round(b.height)} fit ${c.objectFit} sel ${i.closest('[class*="relatedThumbWrapper"]') ? 'relatedThumbWrapper' : 'banner'}`; }).join('\n')));
const el = page.locator('[class*="relatedThumbWrapper"]').nth(2); await el.screenshot({ path: 'C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-blog/related-risk-thumb-390.png' });
await b.close();
