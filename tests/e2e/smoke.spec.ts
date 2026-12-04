// Cross-browser smoke check of key pages at desktop and phone width, plus the live F logo (Chrome).
import { expect, test } from '@playwright/test';
import { blockScene, scrollThrough, watchErrors } from './helpers';

const KEY = ['/', '/account-type', '/forex', '/blog', '/contact', '/terms', '/blog/mt5-vs-ctrader-choosing-trading-terminal'];

for (const width of [1440, 390]) {
  for (const route of KEY) {
    test(`${route} @${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      const errors = watchErrors(page);
      await blockScene(page);
      expect((await page.goto(route))?.status()).toBe(200);
      await scrollThrough(page);
      await expect.poll(() => page.locator('[data-reveal=""]:not([data-shown]):not([data-reveal-repeat][data-seen])').evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent).length),
        { message: 'elements never revealed', timeout: 10_000 }).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
      expect(errors).toEqual([]);
    });
  }
}

// With "reduce motion" on, pages must hydrate without errors. A component that reads the setting during its first
// render (e.g. framer-motion's useReducedMotion) renders differently from the server HTML, React throws #418 and
// redraws the whole page; the captured home page did exactly that (fixed 2026-11-24, docs/FXLYF-3D-BACKGROUNDS.md).
test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  for (const route of KEY) {
    test(`${route} hydrates without errors @1440`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const errors = watchErrors(page);
      await blockScene(page);
      expect((await page.goto(route))?.status()).toBe(200);
      await page.locator('html[data-reveal-ready]').waitFor({ state: 'attached' });
      await page.waitForTimeout(500);
      expect(errors).toEqual([]);
    });
  }
});

test('home: the live F logo scene loads and fades in (Chrome)', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'the 3D scene needs WebGPU/WebGL as available in Chrome');
  // BLOCKED, not passing: the prebuilt scene only starts with its original site's page data (/_payload.json,
  // third-party Hashgraph Ventures content), which is deliberately not published. See
  // docs/FXLYF-COMPLIANCE-MATRIX.md A9. Remove this line once an owned scene / licensed data exists.
  test.fixme(process.env.NEXT_PUBLIC_FX_SCENE !== 'on', 'BLOCKED: F-logo scene off — needs third-party page data (compliance A9)');
  await page.goto('/');
  const frame = page.locator('[data-fx-flayer] iframe');
  await expect(frame).toHaveAttribute('src', /\/fx-scene\/index\.html$/);
  await expect(page.locator('[data-fx-flayer]')).toHaveClass(/is-live/, { timeout: 30_000 });
});
