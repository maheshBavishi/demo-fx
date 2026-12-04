# FXLYF — Test verification (Phase 6, 2026-11-22)

One complete run on the final code (`e2e-phase6-final.log`, pipeline log `pipeline-phase6.log`, both in
`C:\Users\Prince\Downloads\FX\fxlyf-perf-reports\reconstruction\`). Windows 11, Node 22.23.2, Next.js 16.4.6,
Playwright 1.63, `--workers=2` (the PC has heavy background CPU load).

| Check | Result | Real / mocked |
|---|---|---|
| TypeScript, ESLint | pass, 0 problems | — |
| Unit + integration (Vitest) | **69 passed / 0 failed** | form delivery mocked (fetch) |
| npm audit (production deps) | 0 vulnerabilities | — |
| Builds | release ✓ · original ✓ | — |
| **E2E, complete run: 365 tests, Chrome + Firefox + WebKit** | **362 passed · 0 failed · 3 skipped** | success paths of forms use the local mock receiver |
| — of which: 29 routes × 7 widths (1920–360 px) | all pass | real build |
| — release gate: 29 routes, sitemap (20), noindex on withheld docs, scene assets 404, no cookies, no third-party requests, **no leakage through client-side navigation and router page data** | all pass | real build, real browser |
| — keyboard / accessible names (`a11y.spec.ts`) | all pass after 2 site fixes (focus ring, dialog focus) | automated, not a screen reader |
| Release content scan (raw HTML + visible text) | 0 blocked on 29 routes | real build |
| Link / asset check | 77 internal URLs, 0 broken | real build |
| Claims matrix | 163 phrases: **163 withheld, 0 shown** | real builds |
| **Skipped (3)** | F-logo scene check (Chrome `fixme`, Firefox/WebKit not applicable) — **BLOCKED**: scene off by owner decision | — |
| **Blocked (not testable)** | portal, registration, demo, real e-mail delivery, real mailing list, staging URL check | no service / not deployed |

## The WebKit test discrepancy — what changed and why it still tests user behaviour

Symptom (earlier runs): "every page-level CTA opens the dialog" failed only in WebKit; a button or the dialog's
Close "never became stable". Measured: the element's box was identical for 800 ms and it was the topmost
element at its centre, yet Playwright's stability wait (which needs animation frames) never completed —
headless WebKit on this machine intermittently stops delivering frames on pages with running animations.

Change (`tests/e2e/journeys.spec.ts`, `clickAsUser`): in WebKit only, the test first waits (≤ 5 s) until
`document.elementFromPoint` at the element's centre is the element itself — i.e. visible and not covered (this
caught a real transient overlap once and now reports what covers it) — then performs a **real mouse click**
with `force` (skips only the frame-based stability wait). The dialog must then open / close as before. The
earlier version (a synthetic `dispatchEvent`) was replaced because it did not exercise the pointer.

Verification: affected test 3/3 in WebKit alone, then the complete run above (0 failures).

## Also fixed while verifying

* Blog newsletter test clicked before the page was interactive (WebKit under load) → waits for hydration.
  Site note: before hydration the forms cannot submit (no JavaScript fallback) — listed as a known limitation.
