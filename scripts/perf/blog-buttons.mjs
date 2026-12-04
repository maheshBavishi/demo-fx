// The Blog hero buttons: "Browse Insights" scrolls to the article list, "Open Live Account" opens the site's notice.
import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await page.goto(process.argv[2] + '/blog', { waitUntil: 'load' }); await page.waitForTimeout(2500);
await page.getByRole('link', { name: 'Read the Blog' }).click(); await page.waitForTimeout(1500);
const scroll = await page.evaluate(() => ({ y: Math.round(scrollY), listTop: Math.round(document.querySelector('[class*="blogList-module-scss-module__SJJH5G__blogSection"]').getBoundingClientRect().top) }));
await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(600);
await page.locator('.fx-blog-actions button', { hasText: 'Open Live Account' }).click(); await page.waitForTimeout(500);
const dlg = await page.evaluate(() => { const d = document.querySelector('dialog.fx-dialog'); return d ? { open: d.open, title: d.querySelector('.fx-dialog__title').textContent } : null; });
const stats = await page.evaluate(() => [...document.querySelectorAll('.fx-blog-stat')].map((s) => s.textContent));
console.log(JSON.stringify({ scroll, dlg, stats }));
await browser.close();
