# FXLYF — Master status

Updated 2026-11-29 (Phase 1–6 verification complete on branch `reconstruction`, HEAD `01bc374` + working tree). Nothing has been publicly deployed; the live site (`fxlyf-webapp.vercel.app`) and the local capture (`hashgraphvc-local`, :4173) were not modified by deployment.

## Overall status (separately, on purpose)

| Dimension | Status | Reason |
|---|---|---|
| Technically functional (local) | **YES** | Release + original builds run (36 routes each); `109/109` Vitest; `408/411` E2E passed (`0` failed, `3` skipped for owner-disabled F-logo A9); `26/26` desktop & mobile `axe-core` clean |
| Source maintainable | **YES (reconstructed, not original)** | Next.js 16 + TypeScript, `109` Vitest + `411` Playwright E2E specs, CI/release gate, deploy guard |
| Release candidate content | **GATED** | `0` blocked items across all `29` routes (`content-scan.mjs`) and `23` client JS bundles; unapproved entity/licence/product/legal copy withheld pending owner & counsel sign-off |
| Public build & assets | **CLEAN** | `check-public-output.mjs` verified `288` files in `public/` plus `.next`/`.next-original`; 20 tested private/backup/scene paths return HTTP `404`; `0` broken links across `214` internal URLs |
| Performance & motion | **SYNCHRONIZED** | Stock -> Metals filmstrip shows 0 early reveals/wrong backgrounds (`725 ms` desktop nav, `587 ms` mobile unthrottled nav, `6.8 s` Slow-4G/4xCPU mobile); reduced-motion & hidden-tab pausing verified |
| Integrations | **PARTIAL** | Real validation, HMAC contact/newsletter adapters, and honest unavailable dialogs built; verified only against local mock (`no` live portal, CRM webhook, or ESP connected) |
| Production | **BLOCKED** | Missing licence/entity facts, approved legal documents, portal URLs, webhook receiver, mailing provider, and publish authorisation (`A1–A9, B1–B11, D1`) |

Launch assessment: **BLOCKED FROM PUBLIC RELEASE** on business/legal/integration dependencies; **technically release-ready locally** (run `npm run start:review` for the business/counsel walkthrough).

## Phase 6

See `FXLYF-PHASE6-FINAL-STATUS.md`: remaining visible claims withheld, deploy guard, staging prep, keyboard/WCAG 2.1 AA fixes, complete run `408/411` (`0` failed, `3` skipped).

## Previous round (claims)

* A7, B1, B2, B3 moved from "listed" to **withheld** in release builds (stat rows, cards, badges, comparison rows,
  step texts, pricing cells show "—", Introducing Broker page shows "terms being finalised"); 155 of 163 claim
  phrases withheld, 8 review items remain visible by design.
* Gate now also reads the decoded visible text (caught a "&lt; 20 ms" split across markup on /company).
* Third-party scene files, its fonts (incl. commercial PP Neue Montreal) and 3D model answer 404 while the scene is off.
* `lib/business-facts.ts` — typed register of every business fact with status; nothing approved.
* Accessibility: 29 pages 99–100 before fixes; heading order, toggle names and "READ MORE" link names fixed.

## Earlier round (content release)

* Three content modes (release default / review / original) — `lib/content-mode.ts`.
* A1–A6, A8 quarantined from release builds at section, card or document level (originals intact in source).
* Automated gate: `content/release-rules.json` + `scripts/content-scan.mjs` + `tests/e2e/release.spec.ts`;
  also proves 0 cookies and 0 third-party requests (B9) and 0 F-logo requests (A9).
* Regulator evidence captured (Saint Lucia FSRA forex warning notices, RBI Alert List) in the compliance matrix.
* Documents consolidated under the required names (renamed, not duplicated).

## Documents (names requested in the brief → where the content lives; no duplicates were created)

| Requested | File |
|---|---|
| MASTER-STATUS, FINAL-DELIVERY-REPORT | `FXLYF-MASTER-STATUS.md`, `FXLYF-FINAL-REPORT.md` (+ shared report document) |
| PROJECT-ARCHITECTURE, SOURCE-STATUS | `FXLYF-SOURCE-RECOVERY.md` (source, architecture, modes) + `FXLYF-DEPLOYMENT-GUIDE.md` |
| ROUTE-INVENTORY | `FXLYF-ROUTE-INVENTORY.md` |
| FUNCTIONAL-ISSUES, INTEGRATION-STATUS | `FXLYF-FUNCTIONAL-AUDIT.md`, `FXLYF-INTEGRATION-MATRIX.md` |
| SECURITY / SEO / ACCESSIBILITY / PERFORMANCE REPORT | `FXLYF-SECURITY-REPORT.md`, `FXLYF-SEO-REPORT.md`, `FXLYF-ACCESSIBILITY-REPORT.md`, `FXLYF-PERFORMANCE-REPORT.md` |
| QA-TEST-REPORT | `FXLYF-TEST-RESULTS.md` |
| COMPLIANCE-ISSUE-REGISTER, LEGAL-REVIEW-REQUIRED, CONTENT-APPROVAL-MATRIX | `FXLYF-COMPLIANCE-MATRIX.md` (status matrix + detailed register) |
| CLAIMS-EVIDENCE-MATRIX | `FXLYF-CLAIMS-EVIDENCE-MATRIX.md` (generated, 163 claim phrases) |
| BUSINESS-FACTS | `lib/business-facts.ts` (typed register with status; unit-tested) |
| COUNTRY-ELIGIBILITY | `FXLYF-COUNTRY-ELIGIBILITY.md` |
| ASSET-RIGHTS | `FXLYF-ASSET-RIGHTS.md` |
| CONTENT-REPLACEMENTS | not created: no approved facts exist to write replacement copy from (withheld content is preserved for review instead) |
| STAGING-CHECKLIST, PRODUCTION-READINESS, DEPLOYMENT-AND-ROLLBACK | `FXLYF-RELEASE-CHECKLIST.md`, `FXLYF-DEPLOYMENT-GUIDE.md` |
| Task register | `FXLYF-TASKS.json` |

## Next priority

The business must state the legal entity that operates FXLYF and its licence (regulator, number, register
link) — or confirm it has none. A3 makes every other approval moot: the Saint Lucia FSRA says it does not
license forex business, so a Saint Lucia company alone cannot back the site's brokerage claims.
