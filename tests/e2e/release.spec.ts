// Release gate, run against the RELEASE build (default content mode, see lib/content-mode.ts): what would be
// deployed. Checks the content rules (content/release-rules.json), withheld documents, sitemap, and that no
// page sets cookies or contacts a third party (register B9 tracking audit, A9 F-logo scene off).
import { expect, test } from '@playwright/test';
import rules from '../../content/release-rules.json';
import { chunkRefs, cssModuleNames, scanChunk } from '../../scripts/client-chunks.mjs';
import { ROUTES } from './helpers';

const RELEASE = process.env.E2E_RELEASE_BASE || 'http://127.0.0.1:3102';
const WITHHELD_DOCS = ['/terms', '/client-agreement', '/kyc-policy', '/kyc', '/privacy-policy', '/privacy', '/restricted-countries', '/restricted', '/risk-disclosure'];
const block = rules.block.map((r) => ({ ...r, re: new RegExp(r.pattern, r.flags + 'g') }));
// CSS-module class names are not content; the visible text is checked too (tags removed, entities decoded),
// so a figure split across markup ("&lt; 20<span>ms</span>") is still found
const contentOf = (html: string) => {
  const cleaned = html.replace(/[\w-]*-module-scss-module__[\w-]+/g, '');
  const visible = cleaned.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#x27;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ');
  return `${cleaned}\n${visible}`;
};

test.describe('release build content gate', () => {
  for (const route of ROUTES) {
    test(`no blocked content: ${route}`, async ({ request }) => {
      const res = await request.get(RELEASE + route);
      expect(res.status()).toBe(200);
      const html = contentOf(await res.text());
      const hits = block.flatMap((r) => [...html.matchAll(r.re)].map((m) => `${r.id} ${r.label}: "${m[0]}"`));
      expect(hits, `blocked content on ${route}`).toEqual([]);
      if (WITHHELD_DOCS.includes(route)) {
        expect(html).toContain('This document is being finalised');
        expect(html).toMatch(/<meta name="robots" content="noindex/);
      }
    });
  }

  test('sitemap lists only the 20 publishable canonical pages', async ({ request }) => {
    const xml = await (await request.get(RELEASE + '/sitemap.xml')).text();
    expect((xml.match(/<url>/g) || []).length).toBe(20);
    for (const doc of WITHHELD_DOCS) expect(xml).not.toContain(`${doc}</loc>`);
  });

  // Withheld content must not ship in the browser JavaScript either (a text hidden only at runtime is still
  // readable in the chunk): every /_next/static/...js file the pages reference, followed recursively, is scanned
  // with the same rules (scripts/client-chunks.mjs: CSS-module names and minified-code "1:84" are not content).
  test('no blocked content in the client JavaScript of any page', async ({ request }) => {
    test.slow();
    const names = new Set<string>(), seen = new Set<string>(), queue: string[] = [];
    const add = (refs: string[]) => { for (const c of refs) if (!seen.has(c)) { seen.add(c); queue.push(c); } };
    for (const route of ROUTES) {
      const html = await (await request.get(RELEASE + route)).text();
      cssModuleNames(html, names);
      add(chunkRefs(html));
    }
    const chunks: [string, string][] = [];
    while (queue.length) {
      const c = queue.shift()!;
      const res = await request.get(RELEASE + c);
      expect(res.status(), c).toBe(200);
      const js = await res.text();
      cssModuleNames(js, names);
      add(chunkRefs(js));
      chunks.push([c, js]);
    }
    expect(chunks.length, 'client JavaScript files found').toBeGreaterThan(0);
    const hits = chunks.flatMap(([c, js]) => scanChunk(js, block, names).map((h: { id: string; label: string; match: string }) => `${c}: ${h.id} ${h.label}: "${h.match}"`));
    expect(hits, 'blocked content in client JavaScript').toEqual([]);
  });
});

test.describe('release build privacy', () => {
  test('no cookies and no third-party requests on any page (incl. home: no F-logo scene)', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'one browser is enough for a network audit');
    test.slow();
    const external: string[] = [];
    let scene = 0;
    page.on('request', (r) => {
      const u = r.url();
      if (!/^(https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/|data:|blob:|about:)/.test(u)) external.push(u);
      if (u.includes('/fx-scene/')) scene++;
    });
    for (const route of ROUTES) {
      await page.goto(RELEASE + route, { waitUntil: 'load' });
      await page.evaluate(async () => { for (let y = 0; y <= document.documentElement.scrollHeight; y += 900) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } });
    }
    await page.waitForTimeout(1500);
    expect(external, 'third-party requests').toEqual([]);
    expect(scene, 'F-logo scene requests').toBe(0);
    expect(await page.context().cookies(), 'cookies set').toEqual([]);
  });
});

