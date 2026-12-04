// Keyboard and accessible-name checks (Chrome). Automated: this complements, and does not replace, a manual
// screen-reader pass (procedure in docs/FXLYF-ACCESSIBILITY-REPORT.md).
import { expect, test, type Page } from '@playwright/test';
import { blockScene } from './helpers';

test.beforeEach(async ({ page }) => { await blockScene(page); });

/** Tab until the focused element matches, max n presses; returns false when not reached. */
async function tabTo(page: Page, match: (el: { tag: string; text: string; label: string }) => boolean, n = 40) {
  for (let i = 0; i < n; i++) {
    await page.keyboard.press('Tab');
    const el = await page.evaluate(() => { const a = document.activeElement as HTMLElement | null; return { tag: a?.tagName || '', text: (a?.innerText || '').trim().toLowerCase(), label: (a?.getAttribute('aria-label') || '').toLowerCase() }; });   // innerText follows CSS uppercase
    if (match(el)) return true;
  }
  return false;
}

const focusIndicator = (page: Page) => page.evaluate(() => {
  const a = document.activeElement as HTMLElement; const cs = getComputedStyle(a);
  return (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== 'none');
});

test.describe('keyboard', () => {
  test('first Tab reaches "Skip to content", Enter moves focus to the main content', async ({ page }) => {
    await page.goto('/company');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('MAIN');
  });

  test('header links and the CTA show a visible focus indicator', async ({ page }) => {
    await page.goto('/');
    expect(await tabTo(page, (e) => e.text === 'account types')).toBe(true);
    expect(await focusIndicator(page)).toBe(true);
    expect(await tabTo(page, (e) => e.text.includes('open live account'))).toBe(true);
    expect(await focusIndicator(page)).toBe(true);
  });

  test('Markets menu opens with Enter and its links are reachable by Tab', async ({ page }) => {
    await page.goto('/company');
    expect(await tabTo(page, (e) => e.text.startsWith('markets'))).toBe(true);
    await page.keyboard.press('Enter');
    await expect(page.locator('nav[aria-label="Main navigation"]').getByRole('button', { name: 'Markets' })).toHaveAttribute('aria-expanded', 'true');
    expect(await tabTo(page, (e) => e.text.includes('forex'), 6)).toBe(true);
  });

  test('account dialog: opened by keyboard, focus starts inside, stays inside, returns on Escape', async ({ page }) => {
    await page.goto('/account-type');
    const opener = page.locator('header').getByRole('button', { name: 'Open Live Account' });
    await opener.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      // the page behind a modal dialog is inert: focus is either in the dialog or on the browser chrome (body)
      expect(await page.evaluate(() => { const a = document.activeElement; return !a || a === document.body || !!a.closest('dialog'); })).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test('contact form: empty submit moves focus to the first invalid field, errors are linked', async ({ page }) => {
    await page.goto('/contact');
    await page.getByRole('button', { name: 'Send a Message' }).focus();
    await page.keyboard.press('Enter');
    const name = page.getByRole('textbox', { name: 'Name*', exact: true });
    await expect(name).toBeFocused();
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    const describedBy = await name.getAttribute('aria-describedby');
    await expect(page.locator(`#${describedBy}`)).toHaveText('Please enter your name');
  });

  test('footer newsletter: the error is announced in an alert region', async ({ page }) => {
    await page.goto('/blog');
    const footer = page.locator('footer');
    await footer.getByRole('textbox').fill('not-an-email');
    await footer.getByRole('button', { name: 'Submit' }).press('Enter');
    await expect(footer.getByRole('alert')).toContainText('valid email');
  });
});

test.describe('names', () => {
  for (const route of ['/', '/account-type', '/forex', '/contact', '/blog']) {
    test(`every visible button and link has an accessible name: ${route}`, async ({ page }) => {
      await page.goto(route);
      const unnamed = await page.evaluate(() => [...document.querySelectorAll('a[href], button')]
        .filter((el) => (el as HTMLElement).offsetParent !== null && !el.closest('[aria-hidden="true"]'))
        .filter((el) => !((el as HTMLElement).innerText.trim() || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title') || el.querySelector('img[alt]:not([alt=""])')))
        .map((el) => el.outerHTML.slice(0, 120)));
      expect(unnamed).toEqual([]);
    });
  }
});
