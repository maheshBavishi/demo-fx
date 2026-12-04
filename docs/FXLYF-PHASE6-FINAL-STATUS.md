# FXLYF — Phase 6 final status (updated 2026-11-29)

Branch `reconstruction` (local only, base HEAD `01bc374` + verified working tree).
**Nothing was publicly deployed. Local capture (`:4173`) was not modified.**

## Phase 1–6 Scorecard & Outcome

| Phase / Dimension | Status | Evidence |
|---|---|---|
| Phase 1 — Public content & trading claims | **PASS (Technical) / BLOCKED (Approvals)** | `content-scan.mjs`: `29/29` routes HTTP `200`, `0` blocked items in HTML/RSC & `23` client JS bundles; legacy YumePrime contact data & `yp-` replaced; unapproved claims/legal drafts withheld (`lib/business-facts.ts`, `Withheld`, `WithheldDocument`) awaiting owner/counsel (`A1–A9, B1–B11, D1`). |
| Phase 2 — Clean public build output | **PASS** | `check-public-output.mjs --build .next` & `.next-original`: `288` files checked, `0` leaks; `20/20` tested backup/dev/scene/payload paths return HTTP `404`; `gzip` + `public, max-age=31536000, immutable` on static bundles; Home F-logo scene stays off by owner decision (`A9`). |
| Phase 3 — Synchronized artwork & motion | **PASS** (1 desktop run & throttled mobile runs > 750ms logged) | Filmstrips (`scratch/phase3-after/v4/nav_stock__metals-run1.jpg`) show `0` early reveals or wrong backgrounds on `Stock -> Metals` (`725 ms` desktop hover-click, `587 ms` mobile unthrottled tap); desktop `/ -> /forex` `872 ms`, warm direct `/metals` `755 ms`, throttled Slow-4G/4×CPU mobile `~6.8 s`; `prefers-reduced-motion` and hidden/offscreen `rAF` pause verified (`activeDelta500ms: 30` -> `offscreenDelta500ms: 0`). |
| Phase 4 — Customer actions & menus | **PASS (Technical) / BLOCKED (Live Integrations)** | Desktop hover/click & mobile pre-hydration drawer pass (`408/411` E2E); HMAC webhook/newsletter validation & retry pass against local mock; unconfigured CTAs/forms truthfully state availability (`portal.fxlyf.com` NXDOMAIN, no CRM/ESP URL); `CountUp` opening-frame negative overshoot fixed and verified (`0` negative values across `390–1920`). |
| Phase 5 — Accessibility, SEO & visuals | **PASS** (manual AT walkthrough still pending human check) | `axe-core` WCAG 2.1 A/AA + best-practice: `0` desktop & `0` mobile violations across all `26` canonical release routes (after making `.OqsPhW__tableUi` keyboard-focusable on mobile); `/metals` `"INSTANT STP EXECUTION"` clears `"PALLADIUM"` (`7.25 px` at `390px`, `7.84 px` at `768px`); `0` horizontal overflow at `390/768/1024/1440/1920`; `214/214` internal URLs OK; `sitemap.xml` (20 canonicals) & `308` redirects verified; Terms vs Client Agreement consolidation blocked on Counsel. |
| Phase 6 — Final clean-build sign-off | **PASS (Build) / BLOCKED (Release)** | `npm test` `109/109`, `tsc` `0` err, `eslint` `0` err, `next build` & `build:original` `36/36`, Playwright `408/411` (`0` fail, `3` skipped F-logo). `npm audit --omit=dev` hit `socket hang up` to npm registry today. Production blocked until owner/counsel supply items in `FXLYF-OWNER-DECISIONS-REQUIRED.md`. |

## Work done in Phase 6

1. **Visible claims** (`FXLYF-VISIBLE-CLAIMS-REVIEW.md`): the 8 remaining phrases + 1 mis-reported (UPI) all lacked
   evidence → withheld (Risk Disclosure as a document, Saint Lucia address ×2, SSL statements ×3, UPI row).
2. **Regulatory facts**: primary sources opened — FSRA notice 15 Apr 2025 "forex business is not licensed in
   Saint Lucia"; IOSCO I-SCAN no warnings for fxlyf/yumeprime; RBI Alert List PDF and FCA list need manual checks.
   No new business evidence received → all blockers kept (`FXLYF-OWNER-DECISIONS-REQUIRED.md`).
3. **Engineering**: deploy guard (`lib/deploy-guard.ts`) refuses review/original content, the scene, test settings
   and plain-HTTP receivers on any public build; review/original builds never indexable; claims matrix fixed;
   link/asset checker; staging check script; `vercel.json` disables automatic Git deployments.
4. **WebKit**: root cause = frame starvation in headless WebKit; test now proves the element is uncovered and
   uses a real mouse click (`FXLYF-TEST-VERIFICATION.md`).
5. **Accessibility**: keyboard test suite added; fixed missing focus indicators and dialog focus. Manual
   screen-reader pass **not performed** (procedure in `FXLYF-ACCESSIBILITY-REPORT.md`).
6. **Leakage**: release tests navigate client-side and scan the DOM and every router page-data response — clean.
7. **Staging**: `FXLYF-STAGING-READY.md` — Vercel Authentication, All Deployments scope (available on all plans
   per Vercel docs, 2026-11-22), bypass header for checks, owner steps, rollback.

## Integration readiness

| Integration | Code | Local tests | Sandbox | Real provider | External operation verified | Dependency |
|---|---|---|---|---|---|---|
| Account registration | CTA → `site.portal.register` | dialog tests pass | — | none | no | portal URL |
| Demo account | `site.portal.demo` | pass | — | none | no | demo URL |
| Client portal | `site.portal.login` | pass | — | none (portal.fxlyf.com NXDOMAIN) | no | real portal |
| Contact form | signed webhook adapter | pass (mock receiver) | — | none | no | receiver URL + secret |
| Newsletter | webhook adapter, consent, double opt-in, 409 | pass (mock) | — | none | no | mailing provider |
| Support / social | config, "not yet available" | pass | — | none | no | verified details |

## Next owner action

Answer the licence question (regulator + licence number + register link, or "none") — `FXLYF-OWNER-DECISIONS-REQUIRED.md` item 2.
