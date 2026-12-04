// The original site's framer-motion behaviours restored by components/interactive/MotionExtras.tsx:
// scroll-linked laptop, replaying entrances, hover lifts (see docs/FXLYF-DESIGN-PARITY.md "Motion parity").
import { expect, test } from '@playwright/test';
import { blockScene } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await blockScene(page);
  await page.goto('/');
  await page.locator('html[data-reveal-ready]').waitFor({ state: 'attached' });
});

test('laptop straightens up as the section scrolls into the centre', async ({ page }) => {
  const box = page.locator('[class*="WFhPBa__laptopContainer"]');
  await expect(box).toHaveAttribute('style', /rotateX\(48deg\)/);   // start pose before the section is reached
  await page.locator('[class*="WFhPBa__laptopStage"]').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await expect.poll(() => box.evaluate((el) => Number(/rotateX\(([-\d.e]+)deg\)/.exec(el.style.transform)?.[1] ?? 99)),
    { timeout: 10_000 }).toBeLessThan(5);
});

test('"Why Choose Us" entrance replays when it comes back into view', async ({ page }) => {
  const title = page.locator('h2', { hasText: 'Built For High-Performance' });
  await title.scrollIntoViewIfNeeded();
  await expect(title).toHaveAttribute('data-shown', '');
  await page.evaluate(() => window.scrollTo(0, 0));                  // section now below the view
  await expect(title).not.toHaveAttribute('data-shown', '');
  await title.scrollIntoViewIfNeeded();
  await expect(title).toHaveAttribute('data-shown', '');
});

test('nested hover: a value card lifts and its image grows at the same time', async ({ page }) => {
  await page.goto('/company');
  await page.locator('html[data-reveal-ready]').waitFor({ state: 'attached' });
  const card = page.locator('[class*="mqaf1G__cardBox"]').filter({ has: page.locator('[class*="mqaf1G__imgWrap"] img') }).first();
  const img = card.locator('[class*="mqaf1G__imgWrap"] img');
  await img.scrollIntoViewIfNeeded();
  await img.hover({ force: true });
  await expect.poll(() => card.evaluate((el) => getComputedStyle(el).translate), { timeout: 5_000 }).toBe('0px -6px');
  await expect.poll(() => img.evaluate((el) => getComputedStyle(el).scale), { timeout: 5_000 }).toBe('1.04');
});

test('market cards lift on mouse hover', async ({ page }) => {
  const card = page.locator('[class*="7Ui-Ha__card"]').first();
  await card.scrollIntoViewIfNeeded();
  await card.hover({ force: true });
  await expect.poll(() => card.evaluate((el) => getComputedStyle(el).translate), { timeout: 5_000 }).toBe('0px -10px');
});
