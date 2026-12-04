// Mobile menu before the page's JavaScript has run (components/layout/SiteHeader.tsx, "native" phase): the server
// HTML carries a working menu (native popover), and React takes it over at hydration in whatever state the visitor
// left it. The page's script chunks are held back to keep the page un-hydrated for as long as a test needs
// (inline scripts still run, as on a slow phone).
import { expect, test, type Page, type Route } from '@playwright/test';
import { blockScene, watchErrors } from './helpers';

const CHUNK = /\/_next\/static\/chunks\/.+\.js(\?.*)?$/;
const BUTTON = { name: 'Toggle navigation menu' };

/** Holds every script chunk request; the returned function lets them (and later ones) through. */
async function holdScripts(page: Page) {
  const held: Route[] = [];
  const hold = (r: Route) => { held.push(r); };
  await page.route(CHUNK, hold);
  return async () => {
    await page.unroute(CHUNK, hold);
    for (const r of held.splice(0)) await r.continue();
  };
}
const tap = async (page: Page, sel: ReturnType<Page['locator']>) => {
  const b = await sel.boundingBox();
  if (!b) throw new Error('not visible');
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
};
/** React has hydrated the header and taken the menu over (no popover attributes left). */
const reactOwnsMenu = (page: Page) => expect(page.locator('[aria-label="Toggle navigation menu"]')).toHaveAttribute('aria-expanded', /true|false/, { timeout: 30_000 });

test.describe('mobile menu before hydration', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test.beforeEach(async ({ page }) => { await blockScene(page); });

  test('opens, toggles Markets and closes (Escape, outside tap) before the scripts run; ends closed after hydration', async ({ page }) => {
    const errors = watchErrors(page);
    const release = await holdScripts(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const toggle = page.getByRole('button', BUTTON);
    const drawer = page.locator('#fx-mobile-menu');
    await expect(toggle).toHaveAttribute('popovertarget', 'fx-mobile-menu');
    await tap(page, toggle);
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Blog' })).toBeVisible();
    await tap(page, drawer.getByRole('button', { name: 'Markets' }));
    await expect(drawer.getByRole('link', { name: /Forex/ })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await tap(page, toggle);
    await expect(drawer).toBeVisible();
    // Drawer top is 60px with max-height calc(100vh - 80px) = 764px -> bottom <= 824px (803px when Markets is expanded).
    await page.touchscreen.tap(195, 834);   // the backdrop below the drawer
    await expect(drawer).toBeHidden();
    await release();
    await reactOwnsMenu(page);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(drawer).toHaveCount(0);
    await expect(toggle).not.toHaveAttribute('popovertarget');
    expect(errors).toEqual([]);
  });

  test('a menu opened before hydration stays open after it (Markets list too), then works as before', async ({ page }) => {
    const errors = watchErrors(page);
    const release = await holdScripts(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const toggle = page.getByRole('button', BUTTON);
    const drawer = page.locator('#fx-mobile-menu');
    await tap(page, toggle);
    await tap(page, drawer.getByRole('button', { name: 'Markets' }));
    await expect(drawer.getByRole('link', { name: /Forex/ })).toBeVisible();
    await release();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true', { timeout: 30_000 });
    await expect(drawer).toBeVisible();
    await expect(drawer).not.toHaveAttribute('popover');
    await expect(drawer.getByRole('button', { name: 'Markets' })).toHaveAttribute('aria-expanded', 'true');
    await expect(drawer.getByRole('link', { name: /Forex/ })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);
    await expect(toggle).toBeFocused();
    await tap(page, toggle);
    await expect(drawer).toBeVisible();
    await drawer.getByRole('link', { name: 'Company' }).click();
    await expect(page).toHaveURL(/\/company$/);
    await expect(drawer).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('"Open Live Account" tapped in the menu before hydration opens the account dialog once the page is ready', async ({ page }) => {
    const release = await holdScripts(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await tap(page, page.getByRole('button', BUTTON));
    await tap(page, page.locator('#fx-mobile-menu').getByRole('button', { name: 'Open Live Account' }));
    await release();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 30_000 });
  });
});

test.describe('mobile menu without JavaScript', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, javaScriptEnabled: false });

  test('opens, shows every link and navigates', async ({ page }) => {
    await page.goto('/');
    const drawer = page.locator('#fx-mobile-menu');
    await tap(page, page.getByRole('button', BUTTON));
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('link', { name: /Forex/ })).toBeVisible();
    await tap(page, drawer.getByRole('link', { name: 'Company' }));   // locator.tap never saw the link "stable" with JavaScript off
    await expect(page).toHaveURL(/\/company$/);
  });
});

test('desktop: no mobile menu, header as before', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await reactOwnsMenu(page);
  await expect(page.locator('[aria-label="Toggle navigation menu"]')).toBeHidden();
  await expect(page.locator('#fx-mobile-menu')).toHaveCount(0);
  await expect(page.locator('header [popover], header [popovertarget], header [data-fx-acc]')).toHaveCount(0);
});
