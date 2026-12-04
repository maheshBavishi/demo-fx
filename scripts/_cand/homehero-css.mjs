import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] });
const ctx = await browser.newContext({ viewport: { width: 1536, height: 864 } });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' }); await page.waitForTimeout(3000);
console.log(JSON.stringify(await page.evaluate(() => ['headline', 'subtext', 'btnAlignment', 'statsRow', 'statItem', 'animationWrapper'].map(k => { const e = document.querySelector('[class*="__' + k + '"]'); if (!e) return [k, null]; const c = getComputedStyle(e); return [k, c.transitionProperty, c.transitionDuration, c.transitionDelay, c.transitionTimingFunction.slice(0, 80)]; }).concat([['iframe', getComputedStyle(document.querySelector('.fx-fstage iframe')).transition]])), null, 1));
await browser.close();
