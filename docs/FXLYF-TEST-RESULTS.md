# FXLYF — Test results (reconstruction `fxlyf-next-source`)

**Latest: 2026-11-29 Phase 1–6 verification after final fixes — Vitest `109/109`, Playwright E2E `408 passed / 0 failed / 3 skipped` (`411` total across Chromium, Firefox, WebKit), `26/26` canonical release routes `0` `axe-core` violations on both `1440px` desktop and `390px` mobile, `29/29` routes HTTP `200` with `0` blocked items (`214` internal URLs checked, `0` broken), and `0` horizontal overflow across `390/768/1024/1440/1920` CSS px.**

## Final Phase 6 verification — 2026-11-29 (branch `reconstruction`, HEAD `01bc374` + working tree)

| Check | Command / Scope | Result |
|---|---|---|
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | **PASS** (0 errors) |
| ESLint | `npm run lint` (`eslint`) | **PASS** (0 errors, 15 warnings — unused eslint-disable / script vars) |
| Unit + integration (Vitest, mocked fetch) | `npm test` (`4` files, `109` tests) | **PASS** (109/109 passed in 4.79s) |
| Production builds | `npm run build` (`.next` release) & `npm run build:original` (`.next-original`) | **PASS** (36 static/dynamic routes compiled cleanly in both modes) |
| Public output & static build guard | `node scripts/check-public-output.mjs --build .next` & `--build .next-original` | **PASS** (`public/`: 288 files checked; 0 `.map`, backup, dev-source, or unblocked scene files) |
| Release gate (`content-scan.mjs`) | 29 routes + 23 client JS bundles against `.next` | **PASS** (`29/29` HTTP `200`, `0` blocked HTML/JS items; unapproved review items surfaced for owner) |
| Broken links & assets (`check-links.mjs`) | 29 routes against `.next` | **PASS** (214 distinct internal URLs checked, `0` broken) |
| Cross-browser E2E (Playwright, `--workers=2`) | `npx playwright test --workers=2` (Chromium, Firefox, WebKit; local mock webhook for delivery paths) | **408 passed / 0 failed / 3 skipped** (411 total; 3 skipped = owner-disabled F-logo A9 check) |
| Accessibility (`axe-core` WCAG 2.1 A/AA + best-practice) | All 26 canonical release routes at `1440x900` & `390x844` after scroll reveals settled | **PASS** (0 desktop violations, 0 mobile violations; 0 console/pageerrors; all 6 markets in HTML) |
| Responsive layout & visual geometry | `/`, `/forex`, `/metals`, `/indices`, `/commodities`, `/stock`, `/crypto`, `/company`, `/account-type`, `/contact`, `/blog`, `/terms` at `390/768/1024/1440/1920` + `/metals` chip + `CountUp` rAF frames | **PASS** (0 horizontal overflow; Metals `"INSTANT STP EXECUTION"` clears `"PALLADIUM"` on `390/768/1024/1440`; `0` negative `CountUp` intermediate frames across 5 widths) |
| Routing, redirects, 404 & headers | `/kyc`, `/privacy`, `/restricted` 308 redirects; 20 private/backup/scene paths; `robots.txt`; `sitemap.xml`; CSP/cache/gzip | **PASS** (all 3 redirects HTTP 308; 20/20 forbidden paths HTTP 404; `sitemap.xml` 20 canonical URLs; `robots.txt` `Disallow: /`; `gzip` + `public, max-age=31536000, immutable` on static assets) |
| Dependency audit | `npm audit --omit=dev` | **NOT VERIFIED** (`socket hang up` to `registry.npmjs.org` on 2026-11-29; last clean run 2026-11-25 reported 0 vulnerabilities) |

### Defects found and fixed during final Phase 5–6 verification

