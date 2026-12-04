import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await (await browser.newContext({ viewport: { width: 1536, height: 864 } })).newPage();
await page.goto('http://127.0.0.1:4173/company', { waitUntil: 'load' }); await page.waitForTimeout(3000);
await page.evaluate(() => { window.__added = []; new MutationObserver((r) => { for (const m of r) for (const n of m.addedNodes) if (n.nodeType === 1) window.__added.push((n.tagName + '.' + (n.className || '')).slice(0, 120) + ' parent=' + (n.parentElement ? (n.parentElement.tagName + '.' + n.parentElement.className).slice(0, 60) : '')); }).observe(document.body, { childList: true, subtree: true }); });
await page.mouse.click(700, 500); await page.waitForTimeout(80);
console.log(await page.evaluate(() => window.__added));
await browser.close();
