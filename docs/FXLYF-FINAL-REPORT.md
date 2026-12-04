# FXLYF — Final report (2026-11-29, Phase 6 verified)

**Launch assessment: BLOCKED FROM PUBLIC RELEASE (on business, legal, and live integration dependencies).** Technically verified and clean locally across both `release` (`.next`) and `original` (`.next-original`) production builds (`01bc374` + working tree). Not publicly deployed.

## What exists

An editable Next.js 16 + TypeScript reconstruction of all `29` captured routes (`26` canonical + `3` legal `308` aliases `/kyc`, `/privacy`, `/restricted`), with synchronized first-frame background rendering, honest form/CTA adapters, security headers/CSP, route-specific SEO/OG metadata, keyboard/WCAG 2.1 AA fixes, and a **content release gate** (`Withheld`, `WithheldDocument`, `content/release-rules.json`) that strips all unapproved claims/legal drafts from release builds while keeping originals reviewable via `npm run build:review`.

## Verification (2026-11-29, after final code edit)

- **Unit & Integration**: `npm test` **109/109 passed** (`4` files); `npm run typecheck` **0 errors**; `npm run lint` **0 errors** (`15` warnings).
- **Production Builds & Output Hygiene**: `npm run build` & `npm run build:original` **36/36 static/dynamic routes**; `check-public-output.mjs --build .next` & `.next-original` **288 public files passed**; `20/20` forbidden backup/dev/scene paths return HTTP **404**.
- **Release Gate & Links**: `content-scan.mjs` **29/29 routes HTTP 200, 0 blocked items** (including `23` client JS files); `check-links.mjs` **214 distinct internal URLs, 0 broken links/assets**.
- **Cross-Browser E2E (`npx playwright test --workers=2`)**: **408 passed / 0 failed / 3 skipped** (`411` total across Chromium, Firefox, WebKit; the `3` skipped cases are the owner-disabled Home F-logo scene check `A9`).
- **Accessibility & Visuals**: `axe-core` (`wcag2a, wcag2aa, wcag21a, wcag21aa, best-practice`) **0 violations across all 26 canonical release routes** on both `1440px` desktop and `390px` mobile; `0` horizontal overflow at `390/768/1024/1440/1920`; Metals `"INSTANT STP EXECUTION"` clears `"PALLADIUM"` on mobile (`390px` / `768px`) and desktop; `CountUp` renders `0` negative opening frames. Details: `FXLYF-TEST-RESULTS.md` and `FXLYF-PHASE6-FINAL-STATUS.md`.
- **Registry Note**: `npm audit --omit=dev` hit `socket hang up` contacting `registry.npmjs.org` on 2026-11-29 (earlier 2026-11-25 audit recorded 0 vulnerabilities); manual screen-reader AT walkthrough and manual regulatory list lookups (RBI Alert List / FCA Warning List) remain open for human operators.

## Real vs. unavailable

| Feature | State |
|---|---|
| Account / demo / trading / IB buttons | Honest "not available yet" dialog — no verified portal (portal.fxlyf.com NXDOMAIN) |
| Contact form, newsletter | Implemented and verified against a local mock only — no real receiver/provider chosen |
| Phone, live chat, social | "Not yet available" — no verified details |
| F-logo 3D scene | Off (third-party Hashgraph Ventures asset; owner decision) |

## Consolidated dependencies (business / counsel / owner)

1. Legal entity, jurisdiction, registration number, registered address (A4, B4).
2. Regulator + licence number + register link, or confirmation there is none (A3).
3. Approved product table: leverage, spreads, account types per jurisdiction (A7).
4. Counsel review of withheld content (A1, A2, A5, A6) and claims list (B1–B3, B6), country eligibility incl. India (B5, D1), newsletter consent (B7).
5. Brokerage platform: portal, registration, demo, IB URLs + sandbox (B8).
6. Contact receiver URL and mailing-list provider (secrets go in host settings, never chat).
7. Verified mailboxes, phone, social profiles (A8).
8. Production domain; authorisation for a separate protected staging project.

## Single next priority

Item 2 — the licence question. It decides whether the site may solicit clients at all.
