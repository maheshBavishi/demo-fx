# FXLYF — Accessibility report

Scope: the **release** build, all 29 routes. Automated checks (Lighthouse/axe rules) plus the behaviours the
e2e suite exercises with the keyboard. Automated tools find only part of WCAG issues; this is **not** a
WCAG conformance statement — a manual screen-reader review (NVDA/VoiceOver) is still recommended.

## Automated audit (Lighthouse 12, desktop, 2026-11-22)

Evidence: `fxlyf-perf-reports\reconstruction\lh-a11y-release\` (raw JSON + `summary.json`).

| Result before fixes | Pages |
|---|---|
| Accessibility 100 | 20 |
| Accessibility 99 — `heading-order` (notice pages: h1 followed by the footer's level-3 headings) | 9 |
| `label-content-name-mismatch` — comparison toggles named "Card View"/"Table View" but showing "Cards"/"Matrix" | 1 (`/account-type`) |
| Best Practices 100 | 29 |
| SEO `link-text` — "READ MORE" links without a descriptive name | 9 (blog list + articles) |
| SEO `is-crawlable` — **expected**: non-production builds are deliberately `noindex` | 29 |

Fixed (2026-11-22): notice pages gained a level-2 status heading; the toggles are named by their visible text;
each "READ MORE" link now carries the article title as screen-reader text ("READ MORE: <title>").
Re-check after the fixes: see `FXLYF-TEST-RESULTS.md`.

## Behaviour covered by the e2e suite (Chrome, Firefox, WebKit)

* Skip link moves focus to the **visible** `<main>` (earlier pages stay hidden in the DOM with Cache Components).
* One `main` landmark per page; header/footer landmarks present on 29 routes × 7 widths.
* Markets dropdown: keyboard Enter/Space toggles, Escape closes; mobile drawer: Escape closes and returns focus to the toggle.
* Dialogs (unavailable account actions): `role="dialog"`, labelled, focus moved in and returned to the opener, Escape closes.
* FAQ, step selector, platform tabs, blog filter, comparison view: `aria-expanded` / `aria-pressed` states.
* Forms: visible labels, `aria-invalid` + described-by error text, status/alert regions for outcomes, required marks.
* Reduced motion: entrance animations are skipped when the visitor prefers reduced motion.

## Keyboard tests and fixes (Phase 6, `tests/e2e/a11y.spec.ts`, Chrome)

Automated keyboard checks — not a substitute for a person using a screen reader:
first Tab reaches "Skip to content" and Enter focuses the main content · header links and CTA show a visible
focus indicator · Markets opens with Enter and its links are reachable by Tab · account dialog opened by
keyboard: focus starts on Close, stays in the dialog, returns to the opener on Escape · empty contact submit
focuses the first invalid field, whose `aria-describedby` points at its error text · footer newsletter error in
an alert region · every visible button/link on 5 pages has an accessible name.

Defects found and fixed: (1) no visible focus indicator on several controls (captured styles removed the
browser ring) → site-wide `:focus-visible` ring in brand lime with a dark halo; (2) a dialog opened by keyboard
focused "Contact our team" instead of Close (autoFocus ran before `showModal`) → focus moved explicitly.

## Manual screen-reader procedure (NOT performed — no screen reader can be operated from this environment)

NVDA 2024+ with Chrome and Firefox (Windows); VoiceOver with Safari (macOS/iOS), on the release build:
1. Home: H-key through headings (one h1, no skipped levels); Insert+F7 links list — names meaningful.
2. Header: Tab to Markets; NVDA announces "button, collapsed"; Enter → "expanded"; Tab through the market links; Escape closes.
3. Phone width (390 px): open the menu button; drawer content read in order; Escape returns to the button.
4. Account Types: activate "Open Live Account" → dialog title and text announced; Tab stays in the dialog; Escape returns.
5. Contact: submit empty → error for Name announced; fill and submit → outcome announced (alert/status).
6. Footer newsletter: submit without the tick-box → "Please tick the box…" announced.
7. A withheld legal page (e.g. /terms): heading, "Not published yet", notice text read in order.
Record pass/fail per step with browser + reader versions.

## Known gaps

* Manual screen-reader pass not done (procedure above).
* Colour contrast of brand-lime on white areas not separately audited beyond Lighthouse's automated check (passed).
* The captured site's finding "Terms table-of-contents title low contrast" (an original brand colour) was not
  re-checked: Terms is withheld in release builds. Re-check it when the approved Terms are published.