* **A7 / blog terminal rule (`content/release-rules.json`)**: `cTrader` rule had been widened to `WebTrader, and cTrader`, causing `tests/unit/release.test.ts` to fail on `"cTrader"`; added dedicated case-sensitive rule `(?<!vs |#)cTrader\b` so editorial `"MT5 vs cTrader"` stays intact while unapproved platform lists remain gated.
* **Heading hierarchy & accessible names**: Changed `/contact` form heading `<h3>` -> `<h2>` (`components/forms/ContactFormClient.tsx`, CSS updated in `styles/fxlyf-enhancements.css` & `styles/reconstruction.css`), removed stale `aria-label` on `NewsletterForm` (`Subscribe`) & dynamic idle-only `aria-label` on `ShareButton` (`Copy link` vs `"Copied!"`), moved trailing divider on `/company` inside `<Withheld id="A6">` (`CompanyHero.tsx`), and surfaced explicit links to all 6 market routes in `SiteFooter.tsx` `Quick Links`.
* **Mobile `axe-core` `scrollable-region-focusable` across all 6 markets**: Added `role="region" aria-label="Instruments pricing table" tabIndex={0}` to `.OqsPhW__tableUi` containers (`BlockSection`, `CommoditiesBlock`, `CryptoBlock`, `IndicesBlock`, `InstrumentsPricing`, `StockBlock`).
* **Metals `390px`/`768px` chip overlap**: Adjusted mobile/tablet `.cardBottomRight` offset (`-56px` / `-66px`) and hero bottom padding (`72px` / `82px`) in `styles/fx-metals-hero.css` so `"INSTANT STP EXECUTION"` sits > 7px clear below `"PALLADIUM"` even at peak float.
* **`CountUp` negative opening-frame overshoot (`components/interactive/CountUp.tsx`)**: Anchored `t0` to the first `requestAnimationFrame` timestamp and clamped `k` to `[0, 1]` so early rAF timestamps cannot render negative values (`-0.0`, `1:-6`).
* **Pre-hydration mobile menu backdrop test (`tests/e2e/mobile-menu.spec.ts`)**: With `Markets` expanded and `.fx-drop` settled, `#fx-mobile-menu` spans `y = 60..803.125px` (inside `calc(100vh - 80px)` max-height = `824px` bottom), causing `(195, 800)` taps to land inside the drawer in Chromium; updated backdrop tap to `(195, 834)`.

## Re-verification — 2026-11-25 (earlier baseline)

| Check | Result |
|---|---|
| TypeScript, ESLint | pass / pass |
| Unit + integration (Vitest) | **69 passed / 0 failed** |
| Builds | release ✓, original ✓ (36 pages each) |
| Release gate (`scan:content`, release build) | 29/29 routes HTTP 200, **0 blocked**, 0 review items |
| Dependency audit | 0 vulnerabilities |
| E2E complete run, 3 browsers, `--workers=2` | **386 passed / 1 failed / 3 skipped** (390). Skipped = F-logo scene check, off by owner decision (A9) |
| The failure | WebKit, blog newsletter: the typed e-mail address vanished before "Subscribe" was clicked. Trace: React hydration error #418 at that moment, then React rebuilt the section. Cause: `FxBackgrounds` inserted a background into a section that React had marked but not yet committed; the visitor's typing made React restart that section's hydration, found the unexpected background and re-rendered (wiping the input). Not a test-only issue: a visitor typing while the page is still loading could lose their text. |
| Fix | `components/backgrounds/FxBackgrounds.tsx`: also wait until React has no render work pending (`FiberRoot.pendingLanes === 0`; measured to reach 0 about 30–60 ms after the marks, Chrome and WebKit), fallback unchanged after 5 s |
| After the fix (fresh builds) | journeys + smoke + release, 3 browsers: 168 passed / 3 skipped / 1 tool error (Playwright trace file deleted mid-run; that test then passed 3/3); newsletter journeys ×4 in each browser **24/24**; all 29 pages at 1440 and 390 px **58/58** |
| Not re-run after the fix | routes at 1920/1024/768/430/360 px (the fix only delays when a background is added; these passed in the complete run before it) |

## Latest run — claims round (2026-11-22)

