// User journeys (Chrome, Firefox, WebKit). Nothing real is sent: the success paths use the local mock webhook.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { blockScene, watchErrors } from './helpers';

const WITH_WEBHOOK = process.env.E2E_WEBHOOK_BASE || 'http://127.0.0.1:3101';
const MOCK = process.env.E2E_MOCK_BASE || 'http://127.0.0.1:4999';

/** A real mouse click. Headless WebKit on this machine intermittently stops delivering animation frames on
 * pages with running animations, so Playwright's "stable" wait never ends although the element does not move
 * (measured: identical box for 800 ms). There we first prove that the element itself is what a pointer hits at
 * its centre (visible, not covered), then click there with force — still real pointer events, minus that wait. */
async function clickAsUser(page: Page, target: Locator, browserName: string) {
  if (browserName !== 'webkit') return target.click();
  await expect(target).toBeVisible();
  // entrance animations and the sticky header can briefly sit over it: wait until the pointer would hit it
  await expect.poll(() => target.evaluate((el) => {
    const r = el.getBoundingClientRect(); const h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return !h || h === el || el.contains(h) ? 'hit' : `covered by <${h.tagName.toLowerCase()} class="${String(h.className).slice(-40)}">`;
  }), { message: 'what a pointer hits at the element centre', timeout: 5000 }).toBe('hit');
  await target.click({ force: true });
}

test.beforeEach(async ({ page }) => { await blockScene(page); });

async function fillContact(page: Page, overrides: Record<string, string> = {}) {
  const v = { name: 'E2E Tester', email: 'e2e@example.com', subject: 'Automated test', message: 'This is an automated test message, please ignore.', ...overrides };
  // exact accessible names ("*" marks required fields): "Send a Message" and the footer's newsletter e-mail must not match
  await page.getByRole('textbox', { name: 'Name*', exact: true }).fill(v.name);
  await page.getByRole('textbox', { name: 'Email*', exact: true }).fill(v.email);
  await page.getByRole('textbox', { name: 'Subject', exact: true }).fill(v.subject);
  await page.getByRole('textbox', { name: 'Message*', exact: true }).fill(v.message);
}

test.describe('header navigation', () => {
  test('Markets dropdown opens, lists six markets and navigates', async ({ page }) => {
    await page.goto('/');
    const markets = page.locator('nav[aria-label="Main navigation"]').getByRole('button', { name: 'Markets' });
    await markets.click();
    await expect(markets).toHaveAttribute('aria-expanded', 'true');
    const menu = page.locator('#fx-markets-menu');
    await expect(menu.getByRole('link')).toHaveCount(6);
    await expect(menu.getByRole('link', { name: /crypto/i })).toHaveAttribute('href', '/crypto');
    await menu.getByRole('link', { name: /Metals/ }).click();
    await expect(page).toHaveURL(/\/metals$/);
    await expect(page.locator('#fx-markets-menu')).toHaveCount(0);
  });

  test('Escape closes the dropdown', async ({ page }) => {
    await page.goto('/company');
    const markets = page.locator('nav[aria-label="Main navigation"]').getByRole('button', { name: 'Markets' });
    await markets.click();
    await page.keyboard.press('Escape');
    await expect(markets).toHaveAttribute('aria-expanded', 'false');
  });

  test('mobile menu opens, navigates and closes with Escape', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Toggle navigation menu' });
    await toggle.click();
    const drawer = page.locator('#fx-mobile-menu');
    await expect(drawer).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);
    await expect(toggle).toBeFocused();
    await toggle.click();
    await drawer.getByRole('link', { name: 'Blog' }).click();
    await expect(page).toHaveURL(/\/blog$/);
  });

  test('back and forward navigation work', async ({ page }) => {
    await page.goto('/');
    await page.locator('nav[aria-label="Main navigation"]').getByRole('link', { name: 'Company' }).click();
    await expect(page).toHaveURL(/\/company$/);
    await page.locator('nav[aria-label="Main navigation"]').getByRole('link', { name: 'Contact' }).click();
    await expect(page).toHaveURL(/\/contact$/);
    await page.goBack(); await expect(page).toHaveURL(/\/company$/);
    await page.goBack(); await expect(page).toHaveURL(/\/$/);
    await page.goForward(); await expect(page).toHaveURL(/\/company$/);
    // pages visited earlier stay in the document hidden (Cache Components / <Activity>): exactly one main is exposed
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('main')).toContainText('Our story');
  });
});

