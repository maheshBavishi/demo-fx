// Every route at every required width (Chrome): loads with HTTP 200, has a title, a main landmark, the
// header and footer, no horizontal scrolling, no hidden-forever content and no script errors.
import { expect, test } from '@playwright/test';
import { blockScene, ROUTES, scrollThrough, watchErrors, WIDTHS } from './helpers';

for (const width of WIDTHS) {
  test.describe(`width ${width}`, () => {
    test.use({ viewport: { width, height: width < 768 ? 844 : 900 } });
    for (const route of ROUTES) {
      test(`${route}`, async ({ page }) => {
        const errors = watchErrors(page);
        await blockScene(page);
        const res = await page.goto(route, { waitUntil: 'load' });
        expect(res?.status()).toBe(200);
        await expect(page).toHaveTitle(/\S/);
        await expect(page.locator('main#main')).toHaveCount(1);
        await expect(page.locator('header[data-fx-header]')).toBeVisible();
        await expect(page.locator('footer')).toHaveCount(1);
        await scrollThrough(page);
        // "eventually revealed": under CPU load the renderer can need longer than a fixed pause
        await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('[data-reveal=""]:not([data-shown]):not([data-reveal-repeat][data-seen])')]
          .filter((el) => (el as HTMLElement).offsetParent !== null).length), { message: 'elements never revealed', timeout: 10_000 }).toBe(0);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, 'horizontal overflow (px)').toBeLessThanOrEqual(1);
        expect(errors).toEqual([]);
      });
    }
  });
}