| Suite | Result |
|---|---|
| Unit + integration (Vitest) | **65 passed / 0 failed** (+9: claim rules, business-facts register) |
| E2E, 3 browsers, 353 tests (`e2e-release-3.log`) | **349 passed / 1 failed / 3 skipped**; the failure (WebKit "every CTA" test) was traced to headless WebKit not delivering animation frames, the test was adjusted (see test comment) and then passed **6/6** in all three browsers (`--repeat-each=2`) |
| Release gate (HTML + decoded visible text) | 0 blocked items on 29 routes (`content-scan-release-3.json`) |
| Claims matrix | 163 claim phrases: 155 withheld, 8 review items shown |
| Scene assets | `/fx-scene/*`, `/_nuxt/*`, `/gl/*`, Hashgraph + PP Neue Montreal fonts → 404; site font → 200 |
| Accessibility (Lighthouse, 29 release pages, before fixes) | a11y 99–100, best practices 100; fixed: heading order (9), toggle names (1), link text (9) |
| Skipped (3) | F-logo scene check — BLOCKED (off by decision, A9) |

## Previous run — content-release round (2026-11-22)

Two builds: **release** (`.next`, unapproved content withheld — what may be deployed) and **original**
(`.next-original`, all captured content — functional and design tests). Logs in
`fxlyf-perf-reports
econstruction\`: `e2e-release-1.log`, `content-scan-release.json`, `visual-6\`.

| Suite | Result | Real or mocked |
|---|---|---|
| TypeScript, lint | pass / pass | — |
| Unit + integration (Vitest) | **56 passed / 0 failed** (+19: release rules, content modes) | form delivery mocked |
| Builds | release ✓, original ✓ | — |
| E2E, 3 browsers, `--workers=2` | **342 passed / 0 failed / 3 skipped** (345 tests) | success paths use the local mock receiver |
| — of which release gate (Chrome) | 29 routes: 0 blocked items; withheld documents noindex + notice; sitemap 21 URLs; 0 cookies; 0 third-party requests; 0 F-logo scene requests | real build, real browser |
| Content scanner (`npm run scan:content`) | 29/29 routes, 0 blocked; review list per route (A7, B1–B6, D1) | real build |
| Dependency audit | 0 vulnerabilities | — |
| Skipped (3) | F-logo scene check — **BLOCKED** (off by owner decision, A9) | — |
| Blocked (not testable) | portal, registration, demo, real e-mail delivery, real mailing list — no service exists | — |

---

## Previous round (2026-11-21)

Date: 2026-11-21. Windows 11, Node 22.23.2, Next.js 16.4.6 production build (`next start`), Playwright 1.63
(Chrome stable, Firefox, WebKit). Logs: `C:\Users\Prince\Downloads\FX\fxlyf-perf-reports\reconstruction\`.

## Final results

| Suite | Command | Result |
|---|---|---|
| TypeScript | `npm run typecheck` | pass (0 errors) |
| Lint | `npm run lint` | pass (0 problems) |
| Unit + integration (Vitest, mocked fetch) | `npm test` | **37 passed / 0 failed** |
| Production build | `npm run build` | pass — 29 pages + 2 API routes + robots + sitemap |
| End-to-end (Playwright, 3 browsers) | `npx playwright test --workers=2` | Final build: **310 passed / 1 failed / 3 skipped** (`e2e-final-10.log`); the 1 failure (WebKit, 16 dialog round-trips, timeout under CPU load) **passes in isolation** (`e2e-final-10-webkit-cta-isolated.log`). Previous build: 311 / 0 / 3 (`e2e-final-9.log`) |
| Dependency audit | `npm audit --omit=dev` | 0 vulnerabilities |

### Skipped (3) — one test, blocked
"home: the live F logo scene loads" — skipped in Firefox/WebKit by design (Chrome-only check) and marked
`fixme` in Chrome unless `NEXT_PUBLIC_FX_SCENE=on`: **BLOCKED**. The 3D scene only starts with third-party page data that is deliberately not
published (compliance register A9). Verified separately: with that data injected locally (not published) the
scene goes live in ~2.1 s; without it, it never does.

## E2E coverage (314 tests)

* **Routes** (Chrome): all 29 routes × 7 widths (1920, 1440, 1024, 768, 430, 390, 360) = 203 — HTTP 200,
  title, exactly one main landmark, header, footer, no horizontal overflow, every scroll-in element revealed,
  no console/page errors.
* **Smoke** (Chrome, Firefox, WebKit): 7 key pages × 1440/390 = 42, + F-logo check.
* **Journeys** (Chrome, Firefox, WebKit, 22 each): Markets dropdown, Escape, mobile drawer, back/forward,
  account-CTA dialog (focus return), every page CTA on 4 pages, Explore Account Plans scroll (unique id),
  contact validation, contact **without** receiver (says *not sent*, keeps text), contact **with** mock receiver
  (success only after 2xx; HMAC signature present), footer newsletter consent + honest "not connected",
  blog newsletter double opt-in via mock, FAQ, How-to-start, comparison table, platform tabs, blog filter,
  terms TOC + print, social icons not generic links, 404, robots/sitemap/canonical/security headers, counters
  server-rendered.

Real vs mocked: every "success" path uses the local mock receiver (`tests/e2e/mock-webhook.mjs`); **no real
e-mail, CRM or mailing list was contacted**. No real registration/portal exists to test (BLOCKED).

## Defects found and fixed during this round

| Defect (user-visible unless noted) | Fix |
|---|---|
| Markets dropdown: hovering opened it, then the click toggled it shut again (desktop mouse users) | `SiteHeader.tsx`: mouse click keeps it open; keyboard/touch toggle |
| Duplicate `id="account-plans"` on Account Types (invalid HTML; importer bug) | Removed in `Block.tsx` and in `scripts/import-capture.mjs` |
| Company "Compare Account Types" linked to `/forex` (present in the original capture too) | Now `/account-type` (page + importer `LINK_FIX`) |
| "Skip to content" could target a hidden preserved page's `<main>` (Cache Components keeps visited pages in the DOM) | New `components/layout/SkipLink.tsx` focuses the visible main |
| Scroll-in content stayed invisible after a fast fling or when content re-rendered after being scrolled past | `RevealObserver.tsx`: reveals anything the viewport has passed; resets per page address |
| Forms ignored text typed before the page finished loading (WebKit showed "Please enter a valid email address" for a valid address) | `ContactForm.tsx`, `NewsletterForm.tsx` read the real field values on submit |
| F-logo iframe loaded the site's 404 page (`/fx-scene/` → 308 → `/fx-scene` → 404) | Loads `/fx-scene/index.html` |
| F-logo sent messages to the frame before it was ready (Firefox console errors) | Messages only after "ready"; pause state re-sent then |
| Scene contacted a third-party CMS (sanity.io) from visitors' browsers when its data is missing | `connect-src 'self'` on `/fx-scene/` (6/6 blocked, verified) |
| Other pages' images downloaded on every page (prefetch preload hints); `footer.png` 785 KB; article hero lazy → CLS | Lazy non-hero images, intent prefetch (`IntentLink`), WebP footer, first image eager — see performance report |
| Home downloaded the 1.6 MB 3D scene though it can never start | Scene off unless `NEXT_PUBLIC_FX_SCENE=on` |
| Tests (not site): ambiguous locators, hidden preserved pages, shared mock receiver races, shared rate limit, timer-based scrolling in WebKit | Precise locators, unique test data, `FORM_RATE_LIMIT` for e2e servers only, frame-synchronised scrolling, `test.slow` for 16-dialog test in Firefox/WebKit |

## Environment notes

* Port 3100 was occupied by a stale server from an earlier session, so runs used
  `E2E_PORT=3200 E2E_WEBHOOK_PORT=3201 E2E_MOCK_PORT=5099` (configurable since this round).
* The PC had high background CPU load (Google Drive sync); with 4 workers some timing-dependent tests
  flaked, so the final run used `--workers=2`. Earlier runs, for the record: run 1 269/43 failed (real
  defects above), run 2 300/12, run 4 304/8, run 5 309/2, run 6 306/5, run 7 302/9 (load), run 8 308/3,
  run 9 **311/0**; after the performance fixes run 10 310/1 (WebKit timing, passes alone).
