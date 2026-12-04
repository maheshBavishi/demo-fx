// Loads a page, waits for hydration, reports React hydration errors (#418/#423/#425) and console errors, and the text
// of the hero headline/subtext after hydration (to confirm the server text was kept). Also an in-app visit from /stock.
import { chromium } from '@playwright/test';
const [base, route] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const msgs = []; page.on('console', (m) => { if (m.type() === 'error' || /hydrat|#41[89]|#42[35]/i.test(m.text())) msgs.push(m.type() + ': ' + m.text().slice(0, 200)); });
page.on('pageerror', (e) => msgs.push('pageerror: ' + String(e).slice(0, 200)));
await page.goto(base + route, { waitUntil: 'load' }); await page.waitForTimeout(3500);
const read = () => page.evaluate(() => { const h = document.querySelector('main section h1, section h1'); const p = h && h.parentElement.querySelector('p'); return { h1: h && h.textContent, p: p && p.textContent.slice(0, 80), buttons: [...document.querySelectorAll('.fx-blog-btn')].map((b) => b.textContent), stats: document.querySelectorAll('.fx-blog-stat').length }; });
console.log('direct', JSON.stringify(await read()));
await page.goto(base + '/stock', { waitUntil: 'load' }); await page.waitForTimeout(2500);
await page.evaluate((r) => window.next.router.push(r), route); await page.waitForTimeout(2500);
console.log('in-app', JSON.stringify(await read()));
console.log('messages', JSON.stringify(msgs));
await browser.close();