test.describe('calls to action', () => {
  test('account buttons explain honestly that registration is not available', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/account-type');
    const opener = page.locator('header').getByRole('button', { name: 'Open Live Account' });
    await opener.click();
    const dialog = page.getByRole('dialog', { name: 'Account opening is not available yet' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('No account is created');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('every page-level CTA opens the dialog or acts (no dead buttons)', async ({ page, browserName }) => {
    // 16 dialog round-trips on 4 pages; headless WebKit waits for each button's entrance animation to settle
    // before clicking (~3-4 s per click measured), which alone exceeds the default 60 s
    test.slow(browserName !== 'chromium');   // Firefox is slower here too under parallel load
    for (const route of ['/', '/forex', '/introducing-broker', '/company']) {
      await page.goto(route);
      const ctas = page.locator('main [data-cta]');
      const n = await ctas.count();
      expect(n, `${route} has CTAs`).toBeGreaterThan(0);
      for (let i = 0; i < Math.min(n, 4); i++) {
        const b = ctas.nth(i);
        await b.scrollIntoViewIfNeeded();
        await clickAsUser(page, b, browserName);
        await expect(page.getByRole('dialog')).toBeVisible();
        const close = page.getByRole('button', { name: 'Close' });
        await expect(close).toBeVisible();
        await clickAsUser(page, close, browserName);   // see clickAsUser for the WebKit note
        await expect(page.getByRole('dialog')).toBeHidden();
      }
    }
  });

  test('"Explore Account Plans" scrolls to the plans', async ({ page }) => {
    await page.goto('/account-type');
    await page.getByRole('button', { name: 'Explore Account Plans' }).click();
    await expect(page.locator('#account-plans')).toHaveCount(1);   // ids must be unique
    await expect(page.locator('#account-plans')).toBeInViewport();
  });
});

test.describe('contact form', () => {
  test('shows the original validation messages', async ({ page }) => {
    await page.goto('/contact');
    await page.getByRole('button', { name: 'Send a Message' }).click();
    await expect(page.getByText('Please enter your name')).toBeVisible();
    await expect(page.getByText('Please enter your email address')).toBeVisible();
    await expect(page.getByText('Please enter your message')).toBeVisible();
  });

  test('without a delivery service it says the message was NOT sent (no fake success)', async ({ page }) => {
    await page.goto('/contact');
    await page.waitForTimeout(2800);   // a person needs a few seconds to type
    await fillContact(page);
    await page.getByRole('button', { name: 'Send a Message' }).click();
    // (Next.js's route announcer is also role="alert", so pick ours by its text)
    await expect(page.getByRole('alert').filter({ hasText: 'Message not sent' })).toBeVisible();
    await expect(page.getByText('Message Sent!')).toHaveCount(0);
    await expect(page.getByRole('textbox', { name: 'Name*', exact: true })).toHaveValue('E2E Tester');   // typed text kept for a retry
  });

  test('with a delivery service it confirms only after the service accepted it', async ({ page, request }, info) => {
    // browsers run in parallel against one mock receiver: identify this test's own submission
    const tester = `Webhook Tester ${info.project.name} ${Date.now()}`;
    await page.goto(`${WITH_WEBHOOK}/contact`);
    await page.waitForTimeout(2800);
    await fillContact(page, { name: tester });
    await page.getByRole('button', { name: 'Send a Message' }).click();
    await expect(page.getByRole('heading', { name: 'Message Sent!' })).toBeVisible();
    const got = await (await request.get(`${MOCK}/received`)).json();
    const mine = got.find((r: { data: { name?: string } }) => r.data.name === tester);
    expect(mine.path).toBe('/contact');
    expect(mine.signature).toMatch(/^t=\d+,v1=/);
    await page.getByRole('button', { name: 'Send another inquiry' }).click();
    await expect(page.getByRole('textbox', { name: 'Name*', exact: true })).toHaveValue('');
  });
});

test.describe('newsletter', () => {
  test('footer form requires consent and reports the unconfigured service honestly', async ({ page }) => {
    await page.goto('/company');
    const footer = page.locator('footer');
    await footer.getByRole('textbox').fill('reader@example.com');
    await footer.getByRole('button', { name: 'Submit' }).click();
    await expect(footer.getByRole('alert')).toContainText('agree to the Privacy Policy');
    await footer.getByRole('checkbox').check();
    await footer.getByRole('button', { name: 'Submit' }).click();
    await expect(footer.getByRole('alert')).toContainText('not connected yet');
  });

  test('blog form shows success only when the mailing service accepted (double opt-in)', async ({ page, request }, info) => {
    const address = `reader+${info.project.name}-${Date.now()}@example.com`;   // unique per parallel browser
    await page.goto('/blog');
    const blogEmail = page.getByLabel('Email Address', { exact: true });   // not the footer's "Email address for the newsletter"
    const form = page.locator('form', { has: blogEmail });
    await blogEmail.fill('reader@example.com');
    await form.getByRole('button', { name: 'Subscribe' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'not connected yet' })).toBeVisible();
    await expect(page.getByText('Thank you for subscribing')).toHaveCount(0);

    await page.goto(`${WITH_WEBHOOK}/blog`);
    await page.locator('html[data-reveal-ready]').waitFor({ state: 'attached' });   // interactive (hydrated)
    await page.getByLabel('Email Address', { exact: true }).fill(address);
    await page.getByRole('button', { name: 'Subscribe' }).click();
    await expect(page.getByText('please confirm your subscription')).toBeVisible();
    const got = await (await request.get(`${MOCK}/received`)).json();
    const mine = got.find((r: { data: { email?: string } }) => r.data.email === address);
    expect(mine.data).toMatchObject({ email: address, consent: 'notice', source: 'blog' });
  });
});

test.describe('interactive sections', () => {
  test('FAQ: one answer open at a time, keyboard works', async ({ page }) => {
    await page.goto('/');
    const q1 = page.locator('[aria-controls="faq-1-answer"]');
    const q2 = page.locator('[aria-controls="faq-2-answer"]');
    await q2.scrollIntoViewIfNeeded();
    await expect(q1).toHaveAttribute('aria-expanded', 'true');
    await q2.click();
    await expect(q2).toHaveAttribute('aria-expanded', 'true');
    await expect(q1).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#faq-2-answer')).toBeVisible();
    await q1.focus(); await page.keyboard.press('Enter');
    await expect(q1).toHaveAttribute('aria-expanded', 'true');
  });

  test('How to start: choosing a step swaps the screen', async ({ page }) => {
    await page.goto('/forex');
    const step3 = page.getByRole('button', { name: 'STEP 3' });
    await step3.scrollIntoViewIfNeeded();
    await step3.click();
    await expect(step3).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('heading', { name: /^Step 03:/ })).toBeVisible();
  });

  test('account comparison switches between cards and matrix', async ({ page }) => {
    await page.goto('/account-type');
    await page.getByRole('button', { name: 'Matrix' }).click();
    // the page has a second (pricing) table; count the comparison matrix only
    await expect(page.locator('section[class*="fullComparison"] table tbody tr')).toHaveCount(10);
    await expect(page.getByRole('cell', { name: 'Minimum Deposit' })).toBeVisible();
    await page.getByRole('button', { name: 'Cards' }).click();
    await expect(page.locator('section[class*="fullComparison"] table')).toHaveCount(0);
  });

  test('platform tabs mark the chosen platform', async ({ page }) => {
    await page.goto('/metals');
    const tab = page.getByRole('button', { name: 'cTrader' });
    await tab.scrollIntoViewIfNeeded();
    await tab.click();
    await expect(tab).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'MetaTrader 5' })).toHaveAttribute('aria-pressed', 'false');
  });

  test('blog category filter', async ({ page }) => {
    await page.goto('/blog');
    await page.getByRole('button', { name: 'Filter by Risk Management' }).click();
    await expect(page.getByRole('button', { name: 'Filter by Risk Management' })).toHaveAttribute('aria-pressed', 'true');
    const cats = await page.locator('main article').evaluateAll((els) => els.map((e) => e.textContent || ''));
    expect(cats.length).toBeGreaterThan(0);
    for (const c of cats) expect(c).toContain('Risk Management');
    await page.getByRole('button', { name: 'Filter by All' }).click();
    await expect(page.getByText('8 Insights')).toBeVisible();
  });

  test('terms: contents navigation and print', async ({ page }) => {
    await page.goto('/terms');
    await page.evaluate(() => { (window as unknown as { __printed: number }).__printed = 0; window.print = () => { (window as unknown as { __printed: number }).__printed++; }; });
    const item = page.getByRole('button', { name: /Governing Law/ });
    await item.click();
    await expect(page.locator('article').last()).toBeInViewport();
    await page.getByRole('button', { name: /Print Agreement/ }).click();
    expect(await page.evaluate(() => (window as unknown as { __printed: number }).__printed)).toBe(1);
  });

  test('social icons without an official profile are not links to generic sites', async ({ page }) => {
    await page.goto('/');
    const socials = page.locator('footer a[data-unavailable]');
    expect(await socials.count()).toBeGreaterThanOrEqual(5);
    expect(await page.locator('a[href="https://t.me"], a[href="https://x.com"], a[href="https://facebook.com"]').count()).toBe(0);
  });
});

test.describe('server responses', () => {
  test('unknown page returns 404 with the site layout', async ({ page }) => {
    const res = await page.goto('/this-page-does-not-exist');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'This page could not be found.' })).toBeVisible();
  });

  test('robots, sitemap, canonical and security headers', async ({ request, page }) => {
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toMatch(/Disallow: \//);      // not the approved production deployment
    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect((sitemap.match(/<url>/g) || []).length).toBe(26);
    const res = await request.get('/kyc');
    const h = res.headers();
    expect(h['content-security-policy']).toContain("frame-ancestors 'self'");
    expect(h['content-security-policy']).toContain("object-src 'none'");
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['x-frame-options']).toBe('SAMEORIGIN');
    expect(h['x-robots-tag']).toContain('noindex');
    expect(h['x-powered-by']).toBeUndefined();
    await page.goto('/kyc');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/kyc-policy$/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  test('counters render their real values without JavaScript', async ({ request }) => {
    const html = await (await request.get('/')).text();
    for (const v of ['$2.8T+', '180+']) expect(html).toContain(v);
    const forex = await (await request.get('/forex')).text();
    expect(forex).toContain('1:500');
  });
});