test.describe('release build: private, backup, dev, and third-party scene files are not served (A9 / Phase 2)', () => {
  for (const path of [
    '/fx-scene/index.html', '/_nuxt/CEHeSSSx.js', '/gl/global/logo.glb',
    '/fx-landing.js', '/fx-scene-agent.js', '/fonts/Hashgraph-Title.woff2', '/fonts/PPNeueMontreal-SemiBold.woff2',
    '/_payload.json', '/payload-original.json', '/capture-manifest.json',
    '/backups/public/assets/images/footer.png', '/backup-before-content-fix/index.html',
    '/server.mjs', '/package.json', '/node_modules/next/package.json', '/.env', '/.env.local',
    '/fx-bg/stock/stock-art-base.webp', '/assets/images/blog-img.png',
    '/assets/images/indices_3d_transparent.png', '/assets/images/stock_3d_transparent.png',
  ]) {
    test(`404: ${path}`, async ({ request }) => {
      expect((await request.get(RELEASE + path)).status()).toBe(404);
    });
  }
  test('legal aliases return 308 permanent redirects to canonical URLs', async ({ request }) => {
    for (const [alias, canonical] of [['/kyc', '/kyc-policy'], ['/privacy', '/privacy-policy'], ['/restricted', '/restricted-countries']]) {
      const res = await request.get(RELEASE + alias, { maxRedirects: 0 });
      expect(res.status(), alias).toBe(308);
      expect(res.headers()['location']).toBe(canonical);
    }
  });
  test('the site font is still served', async ({ request }) => {
    expect((await request.get(RELEASE + '/assets/font/GeneralSans-Regular.otf')).status()).toBe(200);
  });
});

test.describe('release build: no leakage through client-side navigation', () => {
  test('router page data and the live DOM stay clean while navigating like a visitor', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'one browser is enough');
    test.slow();
    const leaks: string[] = [];
    const scan = (where: string, s: string) => {
      const t = contentOf(s);
      for (const r of block) for (const m of t.matchAll(r.re)) leaks.push(`${where}: ${r.id} "${m[0]}"`);
    };
    page.on('response', async (res) => {
      // RSC payloads fetched by the router (prefetch on hover/focus, navigation)
      if (res.url().startsWith(RELEASE) && (res.headers()['content-type'] || '').includes('text/x-component')) {
        try { scan(`rsc ${new URL(res.url()).pathname}`, await res.text()); } catch { /* aborted prefetch */ }
      }
    });
    await page.goto(RELEASE + '/');
    const nav = page.locator('nav[aria-label="Main navigation"]');
    for (const [name, path] of [['Company', '/company'], ['Account Types', '/account-type'], ['Partners', '/introducing-broker'], ['Blog', '/blog'], ['Contact', '/contact']] as const) {
      const link = nav.getByRole('link', { name, exact: true });
      await link.hover();
      await link.click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await page.waitForTimeout(400);
      scan(`dom ${path}`, await page.content());   // includes earlier pages kept hidden by the router
    }
    await nav.getByRole('button', { name: 'Markets' }).click();
    for (const path of ['/forex', '/metals', '/indices', '/commodities', '/stock', '/crypto']) {
      await page.goto(RELEASE + path);
      scan(`dom ${path}`, await page.content());
    }
    await page.locator('footer').getByRole('link', { name: 'Risk Disclosure' }).click();
    await expect(page).toHaveURL(/\/risk-disclosure$/);
    scan('dom /risk-disclosure', await page.content());
    expect(leaks).toEqual([]);
  });
});
