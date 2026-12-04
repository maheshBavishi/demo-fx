// Harvests the FINAL values of every animated counter from the captured site (which only ships start values
// in its HTML). For each page: the counter's parent element class, its index among same-class elements,
// the start text in the captured HTML, and the final text after the count-up finished.
// Usage: node scripts/harvest-counters.mjs http://127.0.0.1:4173 scripts/data/counters.json
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { ROUTES } from './routes.mjs';

const [base = 'http://127.0.0.1:4173', out = 'scripts/data/counters.json'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const result = {};
for (const route of ROUTES) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.route('**/fx-scene/**', (r) => r.abort());
  await page.goto(base + route, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  // scroll slowly so every counter is seen and runs to its end
  await page.evaluate(async () => {
    const H = document.documentElement.scrollHeight;
    for (let y = 0; y <= H; y += 300) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 160)); }
  });
  await page.waitForTimeout(3500);
  result[route] = await page.evaluate(() => {
    const out = [];
    for (const span of document.querySelectorAll('span[style*="tabular-nums"]')) {
      const host = span.parentElement;
      const cls = String(host.className || '');
      const same = cls ? [...document.querySelectorAll('[class="' + cls.replace(/"/g, '\\"') + '"]')] : [];
      out.push({ hostClass: cls, index: same.indexOf(host), final: span.textContent.trim() });
    }
    return out;
  });
  console.log(route.padEnd(52), result[route].length, 'counters', result[route].map((c) => c.final).join(' | '));
  await page.close();
}
fs.mkdirSync('scripts/data', { recursive: true });
fs.writeFileSync(out, JSON.stringify(result, null, 1));
await browser.close();
