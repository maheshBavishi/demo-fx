# FXLYF — First screen and scrolling (2026-11-25)

Reported problem: on reload the background and some sections appeared 2–4 s after the rest of the page, and
scrolling felt uneven. Everything below was measured on production builds (`npm run build` / `npm start`) of this
repository; nothing was deployed and nothing is committed.

## How it was measured

| Item | Setting |
|---|---|
| Builds | release (`npm run build`, the deployable content) for first-screen tests and Forex scrolling; original content (`NEXT_PUBLIC_CONTENT_MODE=original`) for Home scrolling (its heaviest sections exist only there). Each build in its own `NEXT_DIST_DIR`, served by `next start` (HTTP/1.1, localhost). |
| Browser | Chrome (Playwright `channel: chrome`, real GPU: `--enable-gpu --use-angle=d3d11`, `--site-per-process`), fresh context per run |
| Desktop | 1440×900, DPR 1, no network or CPU throttling |
| Mobile | 390×844, DPR 3, touch, mobile UA; Lighthouse "Slow 4G" devtools values: 562.5 ms request latency (150 ms RTT × 3.75), 1474.56 kbit/s down, 675 kbit/s up; CPU 4× slower |
| Cold | empty cache (new browser context), first visit |
| Primed ("warm") | the page is visited, then reloaded normally (`page.reload`) after 6 s; the reload is measured |
| Runs | 3 per condition, **before and after alternated run by run** (`label=url,label=url`), medians reported. The PC runs Google Drive sync and other apps (CPU 40–100 %); alternating makes that load hit both builds alike. |
| Background visible | from the trace filmstrip (screenshots every frame): first frame from which ≥ 80 % of the background area has ≥ 60 % of its final brightness, compared with the settled page with the animated WebGL layer hidden (moving art cannot hide or fake the artwork's arrival). Frames before the new document's first paint are ignored. |
| Scroll | one continuous 5 s scroll down + 5 s up (`Input.synthesizeScrollGesture`: mouse wheel on desktop, finger drag on mobile), speed = page length / 5 s; "early" = from the first contentful paint of a reload (desktop) or of a cold visit (mobile), "settled" = 6 s after load. Frame gaps > 50 ms between presented frames and dropped frames from the trace (`PipelineReporter`), main-thread animation-frame gaps > 50 ms, long tasks > 50 ms. |
| Tools | `scripts/perf/first-screen.mjs`, `scripts/perf/scroll.mjs`, `scripts/perf/early-click.mjs`, `scripts/perf/filmstrip-compare.mjs`. Raw data, traces (run 1 of every condition) and filmstrips: `../fxlyf-perf-reports/first-screen/ab`, `../fxlyf-perf-reports/scroll/ab-*`. |

## Where the 2–4 seconds went (baseline, throttled phone, cold)

| Page | Late element | Timeline | Cause (file) |
|---|---|---|---|
| Home | wave artwork (hero background) | HTML 0.57 s → CSS done 2.55 s → **image requested 2.61 s** → first byte 3.77 s → done 5.32 s → visible 5.35 s; headline 3.39 s | The 177 KB picture was referenced only from CSS (`styles/fxlyf-enhancements.css`, hero `::before`), so the browser could discover it only after the stylesheets had loaded and the hero was styled; it then shared the slow line with scripts, a below-the-fold footer image (58 KB) and carousel images. Phones downloaded the full 3310×1900 file although only a 26 % slice is shown. |
| Home | live candle chart | mounted 5.6 s | `components/backgrounds/FxBackgrounds.tsx` waited for the page's `load` event (every image and font) plus an idle moment. |
| Forex | world-map artwork | requested 0.65 s (in the HTML) → first byte 3.01 s → done 6.41 s → visible 6.51 s; headline 3.66 s | Size: 300 KB on phones for a right-hand slice; competes with the 3D globe (LCP image). |
| All (primed, phone) | artwork 0.3–0.4 s after the headline | — | Decoding the full-size picture; Forex additionally used `decoding="async"`. |
| All | sections below the hero after a mid-page reload / slow phone | hidden until the page's script hydrated | `[data-reveal]` elements were hidden by CSS until `RevealObserver` ran (2–4 s on a throttled phone). |
| Account Types | — | artwork with the first paint | no late static art; its WebGL aurora started after `load` (5.4 s). |

Not a cause: server latency (TTFB 6–16 ms locally; the 565 ms on mobile is the simulated network latency).

## Before → after (medians of 3, before and after alternated run by run)

Times in ms from navigation start. "Background" = the real artwork visible (filmstrip; † = read from the filmstrip
because the automatic measure is unreliable on the fully animated Forex hero). LCP element: Home `H1.headline`,
Forex the 3D globe image, Account Types the coin image (same before and after). CLS was 0 everywhere.

| Page | Device / cache | TTFB | FCP | LCP | Background visible | CLS |
|---|---|---|---|---|---|---|
| Home | desktop cold | 6 → 6 | 240 → 252 | 240 → 252 | 269 → 251 | 0 → 0 |
| Home | desktop primed | 11 → 9 | 136 → 132 | 136 → 132 | 147 → 140 | 0 → 0 |
| Home | phone cold (Slow 4G, 4× CPU) | 566 → 565 | 2668 → 2532 | 2668 → 2532 | **5183 → 2993** | 0 → 0 |
| Home | phone primed | 565 → 565 | 844 → 808 | 844 → 808 | 873 → 829 | 0 → 0 |
| Forex | desktop cold | 10 → 15 | 468 → 484 | 468 → 484 | ~700 † → with first paint † | 0 → 0 |
| Forex | desktop primed | 5 → 6 | 272 → 288 | 272 → 288 | ~500, after a black flash † → **with first paint** † | 0 → 0 |
| Forex | phone cold | 567 → 564 | 3164 → 2692 | 6564 → 5908 | 6972 → 5823 | 0 → 0 |
| Forex | phone primed | 565 → 565 | 1152 → 1036 | 1172 → 1036 | ~1300 † → with first paint † | 0 → 0 |
| Account Types | desktop cold | 24 → 16 | 344 → 300 | 344 → 300 | 454 → 317 | 0 → 0 |
| Account Types | desktop primed | 6 → 10 | 124 → 120 | 124 → 120 | 160 → 151 | 0 → 0 |
| Account Types | phone cold | 566 → 565 | 2560 → 2564 | 4224 → 3872 | 4224 → 3625 | 0 → 0 |
| Account Types | phone primed | 566 → 565 | 828 → 808 | 828 → 808 | 884 → 886 | 0 → 0 |

Animated WebGL layer (starts after the load event, one background per idle moment, never during a scroll): Home
phone cold 5304 → 4386 ms; desktop 143–432 ms on all pages. The home chart builds up from empty, so its first frame
is the CSS artwork above.

Filmstrips (before on top, after below): `../fxlyf-perf-reports/first-screen/compare_*.png`.

### Targets

| Target | Result |
|---|---|
| Real background + first screen ≤ 500 ms, primed unthrottled desktop reload | **Met**: Home 140, Account Types 151, Forex with the first paint (288). Before, Forex showed a black hero for ~0.2 s on reload. |
| LCP ≤ 2,500 ms, cold throttled phone | **Not met**: Home 2,532 (was 2,668), Account Types 3,872, Forex 5,908. See "Remaining bottleneck". |
| CLS ≤ 0.10 | **Met**: 0 everywhere |
| Background with the headline (filmstrip) | **Met** on desktop and primed phones; cold phone: Home 0.46 s after the first paint (was 2.5 s); Forex map still ~3 s after (bandwidth) |

### Remaining bottleneck (cold, throttled phone)

* First paint itself is ~2.5–2.7 s: the HTML's response (0.57 s simulated latency), then 4 font preloads + logo +
  hero image take all 6 HTTP/1.1 connections of the local server before the 3–4 stylesheets (CSS done ≈ 2.3 s), then
  one 0.7 s style + layout + paint of the whole page at 4× CPU. On a host with HTTP/2 (e.g. Vercel) the connection
  limit disappears; not measured here (nothing was deployed).
* Forex sends 730 KB before it is complete; its LCP image (globe, 225 KB, 1024 px) is already at the size a 3× phone
  needs (shown 358 px = 1074 device px), so making it smaller would lose detail. At 1.47 Mbit/s the bytes alone take
  ~4 s.
* Not done (would change content or need tooling): converting the four OTF fonts (116 KB) to WOFF2 needs a font tool
  that is not installed; lowering image quality would lose detail.

## Scrolling (medians of 3, alternated)

Home = original-content build (its heaviest sections only exist there); Forex = release build.

| Page | Input / timing | Frame gaps > 50 ms | Worst gap (ms) | Dropped frames | Main-thread gaps > 50 ms | Long tasks | Sections still hidden on screen |
|---|---|---|---|---|---|---|---|
| Home | desktop wheel, from first paint of a reload | 1 → 0 | 50 → 50 | 0 → 0 | 1 → 0 | 0 → 0 | 5 → 3 |
| Home | desktop wheel, settled | 0 → 1 | 33 → 50 | 0 → 0 | 0 → 0 | 0 → 0 | 3 → 3 |
| Home | phone touch, from first paint (cold) | 5 → 5 | 133 → 83 | 68 → 62 | 9 → 4 | 2 → 2 | 0 → 0 |
| Home | phone touch, settled | 7 → 5 | 83 → 67 | 39 → 19 | 6 → 1 | 0 → 0 | 0 → 0 |
| Forex | desktop wheel, from first paint | 0 → 0 | 34 → 33 | 5 → 6 | 4 → 10 | 1 → 1 | 1 → 0 |
| Forex | desktop wheel, settled | 0 → 0 | 18 → 18 | 2 → 2 | 0 → 0 | 0 → 0 | 0 → 0 |
| Forex | phone touch, from first paint (cold) | 11 → 11 | 68 → 83 | 38 → 24 | 18 → 12 | 4 → 7 | **3 → 0** |
| Forex | phone touch, settled | 5 → 16; repeat session: 26 → 25 | 67 → 67 | 17 → 26 | 5 → 5 | 0 → 1 | 0 → 0 |

* Desktop scrolling runs at a steady ~16.7 ms per frame before and after (0–1 gaps over 50 ms in 10 s, worst 50 ms).
* Phones (4× slower CPU): 5–25 gaps per 10 s remain. The same build varied from 5 to 26 gaps between sessions on this
  PC (background load), so differences of that size are not significant; a three-way repeat (final / old animation
  saver / before) gave 25 / 21 / 26.
* "Sections still hidden on screen": with the fixed sections visible before the scripts run, Forex no longer showed
  sections still invisible inside the screen. The 3 remaining Home items are the "replaying" entrances
  (`MotionExtras`, original thresholds: shown when 20–30 % visible) at the very high test speed (~1,900 px/s).
* Tried and reverted during this work: starting the WebGL backgrounds right after hydration (stalled phone scrolling
  for up to 1.2 s while the page was still loading - now they start after `load`, one per idle moment, never during a
  scroll) and starting scroll-in entrances before the viewport (20–40 dropped frames per fast scroll).

Measurement note: an earlier version of the scroll test used `Input.synthesizeScrollGesture` with
`gestureSourceType: 'touch'` for phones, which turned out not to scroll the page at all in this setup (scrollY stayed
0). Those phone results, and the Forex phone profiles taken with the same input, described a page at rest, not a
scroll; they were discarded. Phone results above use real touch events (`Input.dispatchTouchEvent`), and the
deepest scroll position reached is checked in every run.

What the Forex profiles at rest did show (on-screen hero, 10 s, throttled phone): the per-element visibility checks
of the animation saver cost 1.1–1.2 s and reading all animations twice a second 0.4–0.5 s; with the changes 0.2 s and
under 0.1 s.

## What changed (files)

| File | Change |
|---|---|
| `app/page.tsx` | `preload()` of the hero picture, `fetchPriority: high`, phone and larger screens each only their file (`media`); Next.js sends it as an HTTP `Link` header, so the download starts with the fonts, before the HTML is parsed |
| `scripts/build-hero-background.mjs`, `public/fx-bg/hero/hero-base-portrait.webp` | phone file: the centred slice that `cover` shows on screens ≤ 540 px (hero aspect ≤ 0.57 measured at 320–540 px), cut from the same rendered pixels: 64 KB instead of 176 KB, **0 differing pixels** at 360/390/540 px (3×) |
| `styles/fxlyf-enhancements.css` | phones use the portrait file |
| `scripts/build-forex-background.mjs`, `public/fx-bg/forex/forex-bg-portrait.webp`, `components/backgrounds/ForexHeroBackground.tsx` | the same for the Forex map (right-aligned slice, `<picture>`): 168 KB instead of 300 KB, 0 differing background pixels (only the floating globe/card were caught at another moment); full-size file byte-identical to before; `decoding="sync"` so the map paints with the headline |
| `components/backgrounds/FxBackgrounds.tsx` | animated backgrounds still start after `load` and after the first frame, but now one background per idle moment and never while the page is scrolling (waiting for the scroll to stop does not count toward the give-up time); also wait until React has no render work pending (fixes the WebKit hydration error that wiped typed newsletter text) |
| `components/interactive/RevealObserver.tsx`, `styles/reconstruction.css`, `app/layout.tsx` | sections are visible by default; the script hides (without a fade) only what is still below the viewport and plays the entrance when it scrolls in. Footer artwork loads when the footer is within ~2 screens (no-JS fallback in `<noscript>`). Small inline script: a button tapped before the scripts have loaded is clicked once when its handler is ready (it stands down as soon as React's own root exists). |
| `lib/motion/animation-saver.ts` | visibility of looping animations checked per section instead of per element (the Forex hero has ~200 animated SVG parts); publishes the "page is scrolling" state |
| `lib/fx-bg/forex-extras.ts` | never restarts the hero's animations while the page scrolls (it did on every visibility change); caches its animation list for 3 s instead of reading all animations twice a second |

Tried and reverted: starting scroll-in entrances before elements enter the viewport (+12 %): it caused 20–40
dropped frames per 10 s fast scroll (entrances with a blur playing on screen) and did not help the replaying
entrances; the original timing is kept. Also measured: Forex map `decoding="sync"` vs `async` on a settled phone
scroll: 19 vs 18 gaps (no difference), so `sync` stays for the first paint.

## Click while the page is still loading

`scripts/perf/early-click.mjs`, cold phone (Slow 4G, 4× CPU), menu button tapped as soon as it is painted (before the
scripts are ready), then "Open Live Account" in the opened menu, 3 runs: before, the early tap did nothing (menu never
opened); after, the menu opened ~2 s after the tap (when the button's handler was attached) in every run and the
account dialog opened; no page errors.

## Checks on the final build

Production build; Playwright e2e 387 passed, 3 skipped (the F-logo scene, off by decision), 0 failed; `tsc --noEmit`
0 errors; `eslint .` 0 problems; `vitest` 69/69. Navigation, the menu, the account dialog and the newsletter form
are covered by the e2e run.

## Not verified

* Real phones and an HTTP/2 host (only emulation against the local production server; nothing was deployed).
* Safari/Firefox frame timing (traces are Chrome only; WebKit and Firefox ran the functional e2e tests).
* Home's heaviest sections exist only in the original-content build, so its scroll numbers come from that build.

## Round 2 (2026-11-25/26): mobile Forex first screen, menu tap, Forex scrolling

All numbers are **emulation on this PC** (Chrome via Playwright; phone 390×844 DPR 3, Slow 4G 562.5 ms / 1474.56 /
675 kbit/s, 4× CPU; desktop 1440×900 unthrottled). Nothing was measured on real hardware. Baseline = the working tree
before this round (snapshot `../fxlyf-perf-baseline/src`, build `.next-base`). Final = the current working tree
(build `.next-cand2`), which also contains the "Forex page background 8K" session's new Forex map (component and
files replaced while this round ran). Both builds were served by `next start` behind `scripts/perf/h2-proxy.mjs`
over HTTP/1.1 and HTTP/2 (Chrome's negotiated protocol checked per run), each with its own **frozen** copy of
`public/fx-bg` and `public/assets/images` (`PROXY_PUBLIC`), because the other session rewrote those files during the
measurements. Runs alternate baseline/final; medians [min–max].

| Measure | Condition | Baseline | Final |
|---|---|---|---|
| Menu: tap → frame with the open menu (tap as soon as the button is painted) | phone cold, HTTP/1.1, n=5+5 | 1,969 ms [1,553–2,422] | **131 ms [60–161]** |
| | phone cold, HTTP/2, n=5+5 | 1,365 ms [854–1,516] | **167 ms [96–200]** |
| | two quick taps / keyboard (Enter, Escape) / "Open Live Account" in the menu, HTTP/1.1, n=3+3 | 1,580 / 1,923 / 2,121 ms | 231 / 131 / 259 ms; end state always the last action |
| Forex LCP (globe) | phone cold, HTTP/1.1, n=3+3 | 5,872 [2,600–6,640] | 5,592 [2,692–5,604] |
| | phone cold, HTTP/2 | 6,040 [5,396–6,256] | **5,272 [5,028–5,724]** |
| Forex: first filmstrip frame with the map art | phone cold, HTTP/1.1 / HTTP/2 | 5,788 / 6,045 | 5,581 / **5,261** |
| Account Types LCP (coin) | phone cold, HTTP/1.1 | 3,528 [3,444–3,876] | 3,292 [3,272–3,488] |
| | phone cold, HTTP/2 | 4,088 [4,032–4,104] | **2,988 [2,968–3,168]** |
| Home LCP (headline) | phone cold, HTTP/1.1 / HTTP/2 | 2,836 / 2,428 | 2,836 / 2,528 (no change beyond noise) |
| Cached desktop first screen (LCP) | Forex / Account Types / Home, n=3+3 | 328 / 184 / 180 | **212 / 184 / 224** |
| CLS | everywhere | 0 | 0 |
| Forex scroll, frame gaps > 50 ms | phone, from first paint, 5 alternating pairs | 19 [5–33] | **13 [6–17]** |
| | phone, settled, 5 pairs | 20 [8–23] | **11 [9–25]** |
| Forex scroll, dropped frames (early / settled) | 5 pairs | 192 / 115 | **74 / 41** |
| Forex scroll, GPU busy in the 10 s (early / settled) | 5 pairs | 5,375 / 5,084 ms | **2,622 / 2,245 ms** |
| Forex scroll, worst gap (early / settled) | 5 pairs | 183 / 133 ms | 250 / 417 ms (see note) |

Scroll pairs were measured on the first candidate (`.next-cand`: the same scroll-relevant code, a1's Forex map) with
`SCROLL_INPUT=paced SCROLL_FCP=cdp`, HTTP/1.1; every run reached the page end (maxY 7465).

**Worst-gap note.** The candidate's long gaps all fall 4.0–4.6 s into the scroll, at the turnaround at the bottom of
the page: 13–25 of the frames inside are `NO_UPDATE_DESIRED` (nothing changed on screen) and 1–8 dropped. In the
baseline the tap ripple redrew a full-screen canvas for 480 ms after every touch, so frames kept being presented
there; with the ripple fix nothing redraws while the page rests at its end. It is not a visible freeze; dropped
frames and GPU time are the meaningful measures and both fell by more than half.

### What changed (this round)

| File | Change | By |
|---|---|---|
| `components/layout/SiteHeader.tsx`, `components/layout/SiteHeader.module.css` (new) | Until React takes the header over, the mobile drawer is a native popover (`popover="auto"`, opened by the button's `popovertarget`): it opens in the tap's own frame, before the scripts load and with JavaScript off; Escape / tap outside close it. A small inline script keeps these taps from being replayed by React or EARLY_TAP (no double toggle) and toggles the Markets list. In the hydration commit a layout effect reads the drawer's state and React continues in it (open stays open, open-then-closed stays closed). Same look and animation. | a2 |
| `components/interactive/ClickRipple.tsx` | A touch that turns into a scroll (`pointercancel`) drops its ripple at once: the 480 ms full-screen canvas animation no longer runs under every flick (738–759 ms of main-thread time per 11 s phone scroll, the largest page-script cost). Taps unchanged. | a3 (applied by lead) |
| `lib/motion/animation-saver.ts` | Starts at once instead of after `load` + 1 s, so the Forex hero's ~250 looping animations are paused off screen / while scrolling during a cold visit too; one more scan 1 s after `load`. | a3 |
| `components/sections/ForexBanner.tsx`, `components/sections/Block.tsx`, `public/assets/images/forex_3d_transparent.png.avif`, `public/assets/images/execution-coin.png.avif`, `scripts/build-hero-avif.mjs` (new) | Globe and coin (each page's LCP) as AVIF **on phones only** (≤ 540 px: 194 instead of 225 KB, 78 instead of 144 KB; at least as close to the source PNG as the WebP), each preloaded with high priority for its own screen size. Desktop keeps the WebP: AVIF's slower decode had delayed the cached desktop first paint (Forex 424 → 540 ms), fixed by the media split (212 ms). Layout identical (`<picture style="display:contents">`). | a1, lead |
| `components/backgrounds/ForexHeroBackground.tsx`, `scripts/build-forex-background.mjs`, `public/fx-bg/forex/*` | a1 made AVIF phone slices of the map (99 / 85 KB); **superseded** by the "Forex page background 8K" session's version (its phone files are 147–171 KB). The final numbers above include that version. | a1, then other session |
| `scripts/perf/*` (new: `h2-proxy.mjs` with frozen artwork, `with-lock.mjs`, `menu-tap.mjs`, `menu-compare.mjs`, `scroll-series.mjs`, `scroll-summary.mjs`, `layout-variant.mjs`, `screenshot-compare.mjs`; updated: `first-screen.mjs`, `scroll.mjs`, `early-click.mjs`), `tests/e2e/mobile-menu.spec.ts` (new) | Measurement and tests. The scroll harness now paces finger moves at 60 Hz and waits for first paint through CDP (the old loop sent ~21 moves/s and Playwright's own touch listeners made touches wait for the main thread). | lead, a1–a3 |

### Targets and the largest remaining delay

* **Menu ≤ 200 ms: met** (medians 131 / 167 ms; slowest early tap 200 ms; a tap that lands inside a long layout
  task waits for it, e.g. one double-tap run at 1,142 ms with 1,046 ms input delay).
* **Cached desktop ≤ 500 ms: met** (212 / 184 / 224 ms). **CLS ≤ 0.10: met** (0).
* **Cold-phone LCP ≤ 2,500 ms: not met** (Forex 5.3–5.6 s, Account Types 3.0–3.3 s; Home 2.5–2.8 s, as before).
  Trace evidence (Forex, HTTP/1.1, run 1): the globe has fully downloaded at 3.36 s, but the main thread is then
  busy with whole-page style + layout (786 ms at 3.23 s, of which layout 538 ms; 582 ms at 4.09 s, layout 435 ms);
  only afterwards are the images decoded (AVIF 85–147 ms at 4× CPU) and LCP is reached at 4.96 s. The baseline has
  the same pattern (837 ms layout task at 3.0 s). Tested and **not** adopted: `content-visibility: auto` on
  everything below the hero (longest layout 502 → 527 ms, LCP 4,416 → 4,200 ms, within noise), so the long layout
  is in the first screen itself (the Forex hero's large animated SVG), not in the sections below. Next candidate: a
  lighter first layout of that hero SVG (part of the other session's Forex background work).
* Screenshots (frozen frame, `scripts/perf/screenshot-compare.mjs`): Account Types 0.00 % differing pixels on phone
  and desktop (header included), element boxes identical; Forex 0.9–1.6 % (the other session's new map art; globe
  box identical). Home not compared (the run exceeded its time limit).

### Checks

Production builds (release `.next-cand2`, original `.next-original`), `tsc` 0 errors, `eslint` 0 errors (two unused
suppressions removed), `vitest` 69/69. End-to-end (Chromium, Firefox, WebKit; includes the new `tests/e2e/mobile-menu.spec.ts`): **392 passed, 3 skipped** (the F-logo scene, off by decision), 0 failed.

