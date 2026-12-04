# FXLYF — Release checklist (release gates)

Status as of 2026-11-22. Production launch is **not ready**: gates 3–9, 15–17 are open. Gate 18 (automated content gate) passes on the release build.

| # | Gate | Status | Evidence / owner |
|---|---|---|---|
| 1 | Editable, maintainable source | COMPLETE (reconstructed, not original) | `docs/FXLYF-SOURCE-RECOVERY.md` |
| 2 | Reproducible production build | COMPLETE | `npm run build` (29 pages + 2 API routes) |
| 3 | Registration / demo CTAs reach a verified destination | BLOCKED — no portal | Business: brokerage platform URLs |
| 4 | Sandbox account journeys verified | BLOCKED | Needs gate 3 + sandbox |
| 5 | Client portal operational and authorised | BLOCKED — `portal.fxlyf.com` NXDOMAIN | Business |
| 6 | Contact form against approved backend | PARTIAL — works with mock receiver | Business: choose receiver, set `CONTACT_WEBHOOK_URL` |
| 7 | Newsletter verified | PARTIAL — works with mock | Business: mailing provider with double opt-in |
| 8 | Business contact info correct | BLOCKED — misleading items disabled, e-mails unverified | Business |
| 9 | Legal / regulatory approval | BLOCKED | Counsel: `docs/FXLYF-COMPLIANCE-MATRIX.md` (A1–A9 are launch blockers) |
| 10 | Security-critical issues resolved | PARTIAL — shared rate-limit store and HSTS pending | `docs/FXLYF-SECURITY-REPORT.md` |
| 11 | No misleading success messages | COMPLETE | e2e contact/newsletter "no fake success" tests |
| 12 | Responsive tests pass | COMPLETE (local) | 29 routes × 7 widths = 203/203, `docs/FXLYF-TEST-RESULTS.md` |
| 13 | Cross-browser tests pass | COMPLETE (local) — 1 WebKit timing test passes only in isolation under CPU load | Chrome, Firefox, WebKit |
| 14 | SEO configuration appropriate | PARTIAL — production domain unknown | `docs/FXLYF-SEO-REPORT.md` |
| 15 | Protected staging passed | NOT STARTED — needs authorisation | Deployment guide |
| 16 | Monitoring + rollback ready | PARTIAL — rollback documented, monitoring provider not chosen | Deployment guide |
| 17 | Explicit production authorisation | NOT STARTED | Owner |
| 18 | Release build contains no unapproved content (automated) | COMPLETE — 0 blocked items on 29 routes; withheld legal docs noindex + out of sitemap | `npm run scan:content`, `tests/e2e/release.spec.ts` |
| 19 | No cookies / third-party requests (tracking audit) | COMPLETE — 0 / 0 on 29 routes | `tests/e2e/release.spec.ts` |
| 20 | Withheld content approved and restored, or replaced with approved copy | NOT STARTED — business/counsel | `npm run build:review` shows each withheld part with its ID |
