# FXLYF — Design parity (reconstruction vs captured site)

Method: `scripts/visual-compare.mjs` — full-page screenshots of the captured site (http://127.0.0.1:4173, the
reference) and the reconstruction production build, same browser (Chrome), after scrolling through so every
entrance has run; endless decorative animations frozen; the 3D F-logo blocked on both (non-deterministic);
pixel comparison with anti-aliasing ignored. Run 2026-11-21 on the final build.

Evidence: `C:\Users\Prince\Downloads\FX\fxlyf-perf-reports\reconstruction\visual-4\` (`summary.json`, and
`*_ref.png` / `*_new.png` / `*_diff.png` for every page above 0.5 %), log `visual-4.log`.

## Re-run 2026-11-22 (original-content build after the release-mode change)

`visual-6\`: 58/58, all page heights identical; median 0.187 % (1440) / 0.05 % (390). Above 1 %: home (carousel phase, 2.2 % / 3.1 %) and `/forex` 1440 (1.15 %, floating hero cards caught at another point of their float animation — checked side by side). The release build intentionally differs where content is withheld (see `FXLYF-COMPLIANCE-MATRIX.md`); screenshots: `fxlyf-perf-reportseconstructionelease-mode\`.

## Result: 58 / 58 page-width comparisons

| Width | Pages | Page height identical | Median pixel difference | Max |
|---|---|---|---|---|
| 1440 px | 29 / 29 | 29 / 29 (0 px delta) | 0.143 % | 2.23 % (home) |
| 390 px | 29 / 29 | 29 / 29 (0 px delta) | 0.05 % | 3.08 % (home) |

Only the home page exceeds 1 %. Inspection (`home_1440_crop.png`): the market-card carousel is a
continuously scrolling strip captured at a different position (same cards, same styling); the remaining
bands are other animated elements (counters, tickers, glows). No layout, typography, colour or spacing
difference was found.

The other 5 widths (1920, 1024, 768, 430, 360) are covered functionally by the e2e route tests (no overflow,
all content revealed, header/footer present) but were not pixel-compared in this round.

## Intentional differences

* Account / demo / trading buttons open an honest "not available yet" dialog (visual style of the site).
* Contact form and newsletters show real outcomes (error alert when not sent) instead of fake success.
* Phone, live chat and social icons without verified data show "Not yet available" / no link.
* Company "Compare Account Types" now goes to `/account-type` (was `/forex`).
* The 3D F-logo is switched off until its third-party data question is settled (compliance register A9); the rest of the hero is identical. (The comparison blocks the scene on both sides, so it does not show in the numbers.)

## Motion parity (added 2026-11-22)

The pixel comparison above freezes animations, so it could not see missing *motion*. An inventory of every
framer-motion element in the captured JS chunks (301 elements over all 29 pages: 175 one-time scroll
entrances, 8 replaying entrances, 29 endless loops, 13 hover effects, 1 scroll-linked animation) was
checked against the reconstruction. Three gaps were found and fixed in
`components/interactive/MotionExtras.tsx` (mounted in `app/layout.tsx`):

| Original behaviour | Before | Now |
|---|---|---|
| "Institutional Terminal" laptop follows the scroll (rotateX 48°→0, scale 0.86→1, y 50→0 px, glare fades, shadow widens; spring stiffness 90 / damping 22) | frozen in its start pose (tilted, small) | same scroll-linked motion |
| "Why Choose Us" header + cards and "Simple 3-Step Setup" header, step rows, connectors replay their entrance every time they enter the view (`once: false`) | played once | replay, with the original thresholds and margins |
| Hover lifts on 10 card types (stat items, market cards, value cards, contact cards, …: −4 to −10 px; value images scale 1.04) | missing | same lift and timing (Web Animations on `translate`/`scale`, so the captured CSS hover transitions are untouched); mouse only, off for reduced motion |

One-time entrances, endless loops (floating hero cards/badges) and the market carousel were already covered.
