import type { Page } from '@playwright/test';

export const ROUTES = [
  '/', '/account-type', '/blog', '/company', '/contact', '/forex', '/metals', '/indices', '/commodities', '/stock', '/crypto',
  '/introducing-broker', '/privacy-policy', '/risk-disclosure', '/restricted-countries', '/kyc-policy', '/client-agreement',
  '/privacy', '/kyc', '/restricted', '/terms',
  '/blog/algorithmic-execution-api-webhooks-retail-traders', '/blog/gold-silver-central-bank-accumulation-trends',
  '/blog/institutional-trading-strategies-volatile-forex-markets', '/blog/macroeconomic-catalysts-nfp-cpi-currency-pairs',
  '/blog/mastering-candlestick-confirmation-order-flow', '/blog/mt5-vs-ctrader-choosing-trading-terminal',
  '/blog/risk-management-position-sizing-drawdown-control', '/blog/understanding-multi-asset-liquidity-zero-pip-spreads',
];
export const WIDTHS = [1920, 1440, 1024, 768, 430, 390, 360];

/** Collects uncaught page errors and console errors (the 3D scene, blocked in most tests, is ignored). */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/fx-scene|ERR_FAILED|ERR_ABORTED|net::ERR_BLOCKED/.test(t)) return;
    errors.push('console: ' + t);
  });
  return errors;
}

export async function blockScene(page: Page) {
  await page.route('**/fx-scene/**', (r) => r.fulfill({ status: 204, body: '' }));
}

/** Scroll through the page so every scroll-in element is revealed. */
export async function scrollThrough(page: Page) {
  // scrolling before the page is interactive (slow headless WebKit) would race the reveal observer
  await page.locator('html[data-reveal-ready]').waitFor({ state: 'attached' });
  await page.evaluate(async () => {
    // wait for a rendered frame at every position (as real scrolling has); a bare timer lets headless
    // WebKit skip frames and coalesce scroll events, so positions are never "seen" by the page
    const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
    for (let y = 0; y <= document.documentElement.scrollHeight; y += 500) { window.scrollTo(0, y); await frame(); }
    await frame();
    window.scrollTo(0, 0);
  });
}
