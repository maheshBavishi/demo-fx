# FXLYF — Animated 3D backgrounds

Original work (no third-party scenes, models, fonts or images; no new npm packages). Raw WebGL 1.

| Scene | Look | Used on |
|---|---|---|
| `chart` | Live market landscape (v2): a lit 3D terrain whose fine grid is anti-aliased in the shader and travels with the price history, with glowing price lines (crisp core, soft glow, bloom pass on the main line) riding its ridge. The lines draw themselves in on first view, then keep ticking; the live price is tagged (pulsing marker, dashed guide, drop line, soft light). Style of trading-platform heroes such as xm.com (theirs: two still images with a one-time wipe); original real-time WebGL in FXLYF lime/teal | Home hero (overlay `stage`, with tags); Forex, Metals, Indices, Commodities, Crypto, Stock heroes (`quiet`, overlay `floor`: no tags/markers, the landscape is the ground under the page's own artwork) |
| `silk` | Glossy dark surface folding like liquid, lime highlights | Not used (was the home/market heroes until 2026-11-23) |
| `liquidity` | 3D field of glowing lime/teal points rolling like a market surface | Not used (alternative) |
| `globe` | Dotted planet (abstract continents), live connection arcs, thin atmosphere rim | Company, Contact, Introducing Broker heroes |
| `aurora` | Slow silk ribbons of light | Account Types, Blog, blog articles, legal pages (title area only, low intensity), Home "One ecosystem" section |
| `grid` | Perspective floor grid, horizon glow, data pulses | Closing call-to-action ("Your vision. Our execution.") on every page |

**Where to change things**
- Which section gets which scene / how strong: `components/backgrounds/FxBackgrounds.tsx` → `FX_BACKGROUND_RULES` (`intensity` 0–1, `quiet: true` = chart without price tags/markers).
- Chart scene look: `lib/fx-bg/engine.ts` → `chart()` (constants at the top: scroll `SPEED`, tick spacing `DX`, the three `LINES` with colour/glow/core/alpha).
- Chart framing (all automatic, re-measured every 0.6 s): the scene reads the hero's text column (headline/paragraph right edge, bottom of all text, ignoring cards inside the artwork) and, on the home hero, the live 3D F logo (`.fx-fstage`; its resting shape is three boxes in `F_PARTS`). A small solver then moves the camera every frame so the lines obey the layout:
  - `stand` — home hero with the F (two columns): flatter trend; the lines run the full width along the bottom of the hero, under the stats and the F, pass behind the F's foot (masked, so the F reads as in front) and rise into the open corner beside the F's arm, where the price tags sit.
  - `beside` — home hero without the F (F off, failed to load within 12 s, or hidden by reduced motion): the lines rise through the open right column, fading in right of the headline.
  - `floor` — market pages (two columns): the landscape is the ground under the artwork; lines start right of the text and rise behind the artwork.
  - `below` — one-column screens (≤1024 px layouts): the lines sit just under the hero text; on the home hero they pass behind the F, dimmed.
- Debug timing: open any page with `?fxbg-debug` and read `window.__fxBgStats` (ms per frame, GPU included via `gl.finish`, only in this mode).
- Shaders, speed, colours, camera: `lib/fx-bg/engine.ts` (`LIME`, `TEAL`, each scene's `draw`).
- Overlays/masks (text legibility, edge fades): `styles/fxlyf-enhancements.css` → "Animated 3D backgrounds" (`stage` = home chart, only the last 7% fades; `floor` = market pages).
- Switch everything off: `NEXT_PUBLIC_FX_BACKGROUNDS=off`.

**Trust, speed and accessibility built in**
- Decorative only: `aria-hidden`, no pointer capture, content stays in the HTML (SEO and screen readers unaffected).
- Pauses when off-screen (IntersectionObserver) and when the tab is hidden; 30 fps cap and fewer points on phones / ≤4-core devices; pixel ratio capped (1.5 desktop, 1 phones); aurora renders at 0.75 and grid at 0.75 resolution.
- `prefers-reduced-motion`: one still frame, no animation, no pointer parallax.
- No WebGL or lost GPU context: still CSS brand glow. Hidden in print.
- Mounted after hydration, so no layout shift and no server/client mismatch; canvases are released on navigation.

**Verified (2026-11-23):** type check, lint, 69/69 unit tests, production build, content scan (0 blocked), links (77, 0 broken). Visual check by injecting the same engine into the local reference pages (desktop 1440 and phone 375): home, forex, company, account types, contact, introducing broker, blog, privacy, closing CTA. Standalone preview: `FX/fx-bg-preview.html`.

## Also live on the local reference site (localhost:4173)

Rebuild the local copy after any change to the engine or the rules: `node scripts/build-fx-bg-local.mjs` (from `fxlyf-next-source`; writes `../hashgraphvc-local/fx-bg/fx-bg.js`). Previous versions of the engine, rules and the local copy: `output/fx-bg-before-chart/`.

`hashgraphvc-local/fx-bg/fx-bg.js` (the same engine, compiled, plus the same rules) and `fx-bg/fx-bg.css` are linked from all 30 page files. The script starts only after the page has loaded and hydrated, and re-mounts on in-app navigation (MutationObserver). Originals of the page files: `hashgraphvc-local/backup-before-fx-bg/`. A staging redeploy of the exact copy would include them.

Quality pass 2 (2026-11-23): liquidity — a band of light sweeps across the surface and a few dots twinkle; globe — tilted orbit ring; grid — more and brighter data pulses with short trails.


Chart scene (2026-11-23): replaces `silk` on the home and market heroes. Prices shown are decorative numbers only (no instrument names, no real data). Same safeguards as the other scenes: decorative/aria-hidden, pauses off-screen and in hidden tabs, one still frame (fully drawn) for reduced motion, 30 fps and lighter mesh on phones/≤4-core devices, CSS glow fallback without WebGL. A scene that fails to build no longer stops the other backgrounds on the page from mounting.

## Chart v2 — re-evaluation (2026-11-23)

What was wrong with v1 (found by full-resolution captures in a real browser engine, not the built-in browser pane, which does not load the F logo):
- The price lines ran straight through the home hero's 3D F logo, and behind the subtitle, buttons and "0.0 pips" stat.
- The F plays a grow-in intro; at rest it fills the whole right column (≈ x 820–1320, y 170–735 at 1440×900), so any right-column chart collides with it.
- The mesh was 1-px GL lines (aliased, shimmering); the price lines were thin; on market pages the chart sat hidden behind the artwork.
- A shader precision mismatch would have silently dropped the scene to the CSS fallback; the camera zoom could only grow, so a brief squeeze shrank the chart for good.

Fixes in v2: layout-aware framing (above), lit terrain with a shader-drawn anti-aliased grid, multisampling for the chart on capable devices, bloom pass and glow under the live price, F-aware masking, labels with a dark halo and kept clear of text, the F and screen edges, zoom that relaxes back, market-page `floor` framing.

Also fixed (pre-existing, outside the backgrounds): on one-column screens the F's glow ended in a hard horizontal line where its 16:9 stage starts inside the hero — the stage mask now fades its top 14% (`hashgraphvc-local/fxlyf-perf.css`, `styles/fxlyf-enhancements.css`); the F itself starts at ~15% of the stage and is unaffected.

Verified: `tsc` 0 errors, `eslint` 0 problems on the changed files; local copy rebuilt with `scripts/build-fx-bg-local.mjs` (byte-identical to the verified build). Full-resolution captures of the local site (headless Chrome, WebGL via SwiftShader) with the F settled: home at 1280×720, 1440×900, 1920×1080, 1024×768, 768×1024, 390×844; Forex, Metals, Crypto at 1440×900; Forex at 390×844; Company and Account Types (other scenes unchanged). Behaviour: reduced motion = one still frame (frame counter constant); no WebGL = CSS fallback on every background; the chart animates (≈188k pixels change in 4 s) and stops drawing off-screen; F blocked = switches to `beside` after 12 s; ≈4 ms per frame at 1440×900 even CPU-rendered (SwiftShader). Two console errors seen (React #418 under reduced motion; a WebGL `getSupportedExtensions` error with WebGL disabled) come from the captured site's own scripts — they occur with the backgrounds blocked too. Previous versions: `output/fx-bg-before-v2/`.

## Home hero v3 — remade (2026-11-23, evening)

The home hero background was removed and remade on request ("10 out of 10", the xm.com chart look):
- **Dotted mountain (XM-style):** a dense field of ~62k fine, lit dots in contour rows (`pP` in `chart()`), glowing towards the crest, on a dark body with a barely visible wire grid. Dots are lifted 0.1 above the coarser surface mesh so the depth test keeps the ridge silhouette without hiding them.
- **Accelerating trend:** the ridge is `K·x + A·e^((x−X1)/Lx)` (eased per framing): on the home hero a long calm stretch then a steep climb — a "bull run".
- **'stand' framing rewritten:** the main line enters low under the stats (softened there, 32% at the left), passes behind the F (masked by its four parts — top bar, stem + arm, foot, and the notch between foot and arm) and comes out high beside the F's arm, under its top bar, where the live price tag sits. A height scale (`YS`, solved per frame) makes the climb steep enough to keep the line under the text. The price tag flips to the left of the dot when there is no room on the right, using its measured width.
- **Atmosphere:** soft brand light behind the F and a teal floor glow (`.fx-bg--chart.fx-bg--stage`), dark vignette under the text column on wide screens (`.fx-bg--stage::after`).
- Debug: `?fxbg-debug` also exposes `window.__fxChart` (layout, camera, framing).

Verified: `tsc` 0 errors, `eslint` 0 problems; local copy rebuilt (byte-identical to the verified build). Full-resolution captures with the F settled at 1280×720, 1440×900, 1920×1080 and 390×844; F blocked (fallback framing); Forex market floor. Reduced motion = one still frame; no WebGL = CSS fallback; animates and pauses off-screen. Cost (CPU-rendered SwiftShader, same conditions): v2 2.2 ms vs v3 2.6 ms per frame. Previous version: `output/fx-bg-before-v3/`.

## Home hero: chart artwork as plain images (2026-11-23)

The home hero has no WebGL scene. Its background is the owner's FXLYF chart artwork (`FXLYF-Background-Source.zip`, source kept in `design/fx-bg-trading/`, not published), pre-rendered by `node scripts/build-hero-background.mjs` into one image, `public/fx-bg/hero/hero-base.webp` (grid + graphite waves, 40 KB; the script also copies it to `../hashgraphvc-local/fx-bg/hero/`). Candles, the two channel lines and the volume bars are left out (owner's requests, 2026-11-23). The wave texture still held dark ghost shapes where the bars stood, so `scripts/clean-hero-base.py` (Python 3 + numpy + opencv-python, only needed to re-render) fills every bar footprint from the surrounding texture, using the bars' own outline as the mask, and, because the artwork has only a dark strip below the old bars, stretches the lower waves smoothly down to the bottom edge (rows above artboard y 480 unchanged; the last row shows artboard y 860), so the waves fill the hero like the owner's reference (2026-11-24). CSS paints it on the hero's `::before` (`styles/fxlyf-enhancements.css`, block "Home hero background"): pinned to the bottom (`50% 100% / cover`), text-column shade on desktop, darker scrim at <=1024px, last 14px melt into the next section. The hero's own `__overlay` shading is switched off (the local site's flatten rule already did that).

Why: the first version ran the artwork live in a frame (SVG with ~290 texture-filled marks). Fair benchmark on this PC (fresh browser per run, real GPU, separate F process): before — idle freezes up to 2.2 s, scrolling 45-47 fps with frames up to 367 ms; after — idle steady 60 fps, scrolling ~52 fps, worst frame 117-133 ms. Remaining scroll hitches occur at the same spots with every animated layer blocked (page sections themselves).

Also: all WebGL backgrounds hold their last frame while the page scrolls and resume 160 ms after (`SCROLL_HOLD_MS` in `lib/fx-bg/engine.ts`), and the F scene does the same (`public/fx-scene-agent.js`, previously 30 fps while scrolling). On this PC neither showed a measurable difference; they only reduce GPU work during scrolling.

Verified: `tsc`, `eslint .` (now ignores `design/`), 69/69 unit tests, release build, content scan (0 blocked), links (78, 0 broken); captures of both sites at 1505x880 and 390x844.

## Looping animations paused when unseen; backgrounds wait for hydration (2026-11-23)

**Animation saver** (`lib/motion/animation-saver.ts`, mounted by `components/interactive/AnimationSaver.tsx` in `app/layout.tsx`; appended to the local `fx-bg/fx-bg.js` by `scripts/build-fx-bg-local.mjs`). The captured sections run looping CSS animations and 22 SVG SMIL animations (glowing dots with blur filters on the step arrows and around the hub). Browsers keep ticking these far off screen, and the SMIL ones re-lay out and repaint the whole page every frame. The saver pauses every looping animation (`iterations: Infinity`) and every SMIL `<svg>` while it is off screen (200px margin) or while the page is scrolling, and resumes them right after. Entrance animations and transitions are untouched; on screen, at rest, nothing changes visually.
Measured on the local home page (real GPU, separate F process, fresh browser per run): at rest on the hero 181 page repaints / 3 s → 2, main thread busy 18-26% → 10-11%; scrolling total frame lateness 2140-2695 ms → 1727-2322 ms. Still costly while on screen: the Steps section and the "Eight powerful" hub (~16-17% of GPU time while visible; the SVG blur glows are the biggest share — kept for the look). Not paused: the local site's market strip, moved by the captured Framer Motion bundle every frame (the rebuild's strip does not move).

**Hydration fix** (`components/backgrounds/FxBackgrounds.tsx`, same rule in the local director). Mounting a background into a section React had not finished hydrating caused React error #418 and a re-render of that section (background lost, 27 smoke/motion e2e failures across browsers). Backgrounds now start after load at an idle moment and mount only once the section and its last element carry React's `__reactFiber$` mark (fallback after 5 s, give up after 15 s). The webkit blog smoke test that still failed 1 in 12 passes 12/12.

## Home hero: live red/green candlestick chart (2026-11-24)

History: the owner first sent a lime/cyan "Candlestick Overlay" video (recreated, then rejected), then approved a position (reference image: flat and calm under the headline on the left, climbing behind the F to the top right), then sent `Red-Green-Candlestick-Chart.mov` (ProRes with alpha, 1920x1080, 20 s) and asked for that look in that position, "nice, suitable, trustable, premium", in "8K quality". The scene `candles` in `lib/fx-bg/engine.ts` is no video: it draws the chart live in WebGL.
- Look, measured from the video: flat green #31BF67 (rising) / red #ED4A50 (falling) candles, ~128 across, body 64% of the spacing, 1 px wicks, no glow; a thin grey live-price line over the right half and a dark slate price tag (`.fx-candles-tag`, CSS next to the hero block). A realistic walk: trending runs, quiet ranges, the odd big candle. Scrolls at 85% of the video's speed (115 px/s at 1920 wide); the newest candle forms at the right edge.
- Sharpness ("8K"): rendered at 2x the screen's pixels at least (3x on dense screens), every candle snapped to whole device pixels (whole-pixel size, whole-pixel edges) with exact pixel coverage in the shader, so edges stay razor-sharp at any size, also while moving.
- Position: trend line flat at 48.7% of the hero height until 30% across (swings 2.1% of the height: stays in the gap between headline and subtitle), climbing to 29% by 80% across (swings 11%); fades out above 10-18%, a little softer behind the text column. One-column layouts: low in the hero, behind the F.
- Cost: candle buffers rebuilt only when a new candle starts; per frame only the scroll offset, the live candle and the line (0.6-0.7 ms per frame incl. GPU, `?fxbg-debug`). Pauses off screen, holds while scrolling, still frame for reduced motion, CSS fallback without WebGL. Fair benchmark: at rest 60 fps / 0 janky frames with and without the chart; scrolling the same with and without; main thread at rest ~10-15 points busier.
Tuning: `GREEN` / `RED`, `CANDLES_ACROSS`, `SPEED`, `series()`, `geo()` (path, swings, fades).
Update (owner): candles a little bigger (96 across instead of 128, swings up to 12% of the height) and every candle with one clear wick line through the body, reaching well past it, 1.5 px wide, as in the video; the high end of the path lowered to 31.5% so it stays clear of the header.
Behaviour fix (owner: "candles are not working like the video"): the chart used to bend along a fixed path whose height and swing size changed across the screen, so every candle grew, shrank and slid up or down as it scrolled. An auto-scaling version still made the whole chart glide vertically whenever the price left the view. Now it works exactly like the video: a fixed price scale (the video's axis is fixed too) and prices that swing inside a fixed range (+-14 units, `RANGE`) filling the band, so candles only ever move sideways. Measured on captured frames 0.7 s apart over 8 s: 61-83 px left per step, vertical movement 0 px in every step. 72 candles across (bigger than the video's ~128); one-column layouts: 70-93%.
Left side (owner): as clear as the right — no dimming and no text-column shade over the candles (`.fx-bg--candles.fx-bg--stage::after` off on desktop); the hero headline and subtitle get a soft dark text-shadow halo so they stay readable where candles pass behind them.
Upward bias (owner): the chart starts low in the bottom-left corner and rises to the top right. The fixed price range is laid on a straight rising trend line (desktop: 86% of the hero height at the left edge to 22% at the right, +-13% around it; one-column: 90% to 71%, +-8%; made a little steeper at the owner's request), applied per candle in the vertex shader. Because the line is straight, every candle keeps its exact size and shape and glides at one constant speed (measured: 68-75 px left and 25-28 px down per 0.7 s, every step), like a camera following a rising market. The live-price line runs over the right 38% only. Readability where the chart passes the text column: the soft dark halo now also covers the stats row, and the hero's outline button ("Open a Free Demo Account") has a dark glass fill instead of being see-through.
Step-by-step build (owner, latest — replaces the scrolling and the tilted trend above): the chart is no longer shown all at once. Each cycle it builds one candle at a time (`STEP` 0.15 s, each forming as it appears: its body grows from the open to the close) from the bottom-left corner to the top right, holds the finished chart for `HOLD` 3.6 s while the last candle keeps ticking with the price tag, fades out over `FADE` 1.1 s, and builds again with a new market after `GAP` 0.45 s (about 15 s per cycle on desktop, ~66 candles). Candles never move once placed. Each candle opens at the previous close; the market climbs `RISE` 1 unit per candle on average with up runs of 3-8 candles, pullbacks of 2-5 and the odd big candle, and one fixed price scale per build puts its low at 93% of the hero height (bottom-left corner) and its high at 19% (top right); one-column layouts 95% to 70%. The tilt from the earlier version is gone: with it, candles were drawn a step above one another instead of opening where the last closed. Reduced motion: the finished chart, still. Cost: a handful of quads per frame; the placed candles are re-uploaded only when one is added.
Reload fix: the engine's clock starts at 12 s (other scenes open mid-motion), which put a fresh page straight into the chart's "finished" phase, so every reload flashed the completed chart before the build. The scene now counts from its own first frame (`startT`): every page load starts empty and builds from the bottom-left corner.
Adaptive frame rate (all scenes): when the browser's frames arrive late (a busy computer: e.g. 67-79% CPU from GoogleDriveFS during testing), every background draws at 30 fps until frames are on time again (60 fps). Verified with Chrome's 6x CPU slowdown: the chart steps down to ~30 fps.

## F logo: no more half-formed ("melted") F at load (2026-11-24)

Owner: the F sometimes appears glitched. Cause (reproduced in real Edge with WebGPU and a 4x CPU slowdown): the scene signalled "ready" (`compileEnd`) and the hero faded it in while the scene was still at the start of its particle sequence; it then jumps to the F ("outro" snap point) and the particles travel into the F shape, so for a moment the F looked melted/broken. On an idle machine that moment is too short to see; on a busy one (e.g. GoogleDriveFS) it is visible. Fix: the scene bundle (`public/_nuxt/CEHeSSSx.js`, also the local site's copy) now only fires a window event `fx-scene-compiled`; `public/fx-scene-agent.js` (same in the local site) posts `{fx:'ready'}` to the hero only once the scene sits at the F position and has drawn 36 frames over at least 0.7 s there (frames as well as time, so it holds on slow machines), with a 6 s fallback so the F can never stay hidden. Verified in Edge (WebGPU): 3 loads at 4x CPU slowdown + 1 normal, the first visible frame is a fully formed F every time; scrolling away and back keeps it intact. Backups: `*.bak-before-fsettle` next to the local files.
Faster (owner): the scene draws only ~30 fps with stalls while it warms up, so 36 frames took ~1.8 s; the gate is now 12 frames / 0.25 s, and the hero starts loading the F frame sooner after the page is ready (idle wait 600 -> 150 ms; `fxlyf-old-f-logo.js` and `components/interactive/FLogo.tsx`). Edge, normal CPU: F shown 5.0-6.4 s after navigation (before 6.6-7.8 s); at 4x CPU slowdown 8.7-10.7 s. First visible frame still a fully formed F in all 6 runs (3 normal, 3 slowed). The remaining time is the original scene loading and compiling its 3D assets (~3-4 s), which this page cannot shorten.
Faster still (owner): (1) the scene is held at the F ("outro") position from its first frame (`holdAtF` in `fx-scene-agent.js`), and the bundle's intro tween no longer resets the sequence to 0 for the F-only preview, so the particles are already in the F while the scene compiles hidden; the readiness gate is now 4 frames / 80 ms. (2) The hero creates the F frame right after hydration (no idle wait; `fxlyf-old-f-logo.js`, `FLogo.tsx`). A/B in Edge, alternating, cold browser each run: median page-start -> F shown 9.2 s before, 6.9 s after; first visible frame a fully formed F in 6/6 runs (3 normal, 3 at 4x CPU slowdown). Backups: `*.bak-before-ffaster2`.
F still picture (owner: "F logo faster" x3): the live F needs ~3 s (repeat visit) to ~7 s (cold) because the scene's 3D engine builds its shaders on the CPU; cutting its 300 ms settle pause brought back half-drawn first frames, so it was kept. Instead the hero now shows a still picture of the settled F (`public/fx-scene/poster.webp`, 59 KB, rendered by the scene itself on black and brightness-matched; local copy `hashgraphvc-local/fx-scene/poster.webp`) as `.fx-fstage::before` from the first paint, and the live F takes over once it has finished its entrance zoom (`fx-scene-agent.js`: 45 frames / 2.2 s at the F position, fallback 8 s) so the switch is seamless (same pose and size; checked desktop, phone and 4x CPU slowdown). Edge: F visible at 0.9-1.2 s after navigation (phone 1.1 s, 4x slower CPU 2.3 s) instead of 4-7 s. Reduced motion now shows the F as this still picture (it used to show nothing). Rebuild: shown only where the live F runs (`FLogo.tsx` adds `.has-poster` when `NEXT_PUBLIC_FX_SCENE=on`; `/fx-scene/` is blocked otherwise). Re-render the picture if the F scene changes.
Still picture removed (owner did not want a "fake F"): `poster.webp`, its CSS and `.has-poster` are gone; only the live F shows. Its readiness gate is now 36 frames / 1.2 s at the F position (fallback 7 s): with warm graphics caches the scene finishes compiling faster, and the earlier 4-frame gate showed the F half-formed again. Edge: F shown 3.6-4.7 s after navigation (4x slower CPU 5.3-5.5 s), fully formed on its first visible frame in 5/5 reloads. The scene itself keeps its 300 ms settle pause; it starts at the F position (holdAtF) and the hero creates it right after hydration.

## Hero background: ghosts removed, drawn fresh at 2x (2026-11-24)

Owner: dark "shadows" in the hero background. Cause: the artwork's textures still carried ghosts of its original candle chart (its README: "areas behind moving marks are reconstructed from neighboring pixels") — a green/orange smudged band across the grid texture, tinted smudges on the graphite slope, dark bar shapes along the bottom. `scripts/clean-hero-base.py` (run by `node scripts/build-hero-background.mjs`) now: draws the background colour and the grid fresh (line positions, spacing, brightness and top fade measured from the artwork's grid; anti-aliased, crisp), no longer using the grid texture; cleans the graphite waves (strongly tinted old-candle clusters inpainted; the faint band neutralised to the surface's own grey; pixels within 110 px of the lime light untouched, its glow is green on purpose); repairs the old bars; stretches the lower waves to the bottom; renders the waves at 2x (3310x1900, Lanczos + light sharpen). `hero-base.webp` 126 KB (was 40 KB at 1655x950). True 8K detail would need the artwork itself at 8K; upscaling further only enlarges the file.
Owner's own background (latest, replaces the cleaned artwork above): the owner sent a clean background image (black, graphite waves with a lime highlight, no grid, no chart ghosts; 1655x950) — kept as `design/fx-bg-hero/hero-source.webp` (not published). `node scripts/build-hero-background.mjs` now renders it at 2x (3310x1900, Lanczos + light sharpen, 176 KB) to `public/fx-bg/hero/hero-base.webp` and the local site; `scripts/clean-hero-base.py` was removed. The owner also pasted an "8K generator" (canvas code by another assistant); it is saved, unchanged, as `../FXLYF-Graphite-Background-8K.html` (S exports 7680x4320 PNG). Rendered at 8K in Edge it is clearly weaker than the owner's image (thin waves, moiré in the lime wave), so the site uses the image. True 8K needs the image itself at 8K: replace `hero-source.webp` and lower `SCALE`.

## Candle chart: real-market cycle, 17.5 s build (2026-11-24)

Owner: candles go left to right in ~17-18 s; the market rises, crashes, recovers slowly, rises and crashes again, like a
real market. `candles()` in `lib/fx-bg/engine.ts`: `BUILD_SECONDS = 17.5` (seconds per candle = 17.5 / candle count;
hold 3.6 s, fade 1.1 s, pause 0.45 s, cycle 22.65 s). `layout()` reserves the final rally first (max(3, 17% of candles)),
then fits rally -> crash -> slow recovery -> rally -> crash -> slow recovery (one group when there is less room).
`market()` plans each segment when it starts: crashes ~6% of the candles giving back 50-68% of the gain since the last
low (steep: ~1.9x the rally's speed; the chart's biggest candle is red in ~95% of desktop charts), heavy middle candles,
long lower wicks, a dead-cat bounce; recoveries small and choppy (~36% red, ~half the rally's speed) and always net up;
rallies with pullbacks and dojis, eased in after a recovery, no pullback in the first/last two candles, and never more
than 6 green candles in a row before a small red one. Each page load starts from a random market (`seedBase`).
Phones/tablets: the price band sits in the part of the hero visible without scrolling (74-96.5% of min(hero height,
innerHeight at cycle start)). Also: frame limiter tolerance (60 fps was drawing ~40), no wrapper fade-in for this scene,
reduced motion read live, price tag moves ~1-3% in a crash. Checked by independent multi-agent verification
(timing in Edge at 3 sizes: 17.50 s / 22.65 s; 2000-seed stress at n = 8-300; visual realism; code review), findings
fixed and re-verified.
Second verification round (independent realism judge + code reviewer, skeptics) confirmed the fixes on desktop and phone
and found: landscape tablets squashed into a thin band (narrow layout used width only) and the final rally sometimes not
reaching a new high. Fixed: landscape narrow screens get a taller band (64%-96.5% of the visible height) and more candles
(width / 20); the final rally is scaled to end above every earlier high (plus a last-candle safety), crashes are at least
1.6x the preceding rally's speed (capped so they never fall below the previous low), the number of crashes varies per
build on wide charts (one 15%, two 65%, three 20%), dojis no longer break the green-streak limit, no wick goes below the
start, the recovery correction is spread over the segment, and gauss() can no longer return NaN. 2000-seed stress at
n = 8-140: 100% valid, 100% end on the high, ~100% lowest at the start, biggest candle red ~96% on desktop, green
streaks <= 8.

## Candle chart: keeps running after the build (2026-11-24)

Owner: "candle chart is continue running". The build-hold-fade-rebuild cycle is gone. On page load the chart still
builds from the bottom-left corner to the top right in 17.5 s (`market()`, unchanged); from then on it keeps running:
it scrolls left at the same pace (one slot per candle, `dx / STEP` px/s, ~104 px/s on a 1505 px desktop) while each
new candle forms in the last slot before the price tag, which stays on. New candles come from `continuation()`: the
market turns from the build's high into a steep crash (down to 15-42% of the range, ~3 units a candle, at least 1.6x the
preceding rally's speed, dead-cat bounce when 5+ candles), a slow choppy recovery (~40% red, always net up), a rally
(to 62-97% of the range; sometimes a shallow dip and a second leg), then the next crash, forever. Everything stays
inside the first build's price range, so the vertical scale never changes and candles only move sideways; candle
sizes match the build's (rally ~1.0, crash ~3, recovery ~0.56 units). Narrow charts (smaller range) get shorter
recoveries and dips and rally tops kept a wick under the ceiling. Old candles are trimmed as they leave the left edge
(`first`), so memory and per-frame work stay flat however long the page is open; the engine clock excludes paused
time, so returning to the page continues where it stopped. Resizing to a different candle count builds again from
the corner; reduced motion shows the finished build, still (switching it while the chart runs is handled).
Simulation, 400 seeds x 3000 candles at n = 8-72: 0 invalid candles, no closes at the floor/ceiling for n >= 20,
crash every 12-25 candles, longest green run 6, biggest candle in view red in 98-100% of windows (n >= 20). Edge, 95 s
at 1505x880 / 1024x768 / 390x844: runs continuously, 16.7 ms frames, no errors.
Robustness (own review): the engine's clock now stays frozen while a background is stopped (off screen, hidden tab)
also for one-off frames such as a resize; before, resizing the window while the hero was scrolled away drew one frame
at the "live" time, the chart jumped ahead and dropped its old candles, and when the hero came back the clock went back
past them (blank chart, errors every frame). The chart also rebuilds if its clock ever runs back past its kept candles,
and after a long gap (computer asleep with the page open) it skips the candles that scrolled past unseen (made but not
kept; after 4000+ the market simply carries on from the last close). Checked by running the real scene code in Node
against a fake WebGL context (40 runs, 383,784 frames at 8 sizes: 10 min steady, 1 min / 30 h gaps, reduced-motion
switches, resizes, backward clock steps: no errors, quads within the buffer, forming candle always in its slot; without
the safety net the backward step throws, so the test catches it) and live in Edge (resize while scrolled away: clock
frozen, chart continues on return; 20 s main-thread freeze: continues, no errors).

## Reduced motion: no more React #418 / whole-page redraw on the home page (2026-11-24)

Found while checking the chart: with "reduce motion" on, the captured home page (local site) threw React #418 and
redrew the whole page after load (1,471 elements). Cause: its "24/7 AI-Powered Trading" laptop section reads
framer-motion's `useReducedMotion()` during the first render and leaves out the glare layer, while the server HTML
includes it. Fixed on the local site with a hydration-safe hook in a renamed chunk (details and rollback:
`hashgraphvc-local/FXLYF-PERFORMANCE-NOTES.md`, "Reduced motion: home page no longer redrawn after load"). This rebuild
was not affected (`PoweredTrading.tsx` is a server component; every reduced-motion check runs in an effect or a
handler). Guard added: `tests/e2e/smoke.spec.ts` "reduced motion" hydrates the key pages with reduced motion and fails
on any page error (passes in Chromium, Firefox and WebKit).

## Metals hero: precious-metals backdrop (2026-11-24)

Owner request: the Metals page hero (`/metals`) gets a premium animated background in "8K quality": glossy bars in
front of dark metal panels with a warm golden glow, a reflective floor and faint candles. Source:
`fxlyf-metals-background.zip` (one 1654x951 PNG + a CSS light-sweep sample), kept as
`design/fx-bg-metals/metals-source.png` (not published). Metals only: Indices, Commodities, Crypto and Stock keep the
`chart` market floor.

- **Picture:** `node scripts/build-metals-background.mjs` renders `public/fx-bg/metals/metals-bg.webp` (2x, 3308x1902,
  Lanczos + light sharpen, 83 KB) and `metals-bg-1x.webp` (1654x951, 22 KB); `srcset` picks the 2x one on high-density
  and wide screens. True 8K needs an 8K source (replace the PNG, keep `SCALE`).
- **Where:** `components/backgrounds/MetalsHeroBackdrop.tsx` (default export = backdrop, first child of the hero;
  `MetalsBarsSheen` = layer over the bars inside the artwork column), styles in `styles/fx-metals-hero.css`, both
  placed in `components/sections/BlockSection.tsx`. The hero carries `data-fx-bg-skip`, which `hostsFor()` in
  `FxBackgrounds.tsx` honours, so no WebGL scene is mounted there. The existing bars picture, floating tags and text
  are unchanged.
- **Animation** (only `transform`/`opacity`: runs on the GPU compositor, no repaints, no WebGL, no canvas):
  light sweep across the panels (12 s), shimmer along the candles (9 s), slow warm glow pulse on the panels and the
  floor (7 s), sweep across the bars (8 s), six star glints on the bar edges (7.5 s, staggered), the three price tags
  float 7 px (6-7 s, `translate`, hover styles unaffected). A sweep is a brightened copy of the picture seen
  through a soft-edged moving window while the copy moves the other way, so only what is already bright lights up.
- **Tuning:** positions are in the picture's own coordinates (% of 1654x951) inside `.fx-metals-bg__stage`, which is
  drawn like `object-fit: cover`, right-aligned. Speeds/strength: the `animation` lines and `filter: brightness()` per
  band; glint spots: `GLINTS` (% of the 1100x653 bars picture).
- **Safeguards:** decorative (`aria-hidden`, no pointer events); every `fx-metals-*` animation pauses when the hero
  is off screen or the tab is hidden (component, plus `animation-saver` while scrolling); the component re-aligns
  each sweep's copy to its track every 0.5 s while running (the saver pauses elements one by one). Each moving element
  is a full-width track, never the narrow window itself, because the saver would otherwise freeze a window that
  starts outside the visible crop (phones). Reduced motion: no animation, one still frame. Picture missing: CSS-painted
  panels and warm light show instead. Phones (<= 768 px): darker scrim behind the text, no candle shimmer. Print: hidden.
- **Content gate:** no new text or numbers; the stats row stays inside `Withheld` (A7/B2).

Verified: `tsc`, `eslint .`, 69/69 unit tests, release build, content scan; Playwright (Chromium, real GPU) at
1600x920, 1440x900 @2x and 390x844 @3x: picture and overlays aligned (2x picture chosen on @2x), each sweep checked
at fixed animation times, all animations running on phone, paused after scrolling away, no animations under reduced
motion, fallback with the picture blocked, no console errors from these files. Seen but not caused by this work: in
`next dev` with reduced motion, a React hydration warning about `data-reveal` attributes (`--fx-delay`,
`data-shown`) also on the untouched `/indices` page.

## Candle chart: never pauses, varied market, recovers from GPU resets (2026-11-24)

Owner's spec: left to right in ~17-18 s; rise, correction with several red candles, gradual recovery, repeated with
strong rises and bearish corrections alternating; natural fluctuation; starts by itself and never stops, pauses,
freezes or ends while the site is open. Checked point by point; three gaps closed:
- Never pauses: the scene is `live` (see `Scene` in `lib/fx-bg/engine.ts`). Its clock is real time since it started,
  so while the hero is scrolled away or the tab is hidden the market carries on (nothing is drawn then, no cost) and
  it has moved on when seen again (it skips the unseen candles: made but not kept). It is also no longer held while
  the page scrolls (the other backgrounds still are). Measured in Edge: 45 different prices during 3 s of scrolling
  (before: 1, frozen); frame times while scrolling unchanged (3 runs each, alternating: normal CPU 0.3 vs 0 frames
  over 34 ms per run, 4x slower CPU 1.7 vs 2.0, worst 50 vs 83 ms).
- Never ends: a lost WebGL context (GPU reset, driver update, waking from sleep) used to replace the chart with the CSS
  fallback until reload. Now the engine waits for the browser to give the context back, rebuilds the scene's GPU
  resources and carries on where it was (the scene keeps its state); the fallback shows only after 4 s without it,
  and goes away again if the context comes back later. Scenes' `init()` no longer adds page elements twice. Edge:
  lost 1 s: back at once, 1 price tag, running; lost 6 s: fallback after 4 s, then back and running.
- More natural (`continuation()`): rallies are gentle (small candles, more pullbacks), normal or strong (big green
  candles, few pullbacks); corrections are a sharp sell-off (62%) or a slower slide with small bounces (38%); a top
  sometimes chops sideways before it turns; no more than 6 candles in a row of either colour outside a sharp
  sell-off; recoveries are re-drawn (not shifted) so they stay ~40% red. Two bugs found by the simulation and fixed
  before release: a slide's step could blow up when its weights summed near zero (price shot to the ceiling/floor),
  and a rally drawn as almost only dojis stretched its few green candles. Simulation, 400 seeds x 3000 candles at
  n = 8-72: 0 invalid, 0 closes at the floor/ceiling (n >= 20), rally candle size p10-p90 0.81-1.61 on desktop,
  one-way runs of 10+ about once per 18,000 candles. Real scene code in Node against a fake WebGL context: 50 runs,
  ~3 M frames incl. 6 h runs (no memory growth) and context restores: no problems.
Also (review by the production-readiness session): `FxBackgrounds.tsx` keeps the idle-callback id and its timeout
fallback apart; the engine restores the host's inline `position`, follows reduced-motion changes for the pointer
parallax, and holds backgrounds only for the page's own scroll (not inner boxes); `lib/motion/animation-saver.ts`
likewise ignores inner scroll boxes, and re-scans at most 300 ms after the first DOM change. That last one fixed a
real bug: the chart's price tag changed the DOM every frame, which postponed the saver's re-scan forever on the home
page, so looping animations that appeared after the first scan were never paused (the tag now updates its text node
in place). `.gitignore`: `*.bak-before-*` (local backups next to edited files).

## Metals hero: also on the local reference site (2026-11-24)

Owner: "http://127.0.0.1:4173/metals: I cannot see any background" (the first version was only in this rebuild).
Same look and layers on the local site, added like the Forex hero:
- `hashgraphvc-local/fx-bg/metals/`: `metals-bg.webp` / `metals-bg-1x.webp` (written by
  `node scripts/build-metals-background.mjs`, which now writes both sites), `metals-hero.css` (generated from
  `styles/fx-metals-hero.css` plus a header: the still picture on the hero's `::before` so it shows before any script,
  the live floor chart and the captured lime glows hidden on this hero, `html` + `!important` to outrank
  `fxlyf-perf.css`), `metals-hero.js` (adds the animated layers and the bar sweep/glints once React has hydrated the
  hero; same pause/re-align logic as the rebuild component).
- Linked from `metals/index.html` (backup `metals/index.html.bak-before-metals-bg`).
- In-app navigation (Markets menu -> Metals) does not load a page's own `<link>`/`<script>`, so
  `hashgraphvc-local/fxlyf-site.js` (loaded on every page; backup `fxlyf-site.js.bak-before-metals-loader`) got a small
  loader: when the Metals hero appears it adds `metals-hero.css` and `metals-hero.js` once; `metals-hero.js` re-attaches
  whenever a new Metals hero appears. The CSS is scoped with `:has(img[src*="/metals-img"])`, because Indices,
  Commodities, Crypto and Stock reuse the same hero class and the stylesheet stays loaded after navigating away.
  Other pages can add a row to `PAGES` in that loader (the Forex hero has the same gap today).
- The rebuild also hides the captured lime glows on the Metals hero now (they tinted the gold scene green).

Verified with Playwright (Chromium, real GPU) on 127.0.0.1:4173: direct load at 1655x950, 1440x900 @2x and 390x844
@3x (2x picture chosen, bar overlay exactly over the bars picture, all animations running, live chart hidden only
here, console clean); reduced motion: still picture, no animations; Forex -> menu -> Metals, Metals -> Indices
(Indices keeps its chart, no metals picture), Indices -> Metals: background and animations each time, no errors.

## Indices hero: emerald market backdrop with travelling light (2026-11-24)

Owner request: the Indices page hero (`/indices`) gets a premium animated background in "8K quality", matching the
owner's screenshot: dark green hero, glass globe with a lime rising arrow and three glass ticker cards on the right,
thin glowing price lines, flowing floor waves and light particles, filling the whole first screen (no black band at
the bottom). Source: `fxlyf-indices-background-8k.zip` (the 1672x941 original, a 7680x4320 Lanczos upscale of it, a
Pillow upscale script and a CSS/preview sample; read, not run). The original is kept as
`design/fx-bg-indices/indices-source.png` (not published). The 8K PNG adds no detail over the original, so it is not
used; the sharpness comes from the light being drawn live at the screen's own pixel density. Indices only:
Commodities, Crypto and Stock are unaffected.

- **Build:** `node scripts/build-indices-background.mjs` writes to `public/fx-bg/indices/` and
  `../hashgraphvc-local/fx-bg/indices/`: `indices-bg.webp` (2x, 3344x1882, 187 KB) and `indices-bg-1x.webp`
  (1672x941, 60 KB) picked by `srcset`; the page's globe picture split into `indices-globe.webp` +
  `indices-card-1..3.webp` (1536x1024 each, transparent elsewhere; the globe ends at x 910, the cards start at 940,
  with clear gaps between them); `indices-arrow-mask.png` (where the lime arrow and the rim's lime glints are). For the
  local site it also generates `indices-scene.js` (TypeScript transpile of `lib/fx-bg/indices-scene.ts`) and
  `indices-hero.css` (`styles/fx-indices-hero.css` with `.fx-indices-hero` rewritten to the Indices-only selector).
  Both sites therefore run the same code. Edit the rebuild's files and re-run the script; never edit the generated
  local files.
- **Where (rebuild):** `components/backgrounds/IndicesHeroBackdrop.tsx` (server-rendered picture + canvas, first child
  of the hero) placed in `components/sections/IndicesBlock.tsx`; the hero gets `fx-indices-hero` and
  `data-fx-bg-skip` (no WebGL `chart` floor here). Drawing and layers: `lib/fx-bg/indices-scene.ts`. Styles:
  `styles/fx-indices-hero.css`.
- **Where (local site, 127.0.0.1:4173/indices):** `fx-bg/indices/indices-hero.css` + `indices-hero.js` (small
  hand-written loader: waits for React hydration, then mounts the scene) linked in `indices/index.html` (backup
  `.bak-before-indices-bg`). The section's `::before` paints the still picture at once. The live `.fx-bg` floor chart
  is hidden there. A row in `fxlyf-site.js` `PAGES` (backup `.bak-before-indices-loader`) loads both files after
  in-app navigation. Everything is scoped with `:has(img[src*="/indices_3d"])`, because the other market pages share
  the hero class.
- **Animation:**
  - *Canvas* (`mountIndicesScene`): lime light comets travel along the picture's two price lines (traced from the
    picture every 6 px, so the tail follows the zigzag), mint comets along eight floor waves (Catmull-Rom curves
    through the floor's light points), about 58 particles drifting and twinkling along the waves, and 20 faint motes
    rising in the fog (34/10 on phones). Additive blending, deterministic seed. The canvas covers only the lit part of
    the picture, uses the picture's framing (cover, right-aligned, vertically centred), and is drawn at the device
    pixel ratio up to 2x (max 8 MP).
  - *Globe and cards* (`mountIndicesArt`, CSS): once the split layers are decoded, they replace the page's picture.
    The original `<img>` stays (layout, alt text) at opacity 0. Each layer gets the original's own drop shadow and
    glow, so there are no seams.
  - *Motion:* the whole composition floats 9 px (7.5 s); each card bobs on its own (6.2/7/6.6 s); a soft lime-green
    glow breathes behind the globe (8 s); the arrow brightens and fades (6 s); an energy spark runs up the arrow from
    tail to head (5.2 s, a full-size track so the animation saver never strands it); six grid nodes on the globe
    twinkle (6.5 s).
  - *Not added:* no white light sweep (the owner had one removed on Forex).
- **Full first screen:** the hero is `min-height: 100vh / 100svh` with its content centred (flex column); the
  picture covers it to the bottom edge, with a thin fade into the next section.
- **Safeguards:** decorative (`aria-hidden`, no pointer events).
  - *Pausing:* the canvas stops off screen and in hidden tabs (IntersectionObserver + `visibilitychange`); its clock
    only advances while running, so nothing jumps. `watchIndicesAnimations` pauses every `fx-idx-*` CSS animation
    the same way, on top of `animation-saver`.
  - *Reduced motion:* one still canvas frame, no CSS animation.
  - *Fallbacks:* if the backdrop is missing, a CSS-painted emerald fog shows. If the split layers fail, the original
    globe picture stays.
  - *Phones (<= 768 px):* darker scrim behind the text. Print: hidden.
  - *Content gate:* no new text or numbers. The stats row stays inside `Withheld`.
- **Tuning:** comet speeds, tails and strength are in the `comets` list; particle counts are in `build()`; the floor
  waves are in `FLOOR` (picture coordinates, 1672x941); the CSS timings are in `styles/fx-indices-hero.css`. The
  arrow spark path uses % of the globe picture (`@keyframes fx-idx-energy`).

Verified: `tsc`, `eslint` (0 errors), 69/69 unit tests, release build (`NEXT_DIST_DIR=.next-indices-check`), content
scan of that build (release gate passed), Playwright (Chromium, real GPU):
- *Sizes:* 1672x941 @1x and @2x, 390x844 @3x. Hero exactly one screen tall, light on the lines, cards floating, no
  console errors.
- *Reduced motion:* still frame.
- *Local site, in-app navigation:* Metals -> Indices -> Metals -> Indices through the menu, each page showing only
  its own background.
- *Smoothness:* 60 fps with no long frames on an idle machine (@2x). With other software loading the CPU (Google
  Drive sync, 25-75%), Indices ran level with the Metals page in back-to-back runs, after the canvas was trimmed.

## Stock hero: trading-floor backdrop with floating emblems (2026-11-24)

Owner: "set up this background on the stock page", 8K quality, premium but subtle animation. Input:
`fxlyf-stock-background-8k.zip` (dark trading floor, glass panels with blue candlesticks, reflective floor; 1672x941
original + a 7680x4320 Lanczos upscale) -> `design/fx-bg-stock/` (`stock-source.png`, `stock-8k.png`, the zip's
README and `generate-8k.py`, plus `stock-art-source.png` = the page's own emblem picture `stock_3d_transparent.png`).
The emblems, the "GLOBAL CFD MARKETS" card and the glass tickers in the owner's reference screenshot are the page's
existing picture and cards on top of this backdrop.

`node scripts/build-stock-background.mjs` (`--skip-bg` keeps the slow-to-encode backdrop files) writes
`public/fx-bg/stock/` and `../hashgraphvc-local/fx-bg/stock/`:
- backdrop `stock-bg-{960,1672,2560,3344,5120,7680}.{avif,webp}` from the 8K file (AVIF 24 KB ... 253 KB). The
  `<picture>` srcset/sizes give phones 2560 at most (`(max-width: 768px) 820px`), a 1440 laptop 1672, 1920@2x 5120;
  only 8K-class screens load 7680. The 8K source has no more detail than the original, so 2x/4K files look the same.
- light masks `stock-candles.webp` (2x), `stock-panels.webp`, `stock-floor.webp`: where light may show.
- the emblem picture split into `stock-art-base.webp` (card + currency symbols) and one cut-out per emblem (Apple,
  NVIDIA, Microsoft, Amazon coin, Amazon logo, Tesla coin, Tesla T) with the page's drop shadows baked in (no CSS
  filter work while they move). Where an emblem lies in front of the card only its own pixels (by colour) are cut and
  the card underneath is filled in from its surroundings. Boxes -> `lib/fx-bg/stock-art-data.ts` (+ a .js copy for
  the local site). `stock-arrow.webp` = the neon arrow only.

Rebuild: `components/backgrounds/StockHeroBackdrop.tsx` (`StockHeroBackdrop`, `StockEmblems`, `StockQuote`) +
`styles/fx-stock-hero.css`, wired in `components/sections/StockBlock.tsx` (backup `.bak-before-stock-bg`): hero gets
`.fx-stock-hero` + `data-fx-bg-skip` (no shared `chart` floor scene; `FX_BACKGROUND_RULES` comment updated, now only
crypto uses it), the hero picture's src is the base layer (same alt/size), emblem layers are server-rendered next to
it, and the AAPL/NVDA tag values are `StockQuote` (first render = the printed text, so no hydration mismatch).
Motion (transform/opacity only): slow camera drift, a light pulse along the blue candles, a light sweep over the glass
panels, shimmering floor reflections (two drifting stripe sets through the floor mask), blue motes, pointer parallax
(fine pointers only); each emblem floats on its own path (emblems touching the card move least, so no seams) and leans
with the pointer at its own depth; the green arrow's neon breathes and an energy spark runs up it; the glass tags
float and their prices tick within +-0.35 % of the printed value with a short green/red flash. That ticking is
decorative (there is no market data feed) - if the business prefers fixed values, drop `StockQuote`.
Paused off screen / hidden tab (component + AnimationSaver), reduced motion = still picture and fixed values.
A light veil behind the text column keeps the copy readable where the candles reach under it (stronger <= 1024 px).

Local site: `hashgraphvc-local/fx-bg/stock/stock-hero.css` (header: still picture on the hero `::before` via
`:has(img[src*="/stock_3d"])`, floor chart and lime glows hidden, `html` + `!important`; then a copy of
`styles/fx-stock-hero.css`) and `stock-hero.js` (same layers after React has hydrated the hero; quote ticking only
changes text nodes). Linked from `stock/index.html` (backup `.bak-before-stock-bg`); a row in the `fxlyf-site.js`
page loader covers in-app navigation (backup `.bak-before-stock-loader`). `fx-bg.js` regenerated (unchanged).

Verified in Edge (Playwright `channel: 'msedge'`, real GPU): local and rebuild at 1440x900, 1920x1080 (@2x on the
rebuild), 1024x768, 390x844 @3x: layers present, 39-41 animations running, no console/hydration errors, no
horizontal scroll; rebuild 0 frames over 25 ms in 5 s at every width. Locally (CPU ~60 % busy with background load)
the new hero had 20-31 slow frames per 5 s vs 52-71 for the old hero with the floor chart, measured alternately.
Reduced motion: 0 animations, printed values. Metals -> Stock -> Indices -> Stock navigation on both sites: the
layers attach on Stock only. tsc, eslint, vitest (69), `npm run build`, `npm run build:original`, e2e a11y/motion/
smoke (36 passed, 1 skipped as before) and routes/release (243 passed, includes /stock at 7 widths) all pass.
Nothing committed or deployed.

## Stock hero: missing parts restored after the owner's comparison (2026-11-24)

Owner (with the reference screenshot): "some part is missing in stock parts". Compared at the same width (1672):
- "AMAZON" and "TESLA" were cut off: the page's emblem picture fades to transparent at its edges. The build script now
  repairs the picture before splitting it: "AMAZON" is shown again (its colours are intact under the fade; the first
  "AM" is found by its light-blue colour, smoothed and given the same navy glow), and the mostly missing last letter
  of "TESLA" is redrawn as a silver 3D "Λ" (SVG, same size/slant/depth as "TESL").
- No green reflection on the floor: new `stock-art-reflect.webp` (the card + emblems flipped and smeared into vertical
  streaks, greener, fading out), shown under the card with a slow shimmer (`.stk-art__reflect`). The hero now has
  `clip-path: inset(0)` because the reflection got past `overflow: hidden` on phones; it is also shorter <= 768 px.
- A soft green light breathes around the card (`imgWrapper::before`, behind the picture).
- The two lower glass tags sit lower (>= 769 px) so they no longer cover the AMAZON / TESLA lettering.
- The text-column veil is a little lighter (closer to the reference). Gotcha found: sharp applies only the LAST
  `resize()` of one pipeline - chain through `toBuffer()` for multi-step resizes.
Re-verified on both sites (Edge; 1672, 1920@2x, 1024, 390@3x; reduced motion): 0 slow frames on the rebuild, no
console errors; tsc, eslint, vitest, both builds, e2e a11y/motion/smoke/release (76 passed, 1 skipped as before) and
routes (203 passed). Nothing committed or deployed.

## Stock hero: floor lights = soft light streaks, not a mirror image (2026-11-24)

Owner (cropped reference of the floor under the card, arrows on the green lights): the mirrored, smeared copy of the
card looked wrong ("now you are destroying the stock page"); only the soft green lights were wanted.
`stock-art-reflect.webp` is now drawn procedurally by the build script: 10 soft vertical light streaks under the card
(lime / green in the middle, blue-white under Amazon and Tesla), fading in just under the lettering and dying away
down the floor, with faint tile banding; no shapes from the card. Same element and shimmer as before. Only this image
changed (no CSS/markup change), so both builds stay valid; checked on both sites at 1672 and 390, no errors,
0 slow frames on the rebuild.

Second pass (owner: "that is not coming correct"): compared side by side with the reference at 1672. The lights were
too high (right under the card), too soft and too short. Now 7 streaks placed from the reference (lime at picture
x 388 and 649, blue at 60 / 523 / 902, faint green/teal at 293 / 764), fading in below the two lower glass tags,
brightest in the middle of the floor, gone by ~76 % of the layer; crisper sides (cubic falloff), two tile seams and a
faint grain. Phones: the layer is 36 % tall (was 24 %) so the streaks are not squashed. The phone height is a CSS
change: the rebuild needs `npm run build` / `npm run build:original` again to pick it up (pending: the PC was
overloaded at the time).

## Stock hero: nothing follows the mouse any more (2026-11-25)

Owner (relayed by the Indices session): "mouse arrow based background is change the location" - no hero background
may move with the mouse. Removed from the Stock hero on both sites: the pointer parallax of the backdrop (the
`.stk__par` wrapper is gone, the stage sits directly in `.stk`) and of the emblems (`--px`/`--py`/`--d` and the
`.stk-art__e` transform); `EMBLEM_MOTION` has no depth values. Files: `components/backgrounds/StockHeroBackdrop.tsx`,
`styles/fx-stock-hero.css`, `hashgraphvc-local/fx-bg/stock/stock-hero.js` + `.css` (backups
`*.bak-before-no-pointer`). Timed motion stays (camera drift, light pulses, floor lights, emblem float, the page's own
framer float of the picture and tags). Checked on the local site in Edge: after sweeping the mouse over the hero no
inline transform or custom property is set by our code, the hero and its descendants have no mouse/pointer listeners
and no React mouse/pointer handlers; the page's own float moves the same with the mouse held still (timer-based).

Final verification after this change (2026-11-25; the PC was low on memory, so everything ran one at a time):
`npm run build` and `npm run build:original` pass (the original build once died of out-of-memory, then passed on
retry); tsc, eslint and vitest (69/69) clean. Rebuild in Edge (`channel: 'msedge'`, real GPU): 1440x900 (1672 AVIF),
1920x1080 @2x (5120 AVIF), 1024x768 (1672 AVIF), 390x844 @3x (2560 AVIF): no console or hydration errors, no horizontal
scroll, 0-2 frames over 25 ms in 5 s; reduced motion: 0 animations, printed values; no React mouse/pointer handlers
and the emblems only move with the page's timed float (`fx-float-a`) with the mouse untouched. e2e a11y/motion/smoke
(E2E_PORT=3200 ... --workers=2): 36 passed, 1 skipped (the existing Chrome-only F-logo skip). Nothing committed or
deployed.

Audit fixes (independent local-vs-rebuild sync audit; each finding confirmed by 2 of 3 skeptics):
- The arrow's neon pulse and spark use `mix-blend-mode: screen` inside `.stk-art`, which is its own blend group. The
  local site had the base card picture inside that group, the rebuild did not, so the glow only brightened the card's
  arrow locally. Now both sites put `img.stk-art__base` inside `.stk-art` (rule moved from the local header into
  `styles/fx-stock-hero.css`); the page's own picture stays for layout/alt text and is hidden while the layer is there
  (`:has(> .stk-art)`), restored for print.
- Local tick flash lit the % pill as well (the flash sits on the whole value box there): `.stk-q > [class*="__up"]
  { text-shadow: none }`.
- Local tick flashed red when the walk was held at its +-0.35 % bound (value unchanged): now no flash, as in the
  rebuild. The local backdrop img also got `fetchPriority = 'high'` like the rebuild.
Not changed (nits): local observers/listeners are not torn down after in-app navigation away (they go idle); the local
generated fx-bg.js still creates the shared floor scene on /stock and the Stock CSS hides it (the rebuild skips it).
Re-checked after the fixes: both builds pass; rebuild in Edge at 1440 / 1920@2x / 1024 / 390@3x: 0 frames over 25 ms,
no console or hydration errors; reduced motion still; local site unchanged in look, no errors; e2e a11y/motion/smoke
36 passed, 1 skipped.

Full audit (2026-11-25; workflow wf_d312f129-1ab: 5 read-only auditors for requirements, rebuild code, local code,
build+assets and sync, every finding attacked by 1-3 skeptics, then a completeness critic; 41 agents). Requirements
R1-R3, R5-R8, R12-R15, R17, R18 found done from the files; the runtime ones (R4, R9-R11, R16) re-checked here. Fixed
(backups `*.bak-before-audit2`):
- Light sweeps froze for good: AnimationSaver pauses an infinite animation whose element is outside its clipped box
  and only resumes it when it comes back, so the narrow `.stk__band` stopped once it had slid out. The band is now a
  strip 3x as wide as its box (light in the middle, same path), always overlapping it; Edge now shows 43/43 Stock
  animations running at 1440 (was 41).
- Build script: the card in-fill under emblems was broken (a 1-band sharp blur returns 3 bands; colours were also
  premultiplied twice). Now one channel at a time with extractChannel(0) and a length check; the card under the
  Microsoft / Amazon emblems is filled cleanly. Baked emblem shadows are drawn only where the base is transparent
  (they no longer darken the card, e.g. the NVIDIA shadow on "GLOBAL CFD MARKETS").
- Rebuild page `<img>` is the complete picture again (`stock_3d_transparent.png.webp`, as on the local site), hidden on
  screen while the layer is there: print shows the emblems (checked with print media on both sites).
- R16 at other widths: measured card-vs-lettering overlap from 360 to 1672 px; the stamp-duty tag covered TESLA at
  570-680 and 1025-1150 px. New offsets for 1025-1200 and <=768; now 0 overlap at every measured width.
- `sizes` for <=768 px is `180vh` (the stacked hero's stage is ~1.8x the screen height wide): a 390@3x phone gets the
  5120 AVIF (~160 KB) instead of an upscaled 2560.
- Ticking follows reduced-motion changes live (printed value comes back), both sites.
- Local: the flash colour now shows (the page's own card colour rules were more specific); the backdrop img joins its
  `<picture>` before getting a source (no extra WebP download); the first-paint `::before` picture stops painting once
  the layer is in; one visit's observers, listeners and timers are torn down when in-app navigation removes the hero;
  layers arriving after decode get the current pause state.
- Removed the stale debug PNGs from design/fx-bg-stock.
Left as is (nits / by design): the captured imgWrapper float also moves the floor-light layer a little; the local
generated fx-bg.js still creates the hidden floor scene on /stock; the hero's min-height 100svh (same as the other
market heroes); `--skip-bg` assumes the backdrop files already exist.
Final checks: tsc, eslint, both builds pass; rebuild in Edge 1440 / 1920@2x (5120) / 1024 / 390@3x (5120): 0 frames
over 25 ms, no console or hydration errors, reduced motion still; local 1440 the same; Metals -> Stock -> Indices ->
Stock navigation clean; e2e a11y/motion/smoke 36 passed, 1 skipped; routes + release filtered to /stock 8 passed.
Nothing committed or deployed.

## Indices hero: glitches fixed, more motion (2026-11-24, later)

The owner reported glitches. Analysed frame by frame (Playwright frame bursts at 1x/2x, full-resolution crops):
- **Light beside the lines:** on the price lines the light ran beside the real line (a doubled-line look). The first
  trace fell back to straight guesses where detection was weak. The lines are now traced pixel by pixel by a tracker
  that follows the bright core (the lower line on its yellow content, so it no longer jumps onto a green floor wave),
  every 3 px.
- **Floor light crossing real lines:** the floor light followed hand-placed curves that cut across the picture's real
  streaks. The floor streaks are now traced from their own light points and smoothed with a cubic fit. Only stretches
  where a real line exists are kept: 13 streaks (`FLOOR`).
- **Beaded tails:** comet tails were drawn as overlapping additive pieces, leaving bright beads at every joint. Each
  tail is now ONE path along the line, stroked twice (glow, core) with a fading gradient.
- **Content jump at load:** vertical centring made the whole text block jump about 10 px during hydration. The hero
  keeps `min-height: 100svh` (no bottom band) but is top-aligned again, as captured.
- **Blank frame on resize:** resizing cleared the canvas and left it blank until the next frame. The canvas now
  redraws at once, and only reallocates when its size really changes.
- **Card shadow seams:** clip-path copies of the globe picture showed seams. Replaced by pre-split layers, as
  described above.

Added motion:
- Each price-line peak flashes with a small four-point star as the light passes.
- Live-price beacons (glow + spreading rings) sit at the right end of both price lines.
- Flat rings ripple over the floor from the light under the globe (3 rings, 7.5 s).
- Soft bokeh lights drift slowly in the fog (7, 4 on phones).
- A tilted orbit ring circles the globe with a satellite light (16 s). The ring is a real ellipse; the satellite
  rides a squashed, spinning plane and is counter-rotated so it stays round. It is dim on the far side and bright
  on the near side.
- Each ticker card has a "live" pulse ring on its arrow icon, floating with the card.

All of it is still paused off screen and in hidden tabs, and still under reduced motion (the satellite rests on the
near side).

Verified again: `tsc`, `eslint` (clean), 69/69 unit tests, release build, content scan (release gate passed).
Playwright on the local site and the release build: 60 fps at 1x and 2x and on a 390x844 @3x phone, with no console
errors. Back-to-back runs with the Metals page measured the same, at about 30% background CPU load.

## Forex hero: glitches fixed, more motion (2026-11-25)

The owner reported glitches on the Forex hero as well. Found by freezing every animation at chosen times
(`document.getAnimations()`), drawing the routes in debug colours over the map, a take-over comparison (still picture
vs animated layer) and 60 fps CDP screencasts with per-block frame diffs:

- **The route pulses never travelled.** The shared keyframes animated `stroke-dashoffset` from `var(--len)` to
  `calc(var(--len) - 100)`, which Chrome does not interpolate. Each pulse sat as a dot at the route start for half the
  trip, then jumped to the end. Now there is one keyframe set per comet part with plain numbers (`fxf-route-16`, `-10`,
  `-5`). Measured: the core's offset now runs 1.5 → −24.9 → −71.5 at 0.8 / 2 / 3.5 s.
- **The map jumped when the animated layer took over** (local site). The layer box was `inset: -2%` (1739x979 on a
  1672x941 hero), so the map moved about 20 px and grew 4% against the still `::before` picture. It is now exactly
  the hero's box. The pointer parallax scales just enough to cover the edge it opens (`forexParallax`), and the added
  light fades in over 1.2 s instead of appearing at once.
- **Flashes out of step with their pulses; the route chain breaking after scrolling.** `animation-saver` pauses
  elements one by one, which separated a route's landing flash from its pulse. `watchForexAnimations` now re-aligns
  each group to its leader every 0.5 s and pauses the hero off screen and in hidden tabs. The groups are routes +
  flashes, candle wave + chart comet, and links + their pulses + arrival rings.
- **Same problem on the Indices orbit:** its satellite is counter-rotated against the spinning arm, and if their
  clocks differed it turned into a tilted streak. `watchIndicesAnimations` now re-aligns the satellite to the arm.

Added motion (`lib/fx-bg/forex-extras.ts` + `styles/fx-forex-extras.css`, both sites):
- **Candle light wave:** the artwork's 73 candle bodies (detected on the picture: colour contrast, runs 3-9 px wide,
  red and green told apart) light up left to right over 3 s every 8 s. A comet rides the chart's price line in step,
  and the newest candle breathes ("live").
- **New trade links:** Seattle-New York, New York-London, New York-Sao Paulo and Mexico City-Buenos Aires each draw
  themselves, carry a light, ping the arriving city and retract (12 s cycle, staggered). They are placed only where
  the currency artwork leaves the map visible; the first set through the Middle East and Asia ran behind it.
- **Data streams:** fine dots flow along the artwork's own five routes.

Where: `components/backgrounds/ForexHeroBackground.tsx` calls `mountForexExtras`, `watchForexAnimations` and
`forexParallax` after hydration (the SSR markup is unchanged). Locally, `fx-bg/forex/forex-hero.js` imports the
generated `forex-extras.js` and links `forex-extras.css`. Regenerate both with `node scripts/build-forex-extras.mjs`.
Backups: `*.bak-before-forex-glitch`. Reduced motion: still frame (static streams, no links, no wave).

Verified: `tsc`, `eslint` (clean), 69/69 unit tests, release build, content scan (release gate passed). Playwright
on both sites: 60 fps at 1x, 2x and 390x844 @3x; screencast with no frame gaps and no block jumps; no console errors;
the still picture matches the animated layer at take-over; Forex -> Indices -> Forex through the menu, each with its
own background mounted once.

## No background follows the mouse any more (2026-11-25)

Owner: the background must not change position when the mouse moves.
- **Forex:** the pointer parallax was removed on both sites (`forexParallax` deleted from `lib/fx-bg/forex-extras.ts`;
  the calls were removed from `ForexHeroBackground.tsx` and the local `forex-hero.js`). The layer stays exactly on the
  hero's box.
- **All WebGL scenes** (`lib/fx-bg/engine.ts`: globe, aurora, grid, market floor, ...; used on Company, Contact,
  Partners, Blog, Account Types, legal pages, the closing call-to-action and Crypto): `FOLLOW_POINTER = false`, so
  the camera stays centred. The local `fx-bg.js` was regenerated with `node scripts/build-fx-bg-local.mjs`; the diff is
  only these lines. Backups: `*.bak-before-no-pointer`.
- **Commodities:** its parallax was removed by the Commodities session. **Stock:** the Stock session was asked to
  remove its own parallax.
- **Still moving, on purpose:** these are time-based, not driven by the mouse. The Forex page's currency artwork has
  its original slow float (up to about 18 px and ±1.2°, the same with the mouse still or moving). The background has
  a slow drift. The home page's 3D F logo (a foreground object) still reacts to the mouse.

Verified (local site and release build): with every animation frozen, moving the mouse corner to corner leaves the
Forex hero pixel-identical (release build: diff 0). No script registers a window mouse listener on /company,
/contact or /account-type. `tsc`, `eslint`, 69/69 tests, release build, and the content scan all pass.

## Metals hero: glitches fixed, light sweeps replaced, more motion (2026-11-25)

The owner reported glitches on the Metals hero and asked for more animation. Analysed like Forex: a 12 s CDP
screencast with per-block frame diffs, a take-over comparison (still picture vs animated layer), and freeze frames
(every animation paused at chosen times via `document.getAnimations()`).

Found:
- **Dark band at the bottom of the first screen.** The hero was 914 px tall in a 941 px window. It is now
  `min-height: 100vh / 100svh` (block layout: the content stays put, the extra height is background only).
- **The three light sweeps** (panels, floor candles, bars) were the glitches. Each was a brightened copy of the
  picture behind a moving soft window: a hard vertical band edge was visible on the GOLD bar, the sweep switched off
  abruptly (a 45-grey-level jump between two frames), and they caused 17 dropped-frame gaps (>50 ms) in 12 s. They
  are also light sweeping across the background, which the owner had removed on Forex. All three were removed (CSS,
  component, local loader), together with the track/copy re-sync they needed.
- The take-over on the local site was already clean (the still `::before` picture and the animated stage match).

Added (`lib/fx-bg/metals-extras.ts` + `styles/fx-metals-extras.css`, both sites, inside `.fx-metals-bg__stage`: an
SVG in the artwork's own coordinates, 1654x951, `preserveAspectRatio="none"` over the picture's box):
- **Bevel lights:** the 16 bevel edges between the metal panels (detected on the picture: long vertical runs of local
  contrast) each catch the light in turn. A soft vertical glow brightens and fades in place, 7.5 s cycle, staggered;
  brighter edges get a stronger glow.
- **Sparks:** a small light runs down five of the lit edges into the floor and pings (a flat ring) where it lands
  (9 s cycle, staggered).
- **Gold candle wave:** the 41 faint candles of the floor chart (detected on the picture) light up in gold one after
  another, with a comet riding the chart's price line in step (0.2-3.6 s of an 8 s cycle); the newest candle
  breathes ("live"). `syncMetalsGroups` keeps the wave and the comet together (the animation saver pauses elements
  one by one).
- **Gold dust:** 22 warm motes rise slowly through the light.
Kept: the warm glow pulses on the panels and the floor, the star glints on the bars, the floating price tags.

Where: `MetalsHeroBackdrop.tsx` mounts the extras after hydration (server markup is just the picture + glows). The
local loader `fx-bg/metals/metals-hero.js` imports the generated `metals-extras.js` and links `metals-extras.css`.
`node scripts/build-metals-extras.mjs` now generates ALL the local Metals copies: `metals-extras.js/.css` and
`metals-hero.css` (= `styles/fx-metals-hero.css` scoped to the Metals hero, after the local header). Never edit the
local copies by hand. Backups: `*.bak-before-metals-glitch`.

Follow-ups from an independent review of the release build:
- **Spark landing:** the ping was a thin stroked ring that read as a UI outline. It is now a soft feathered pool of
  light (radial gradient `fxm-ping`).
- **Timer leak:** on the local site, `syncMetalsGroups` kept its timer after in-app navigation, so every visit to
  Metals added one more. The timer now stops when its hero is gone. Checked: the count stays at 1 after Indices ->
  Metals -> Indices -> Metals.
- **Price tag overlap, release build only (not changed, not caused by this work):** the "INSTANT STP EXECUTION" price
  tag sits over the PALLADIUM label. The content gate hides the stats row, which moves the artwork column up about
  45 px. The local site is not affected.

Also on 2026-11-25: between 00:54 and 01:03 the Forex CSS fixes were overwritten by another session's edit. That
session wrote `styles/fxlyf-enhancements.css` back from a stale copy, and the local `forex-hero.css` was replaced by
its backup. Both were re-applied (backup of the state before: `fxlyf-enhancements.css.bak-before-forex-reapply`).

Verified (local site and release build `NEXT_DIST_DIR=.next-indices-check`):
- **Checks:** `tsc`, `eslint` (clean), 69/69 unit tests, release build, content scan (release gate passed).
- **Metals:**
  - 12 s screencast with 0 frame gaps (17 before) and a biggest block jump of 1.5 (45 before).
  - Hero 941/941; take-over seamless; freeze frames show bevel lights on the real edges, a spark on a lit edge, and
    the candle wave and comet on the chart.
  - Phone: hero fills the screen, no horizontal overflow. Reduced motion: 0 animations.
  - All 103 animations pause when scrolled away or the tab is hidden, and resume.
  - Menu navigation mounts the motion once per visit; no console errors.
- **Indices and Forex:** canvas animating, orbit and cards present, route lights travel (offset 1.5 -> -24.9 ->
  -71.5), layer box = hero, no mouse movement.
- **Scoping:** no Metals layers on Commodities, Crypto or Stock.

## Indices hero: globe + ticker cards a little bigger (2026-11-25)

Owner (screenshot of /indices with the globe and the three ticker cards marked): "make little big this mark part".
The page's picture (split into globe + card layers by lib/fx-bg/indices-scene.ts, which follows the picture's box with
a ResizeObserver) is about 15 % larger wherever the layout has room, via max-width rules for the Indices hero at the end
of `styles/fx-indices-hero.css` (column / picture): 730 / 700 (>1600), 610 / 610 (<=1600), 500 / 480 (<=1200), 430
(<=1024), 540 / 500 (<=768), 100 % on phones <=568 (unchanged). `!important` because the captured rules use 3-4 class
selectors. The local `fx-bg/indices/indices-hero.css` was regenerated with `node scripts/build-indices-background.mjs`
(backups `*.bak-before-bigger-globe`). Source picture is 1536x1024, so 700 CSS px stays sharp at 2x.
Checked in Edge on both sites (1535 = the owner's window, 1920, 1280, 1100, 1024, 390@3x): layers exactly on the
picture, no console errors, no horizontal scroll; at 1280 the heading wraps to three lines (as in the owner's own
screenshot). Both builds pass; e2e a11y/motion/smoke 36 passed / 1 skipped; routes + release filtered to /indices 8
passed. Nothing committed or deployed.

## Commodities hero: glitches found in the browser, up to 8K, more animation (2026-11-25)

Owner: "background animation coming glitch ... analyze the animation in browser ... add more animation ... 8K, right
now not coming into 8K". Analysed in Edge (Playwright, real GPU): per-animation play states over time, frame bursts and
a CDP screencast with frame-to-frame difference spikes located on a grid.
- **Glitch: effects freezing for good (local site).** The local `fx-bg/fx-bg.js` still carried the OLD per-element
  animation saver: it paused an infinite animation when its own element left the clipped hero and only resumed it when
  that element came back, which a paused element never does. After 30 s on a 390 px phone only 1/5 comets, 0/3 meteors,
  0/2 pulse rings, 4/12 glints and 7/22 embers were still running (1/5 comets frozen on desktop too). The rebuild's
  `lib/motion/animation-saver.ts` already judges visibility per section (changed 14:47 by another session), but the
  local copy had not been regenerated: `node scripts/build-fx-bg-local.mjs` (backup
  `fx-bg.js.bak-before-saver-groups`; engine.ts was unchanged since the previous build). After: all loops running at
  30 s on the phone, on both sites. (This also helps every other local page.)
- **Wasted download (local):** the page preloaded the 2x picture for every screen >= 1025 px while 1x screens then used
  the 1x file ("preloaded but not used" console warning). The preload now matches the first-paint `::before`
  (`imagesrcset` 1x / 2x), and the `::before` stops painting once the animated layer covers it.
- The frame-difference spikes were the page's own picture float (barrel + cards) plus recorder frame gaps, not pops.
- **8K:** `scripts/build-commodities-background.mjs` now also writes `com-bg-{960,1672,2560,3344,5120,7680}.{avif,webp}`
  from the owner's 8K PNG (AVIF 16 KB ... 225 KB; `--skip-bg` keeps them). The animated layer uses a `<picture>` with
  srcset/sizes on both sites (local: img joins the picture before it gets a source): 1440@1x -> 1672, owner's
  1535@1.25 -> 2560, 1920@2x -> 5120, 390@3x -> 5120, 8K screens -> 7680 (was: at most the 3344 file). The 8K source is
  a Lanczos upscale of a 1672 px original, so beyond ~2x the gain is crispness from the sharpened resample.
- **More animation** (both sites, transform/opacity only, none under reduced motion): 18 stars twinkling in the dark
  sky at the top right; a water-like shimmer on the glowing copper plain (two stripe sets, each moving exactly one
  period per loop: seamless); a soft light passing over the dune ridges (a 3x-wide strip that always overlaps its box).
  Seeded values are drawn after the existing ones, so earlier layers are unchanged.
Files: components/backgrounds/CommoditiesHeroBackground.tsx, styles/fx-commodities-hero.css, the build script; local
fx-bg/commodities/commodities-hero.js/.css, commodities/index.html, fx-bg/fx-bg.js (backups `*.bak-before-more-anim`,
`*.bak-before-8k`).
Verified in Edge on the rebuild: 1440 (96/96 loops running), 1920@2x, 1024, 390@3x after 30 s (93/93): no console or
hydration errors; 60 fps (median 16.7 ms, 0 frames over 25 ms); reduced motion: no animations. Local the same.

## Forex hero: one canvas instead of the SVG layer, real 8K picture (2026-11-25, later)

Owner: "again in the background animation coming glitch ... some parts make mistakes ... the background must come in
8K; right now it is not 8K". Watched in Edge (Playwright `channel: 'msedge'`, `--enable-gpu --ignore-gpu-blocklist
--use-angle=d3d11`) at 1920, 1440@2x, 1024 and 390@3x: rAF pacing, CDP screencast with per-block frame diffs, debug
overlays of the animated parts on the artwork, reloads.

Glitches found:
- **Stutter (the main one).** The animated layer was a full-hero SVG with ~200 CSS-animated elements
  (`stroke-dashoffset`, SVG transforms). Edge re-rasterises that whole SVG every frame: 27-34 fps, 40-53 frames over
  50 ms in 10 s at 1920, 1440@2x and 1024. A/B in the same page: SVG hidden 58 fps; SVG animations paused still 44 fps.
- **Candle light wave hit the wrong places.** Only 73 of the chart's ~105 candles were known; the light skipped the
  rest, some boxes sat beside the candles, and the price-line comet cut straight across 44 px gaps (a white zig-zag
  over empty chart).
- **Rings popping.** The 14 beacon rings restarted every 3.6 s at 75 % opacity (keyframe 0 %), so each one popped in.
- **Separate clocks.** Each part ran on its own CSS clock; the animation saver paused them one by one, so a 0.5 s
  re-sync timer had to pull them back together.
- **Soft picture.** The only file was a 2x Lanczos upscale of the 1654 px source (3308x1902): soft at 1:1 on 2x
  laptops, upscaled again on phones (1.57 device px per image px at 390@3x; the phone slice was 1902 px tall for a
  2979 px tall hero) and on 4K / 5K screens.
- No console or hydration errors before or after.

Fix:
- **One canvas** (`lib/fx-bg/forex-canvas.ts`, `mountForexCanvas`): one clock drives everything, so nothing drifts
  apart; every loop fades to zero before it restarts; the clock advances at most 50 ms per frame (hitches never make
  anything jump); drawn at the screen's pixel density (canvas capped at 12 MP); paused off screen and in hidden tabs;
  one still frame under `prefers-reduced-motion`. The slow drift (same transform as the old keyframes) is applied by
  the same clock to the picture and the drawing, and starts at exactly 0, so the hand-over from the still picture
  cannot shift. Glow stays a CSS opacity layer. No pointer parallax.
- **Measured artwork data** (`lib/fx-bg/forex-art-data.ts`, generated): all 105 candles (body, wick, colour) and the
  90 brightest map dots. The chart comet follows a smoothed line through every candle.
- **8K picture** (`scripts/build-forex-background.mjs`, ~3 min): the source is split into background + features.
  ~11 000 map dots are found (local maxima of the detail layer, not on the arcs, not part of a glow), measured
  (sub-pixel centre, colour, total light) and redrawn as round dots with the same light; candles are redrawn with
  hard edges; the rest (glow, haze, grid, arcs, flares) is Lanczos-upscaled with those features removed. 7680x4416
  master; scaled back to 1654 it matches the source at 34.8 dB PSNR. Files: `forex-bg-1920/-3840/-7680.avif + .webp`
  (78 / 214 / 400 KB AVIF), phone slices `forex-bg-portrait(-narrow).avif` 2944 px tall (167 / 144 KB). The old
  `forex-bg-portrait.webp` is not used (renamed `.bak-before-forex-8k`); `forex-bg.webp` is now the 3840 WebP.
- **Responsive choice** (`FOREX_TIERS`, the same media queries in the rebuild's `<picture>`, the local `::before`
  `image-set()` and the local `<picture>`, so the still picture and the layer use one file): phones <=430 / <=540 px
  get the slices, high-DPI or >2000 px screens get 3840, only screens over ~3600 device px get 7680, everything else
  1920. Measured: 1.0 device px per image px at 1920@1x and 390@3x (was 0.58 and 1.57).

More motion (all on the canvas, faint, kept away from the hero's text, picture and cards):
- **Live candle** forming right of the last candle (7 s, ticks up or down with its wick), a dashed **price line**
  fading out to the left, and its **price tag** next to it;
- **Currency tags** with ticking prices and a flash on each tick (USD/CAD at New York, USD/JPY at Tokyo, AUD/USD at
  Sydney). Each takes one of four places around its city that is clear of the text and the 3D picture (chosen on
  layout, so it never hops) and is hidden where none fits (e.g. all three at 1440x900, Tokyo at 1920);
- **Floating currency symbols** ($ € £ ¥) rising slowly from the chart into the map (max 14 % opacity, 20 % of that
  behind the text);
- Kept, redrawn: route comets in their 9 s chain with landing flashes, beacons (rings now fade in), twinkling dots
  (90 instead of 40), data streams, the four self-drawing city links, the candle light wave (all candles), dust.

Files: rebuild `lib/fx-bg/forex-canvas.ts`, `lib/fx-bg/forex-art-data.ts` (generated),
`components/backgrounds/ForexHeroBackground.tsx`, the Forex block at the end of `styles/fxlyf-enhancements.css`,
`scripts/build-forex-background.mjs`, `scripts/build-forex-extras.mjs` (now copies forex-canvas + forex-art-data to the
local site). Removed: `lib/fx-bg/forex-extras.ts`, `styles/fx-forex-extras.css` (backups `*.bak-before-forex-8k`).
Local: `fx-bg/forex/forex-hero.js`, `forex-hero.css`, generated `forex-canvas.js` + `forex-art-data.js`, the new
pictures, `forex/index.html` (preload now the 1920 AVIF / phone slice by media query); `forex-extras.js/.css` renamed
`.bak-before-forex-8k`. Regenerate: `node scripts/build-forex-background.mjs` then `node scripts/build-forex-extras.mjs`.

Verified in Edge on the local site: 60 fps, median 16.7 ms, 0 frames over 25 ms at 1920, 1024 and 390@3x (1440@2x:
1 frame over 50 ms in 10 s); no console errors; canvas draws 60/s on screen, 0 off screen, resumes when scrolled
back; reduced motion: one still frame, no drift, no loop; no frame-diff spike when the layer takes over from the
still picture.


## Metals hero: 8K remaster, one canvas instead of the SVG layer, more motion (2026-11-25, later)

Owner: "again in the background animation coming glitch ... some parts make mistakes ... the background must come in
8K; right now it is not 8K". Analysed in Edge (Playwright `channel: 'msedge'`, `--enable-gpu --ignore-gpu-blocklist
--use-angle=d3d11 --site-per-process`) at 1920x1080, 1440x900 @2x, 1024x768 and 390x844 @3x on 127.0.0.1:4173:
20 s CDP screencast with frame diffs, rAF pacing, a trace of main-thread cost per layer (each layer hidden in turn),
and zoomed stills.

Found:
- **Stutter:** the SVG layer of the previous round (`lib/fx-bg/metals-extras.ts`, ~100 CSS-animated SVG elements:
  opacity, stroke-dashoffset) was re-rasterised on the main thread every frame. Trace at 1440x900 @2x: ~420 ms of
  main-thread work per second with it, ~220 without (page baseline with everything paused: ~175). With other load
  on the PC the page fell to 30 fps (p50 33 ms).
- **Gold candles off the candles:** the overlay rectangles came from a detection on the blurry 1654 px picture; several
  sat half above/below the real bodies, wicks never lit, one candle was split in two.
- **Comet:** drawn as a white straight segment that cut across the chart (read as a drawing error).
- **Soft picture:** the shipped picture was the 1654x951 source upscaled x2 (3308) with a light sharpen; 1x screens got
  the 1654 file stretched to 1920 px. The source itself has smeared, swirly texture and blurry 1 px candles.
- Not changed (captured layout, not part of the background): the "INSTANT STP EXECUTION" tag overlaps the PALLADIUM
  label at 1440-1920.

Done:
- **8K remaster** - `python scripts/remaster-metals-8k.py` (numpy + OpenCV, ~1 min) rebuilds the artwork at
  7680x4416 (the art's own 1654:951 aspect): candles detected and painted out; panels cleaned into vertical brushed
  metal (vertical blur only on the panels, so bevel edges keep their shape); Lanczos upscale in float; bevel edges
  re-sharpened at 8K (horizontal unsharp mask clipped to the local range: no halos); real 8K brushed-metal grain where
  the panels are lit; the 50 candles redrawn anti-aliased at 8K (bodies + ~1 px wicks). Master:
  `design/fx-bg-metals/metals-8k.png` (16-bit, 78 MB, gitignored - regenerate). The script also writes
  `lib/fx-bg/metals-geometry.ts` (candle + bevel geometry), shared by the picture and the animation.
- **Responsive files** - `node scripts/build-metals-background.mjs` writes to both sites (`public/fx-bg/metals/`,
  `hashgraphvc-local/fx-bg/metals/`): `metals-8k-{1920,2560,3840,5120,7680}.avif/.webp` (AVIF 10-bit 4:4:4, no banding:
  15 / 23 / 38 / 55 / 101 KB; WebP fallback 26-210 KB) and phone slices `metals-8k-m-{720,1440,2160}` (right part of
  the art from x = 960, the only part a phone hero shows; 11-57 KB). `styles/fx-metals-hero.css` sets `--fxm-img`, an
  `image-set()` with `type()` per viewport tier (<= 768 phone slice 1x/2x/3x; <= 1920: 1920/2560/3840/5120 at
  1/1.3/2/2.6x; > 1920 and > 2560 step up; the 7680 file only for > 3840 px wide, or 2560+ wide at ~2x). The same
  variable paints the rebuild's stage and the local site's still `::before`, so a screen downloads exactly one file.
  Measured: 1920@1 -> 1920 AVIF 16 KB; 1440@2 -> 3840 AVIF 38 KB; 390@3 -> phone 2160 AVIF 57 KB. The old
  `metals-bg*.webp` were deleted.
- **One canvas** - `lib/fx-bg/metals-canvas.ts` (same approach as the Forex hero): one clock (max 50 ms per frame, so
  hitches never make it jump), every effect fades to zero before it repeats, drawn at real pixel density (<= 2x,
  <= 12 MP), additive gold light, ~0.4 ms of script per frame. Layers: warm light breathing on the panels and floor;
  bevel edges catching the light in turn, each lit edge with a highlight gliding slowly along it and a soft
  reflection on the floor; sparks running down an edge (short trail) into a pool of light, with the reflection rising
  to meet them; four-point star glints on lit edges (one every ~1.7 s); a gold light wave along the floor chart
  drawn on exactly the candles' bodies and wicks, with a soft glow riding the price line; a live candle forming at the
  chart's tip (gold up / silver down, 7 s per candle, fades at the close) with a dashed last-price line and a pulsing
  dot; fine gold motes rising and a few large soft bokeh discs. On phones the layer is calmer and nothing sparkles
  behind the text. No light sweeps across the background (owner's earlier wish). No ticking prices: the hero's price
  tags keep their captured values (made-up live quotes would be new numbers on the page; content gate).
- Kept: star glints on the bars and the floating price tags (compositor-only CSS, paused off screen / hidden tab).
- Removed: `lib/fx-bg/metals-extras.ts`, `styles/fx-metals-extras.css` and their local copies; the CSS glow divs.
- **Local site:** `node scripts/build-metals-extras.mjs` now generates `metals-canvas.js`, `metals-geometry.js` and
  `metals-hero.css`; the hand-written loader `fx-bg/metals/metals-hero.js` adds the stage box + canvas + bar glints
  after hydration and stops the canvas when in-app navigation removes the hero. `metals/index.html` lost its preload
  of the old pictures. Backups: `*.bak-before-metals-8k`.

Verified:
- Edge, local site (127.0.0.1:4173): 60 fps at 1920, 1440 @2x, 1024 and 390 @3x (steady state, p95 16.8 ms); trace at
  1440 @2x: hero main-thread cost ~100 ms/s (was ~240); no console errors; no horizontal scroll; reduced motion = still
  picture, canvas hidden, 0 animations; in-app Forex -> Metals -> Indices -> Metals mounts the layer once per visit,
  no loop left running (rAF rate drops to the page baseline when scrolled away); zoomed stills show the gold wave
  exactly on the candle bodies and wicks.
- Edge, release build (`next start`): 60 fps at the same four sizes, correct picture per size, reduced motion OK.
- `tsc --noEmit`, `eslint .`, `vitest run` (69/69), `npm run build`, `npm run build:original`; e2e a11y/motion/smoke:
  33 passed / 1 skipped / 3 failed on /forex (a chunk returned 500 / text/plain - most likely `.next` changed under the server in another
  session during the run); the 3 /forex tests re-run alone: 3 passed. Nothing committed or deployed.
Final check (2026-11-26), both sites, Edge, 15-25 s screencasts after fresh loads: 60 fps, 0 frames over 25 ms at
1920, 1440@2x and 390@3x; at 1024 a few slow frames occur only during the page's own load work in the first seconds
(an A/B after the page settles: 60 fps, 0-1 frames over 25 ms with the canvas on or hidden); no frame-diff spikes, no
console or hydration errors, no horizontal scroll. Picture chosen: 1920 AVIF at 1920@1x and 1024, 3840 AVIF at
1440@2x, narrow slice at 390@3x. `tsc`, `eslint .`, 69/69 unit tests, `npm run build`, `npm run build:original`;
e2e a11y/motion/smoke 36 passed / 1 skipped. Nothing committed or deployed.


## Metals hero: candle animation at page start fixed (2026-11-26)

Owner: "in starting part coming some animation problems in candle". Recorded the first 10-14 s after navigation in
Edge (CDP screencast, every frame) and rAF pacing from the moment the canvas mounts.

Found and fixed (`lib/fx-bg/metals-canvas.ts`, local copy regenerated with `node scripts/build-metals-extras.mjs`;
backups `*.bak-before-metals-start`):
- **The first wave stuttered:** the canvas mounted while the page was still loading (frames 170-830 ms apart for
  about 1 s), so the gold wave crawled and jumped. The layer now waits, invisible with its clock stopped, until
  10 frames in a row arrive smoothly (4 s at most), then fades in over 1.2 s.
- **The first wave started half way along the chart:** the clock started at 2.4 s. It now starts at 0, and the
  first wave begins at the chart's left end 0.8 s into the fade-in.
- **The live candle vanished and re-appeared every 7 s** (each "candle" faded out at its close). It now ticks
  continuously around its open (a smooth price walk), and its wicks follow the recent high / low, so it never pops.
- **The live candle flipped gold <-> silver in one frame** when the price crossed the open. The colour now blends
  over +-1.5 px. It was also much brighter than the faint candles beside it (it looked detached): now drawn at
  their strength (body 0.3, glow 0.06-0.14, dashed line 0.45).
- Checked again, no change needed: sparks, glints and motes start from a clean phase under the fade-in; the
  resize redraw no longer paints a full-strength frame before the start.

Verified: Edge on the local site, screencast of the first 14 s at 1440x900 (canvas starts in a calm period, first
wave runs from the chart's left end smoothly, tip candle continuous with blended colour); 60 fps steady at 1440 @2x;
390 @3x and reduced motion OK; menu navigation Forex -> Metals -> Indices -> Metals: one layer per visit, nothing
left running, no errors. `tsc`, `eslint .`, `vitest` 69/69, `npm run build`, `npm run build:original`, e2e
a11y/motion/smoke 36 passed / 1 skipped. Nothing committed or deployed.

## Company hero: the owner's faceted-graphite artwork, 8K, canvas animation (2026-11-26)

Owner (screenshot of /company with the new background + `fxlyf-company-background-8k.zip`): set this background up on
the Company page in 8K quality with premium animation. The zip's "8K" PNG (7680x4320) is a plain Lanczos upscale of its
1672x941 `source.png`, so every edge is a ~5 px blur at 8K.

Picture (`scripts/build-company-background.mjs`, source kept as `design/fx-bg-company/company-source.png`):
- Lanczos to 7680x4322, sharpened at 8K scale;
- the artwork's lit edges were measured on the picture (ridge pixels, RANSAC + least-squares lines; the top-right edge
  is two lines with a kink at the corner) and get a thin crisp light core redrawn at 8K on top of their own glow;
- a fine stone grain (two octaves of value noise, 1-3 px at 8K) on the graphite only, scaled by the surface's own
  brightness and texture, so the dark side under the text stays clean;
- scaled back to 1672 it matches the source at 47.2 dB PSNR. Files `company-bg-1920/-3840/-7680.avif + .webp` and
  `company-bg-portrait.avif` (right-hand slice, 2944 px tall, phones); the same `*_TIERS` media queries as Forex pick
  one per screen (8K only above ~3600 device px). AVIF encoding of the 8K file failed once for lack of memory: the
  script now frees its buffers first, encodes the largest file first and retries at lower effort.

Animation (`lib/fx-bg/company-canvas.ts`, one canvas, same rules as the Forex canvas: one clock, loops fade to zero
before restarting, max 50 ms of clock per frame, paused off screen / hidden tab, still frame under reduced motion):
- light runners: a bright head with a long emerald tail runs each lit edge in turn (12 s cycle), the edge stays lit
  behind it and fades; a star flare at the top-right corner where the cycle starts; glints flash along the edges;
- the lit edges breathe; emerald haze drifts inside the green plane (clipped to the facet; each haze texture fades
  to a round edge — square-edged textures showed straight light bands, found and fixed in the first check);
- the wet floor's green reflections shimmer, and each runner is mirrored on the floor as a soft streak;
- emerald motes float up through the light (quieter behind the text); a slow drift (picture and light together);
  a breathing CSS glow. No pointer parallax.

Page changes: the hero's WebGL globe rule is removed from `FX_BACKGROUND_RULES` (local `fx-bg.js` regenerated: the
diff is only that rule), the captured hero's own glow blobs and grid overlay are hidden (the owner's design shows the
artwork only), and the hero fills the window (min-height 100svh; content unchanged), as in the owner's screenshot.
Files: rebuild `components/backgrounds/CompanyHeroBackground.tsx` (first child of the section in
`components/sections/CompanyHero.tsx`), `styles/fx-company-hero.css`, `lib/fx-bg/company-canvas.ts`,
`scripts/build-company-background.mjs`, `scripts/build-company-extras.mjs`; local `fx-bg/company/` (company-hero.css,
company-hero.js, generated company-canvas.js, pictures), `company/index.html` (stylesheet, script, preload),
`fxlyf-site.js` (Company row for in-app navigation). Backups `*.bak-before-company-bg`.
Regenerate: `node scripts/build-company-background.mjs` (heavy, run alone) then `node scripts/build-company-extras.mjs`.

## Contact hero: the owner's glow artwork, up to 8K, living aurora (2026-11-26)

Owner: the Contact page with the background from `fxlyf-contact-background-8k.zip` (graphite with a deep-blue glow at
the top right and a jade glow at the bottom right; a 1672x941 original + a 7680x4320 Lanczos upscale), "8K quality and
high-quality animation", layout as in their screenshot (unchanged page layout and form card).
- `node scripts/build-contact-background.mjs` (`--skip-bg` keeps the backdrop files) writes `public/fx-bg/contact/` and
  `../hashgraphvc-local/fx-bg/contact/`: `contact-bg-{960,1672,2560,3344,5120,7680}.{avif,webp}` from the 8K PNG (the
  soft blur compresses to 3 KB ... 127 KB AVIF; AVIF is 10-bit where the encoder manages it, with 8-bit fallbacks: the
  AV1 encoder failed on odd heights at 10-bit and on 7680 px when memory was short), `contact-blue.webp` and
  `contact-jade.webp` (each glow cut out by colour, half size), `contact-glow-mask.webp` (both glows, alpha) and
  `contact-grain.png` (a 192 px noise tile).
- Banding: the artwork is very dark (channels up to ~157) and smooth, so 8-bit steps would show on big sharp screens.
  sharp keeps 8-bit precision through resize here (a 16-bit pipeline gave no extra levels), so instead a fine static
  grain over the backdrop (opacity .038, outside the drifting stage) breaks the steps up on screen.
- Motion (`components/backgrounds/ContactHeroBackground.tsx`, a server component with seeded values, no client JS;
  `styles/fx-contact-hero.css`): a living aurora (the blue and jade glow layers drift and breathe, 23 s / 31 s), aurora
  curtains (two ray sets drifting through the glows only, each by exactly one stripe period per loop), 14 soft bokeh
  lights in the glows, a slow camera drift. Transform/opacity only; none under reduced motion; paused off screen and
  while scrolling by AnimationSaver (per section); nothing follows the mouse.
- `components/sections/ContactHero.tsx` (backup `.bak-before-contact-bg`): `.fx-contact-hero` + `data-fx-bg-skip`
  (no shared globe scene; `FX_BACKGROUND_RULES` text updated, backup `.bak-before-contact-bg`); the captured lime glow
  blobs are hidden on this hero; min-height 100svh like the other heroes.
- Local: `fx-bg/contact/contact-hero.css` (header: first-paint `::before` picture, globe + lime glows hidden, `::before`
  off once the layer is in; then a copy of `styles/fx-contact-hero.css`) and `contact-hero.js` (same layers and seeded
  values after React has hydrated the hero); linked from `contact/index.html` with a matching AVIF preload (backup
  `.bak-before-contact-bg`); a row in the `fxlyf-site.js` loader for in-app navigation (backup
  `.bak-before-contact-loader`).


## Account Types hero: owner's ribbon artwork at 8K, one animated canvas (2026-11-26)

Owner: sent `fxlyf-account-types-background-8k.zip` (graphite ribbons with gold rims, warm light, a reflective floor;
a 1670x941 `source.png`, a mock-up of the page and a plain Lanczos "8K" upscale) and asked for it on /account-type
"with 8K quality and high-quality animation ... premium". It replaces the WebGL `aurora` scene on this hero.

- **8K remaster** - `python scripts/remaster-account-8k.py` (source kept as `design/fx-bg-account/account-source.png`):
  Lanczos upscale to 7680x4327 in float; edges re-sharpened at 8K (unsharp mask clipped to the local min/max, weighted
  by edge strength: crisp gold rims, no halos, flat areas untouched); real brushed-metal grain running ALONG the
  ribbons (streak direction follows the rims, steep near the floor, shallow at the right; relative to the light; not
  on the floor). 16-bit master `design/fx-bg-account/account-8k.png` (139 MB, gitignored - regenerate). The script
  also traces the three gold rims (ridge tracker from the right edge down to the floor), the six light spots and the
  four floor reflections into `lib/fx-bg/account-geometry.ts`.
- **Files** - `node scripts/build-account-background.mjs [names...]` writes both sites (`public/fx-bg/account/`,
  `hashgraphvc-local/fx-bg/account/`): `account-8k-{1920,2560,3840,5120,7680}` AVIF 10-bit (30 / 50 / 85 / 130 /
  257 KB; 4:2:0 for 5120 and 7680 - 4:4:4 ran out of memory on this PC) + WebP fallback, and phone slices
  `account-8k-m-{720,1440,2160}` (art from x = 620; 12-78 KB). `styles/fx-account-hero.css` picks the file with
  `--fxa-img` (`image-set()` + `type()`, per viewport tier; 8K only for > 3840 px wide or 2560+ at ~2x). Measured:
  1671@1 and 1024@1 -> 1920 AVIF 31 KB; 1440@2 -> 3840 AVIF 85 KB; 390@3 -> phone 2160 AVIF 78 KB.
- **Layout** - desktop: like `background-size: cover`, right-aligned, as in the owner's mock-up. Phones (<= 768 px):
  the hero is ~1140 px tall, so the art sits in the lower 60 % (behind the coin, floor at the bottom) and fades out
  softly above: the text stays on plain dark ground (filling the whole hero ran the gold rims through the
  paragraph). CSS variables `--fxa-ratio/-hf/-ax/-ay` = constants in `lib/fx-bg/account-canvas.ts`.
- **Animation** - `lib/fx-bg/account-canvas.ts` (one canvas, same rules as Metals / Forex: one clock, max 50 ms per
  frame, starts after 10 calm frames at clock 0 with a 1.2 s fade-in, every effect fades out before it repeats,
  real pixel density <= 2x, paused off screen / hidden tab, not started under reduced motion, nothing follows the
  mouse): light pulses gliding along the three gold rims from the floor up to the right edge (ease in-out, 4.6 s of an
  11 s cycle each, staggered) with a fading lit stretch behind the head and the head's reflection on the floor while
  it is low; the six light spots breathing and flaring with a four-point star glint as a pulse passes; a faint sheen
  breathing along each rim; floor reflections shimmering and brightening under a passing pulse; warm light breathing
  on the wall; gold motes drifting up along the ribbons; a few large soft bokeh discs. Everything behind the hero's
  text is dimmed to 22 % (at some widths the first rim's base runs behind the paragraph). The canvas covers only the
  part of the hero right of art x = 540 (the left third is plain black). The captured lime/blue glows are hidden on
  this hero; the coin, cards and text are unchanged.
- **Where** - rebuild: `components/backgrounds/AccountHeroBackdrop.tsx`, placed as the first child of the hero in
  `components/sections/Block.tsx`, which also gives the hero `fx-acct-hero` and `data-fx-bg-skip` (FxBackgrounds
  then mounts no aurora there; its rule is unchanged). Local: `node scripts/build-account-extras.mjs` generates
  `fx-bg/account/account-canvas.js`, `account-geometry.js`, `account-hero.css` (the still picture on the hero's
  `::before`, aurora `.fx-bg` hidden); hand-written loader `fx-bg/account/account-hero.js` (after hydration; stops the
  canvas when in-app navigation removes the hero); linked from `account-type/index.html`, and a row in the
  `fxlyf-site.js` page loader for in-app navigation. Backups `*.bak-before-account-bg`.

Verified in Edge (real GPU): local site at 1671x941 (the owner's mock-up size; matches it), 1440 @2x, 1024, 390 @3x;
release build at 1671, 1920, 1440 @2x, 1024, 390 @3x: 60 fps steady on the release build; no console errors; no
horizontal scroll; reduced motion = still picture, canvas hidden; burst screenshots show the pulses gliding along
the rims, stars on the light spots, nothing bright behind the text; menu navigation Forex -> Account Types -> Metals
-> Account Types: one layer per visit, aurora hidden, nothing left running. Trace at 1440 @2x: the canvas costs
~1 ms of script per frame. `tsc`, `eslint .` (0 errors; 1 warning in another session's scripts/perf file), vitest
69/69, `npm run build`, `npm run build:original`; e2e a11y/motion/smoke 35 passed / 1 skipped / 1 failed (/blog:
`ERR_INSUFFICIENT_RESOURCES`, the PC was out of memory) - re-run with the /account-type smoke tests: 4 passed.
Nothing committed or deployed.
Verified (Edge, real GPU): rebuild at 1672 (the owner's screenshot size; 1672 AVIF), 1920@2x (5120), 1024 (1672) and
390@3x (5120): all 20 Contact animations running, no console or hydration errors, 60 fps (median 16.7 ms, 0 frames over
25 ms); reduced motion: no Contact animations, on both sites; local site at 1672 / 1024 / 390 the same. Both builds pass
(the PC was short of memory: built with `CIRCLE_NODE_TOTAL=4`, which Next reads for its default worker count, so 3
workers instead of 17; no config change). e2e a11y/motion/smoke: 36 passed, 1 skipped (as before); routes + release +
journeys filtered to contact: 10 passed, 1 timed out loading under load (`width 1024 › /contact`), then passed 3/3 when
re-run on its own. Nothing committed or deployed.

## Account Types hero: more premium motion (2026-11-26, later)

Owner: "in account type page animation more add and more premium". Added to `lib/fx-bg/account-canvas.ts` (same
canvas, same clock; local copy regenerated with `node scripts/build-account-extras.mjs`; backups
`*.bak-before-account-more`):
- **Aura behind the coin:** two sets of soft warm light rays (a pre-drawn, blurred ray sprite) turning slowly in
  opposite directions (one turn per 120 s / 60 s), breathing over 6.5 s, plus a soft warm halo. The coin's position
  comes from the page itself (`accountFocus()` = the hero's `__vector3dImg`; re-read 4x per second because the coin
  floats), so it follows the coin at every width.
- **Satin light on the ribbons:** a wide, soft band of light glides slowly along each ribbon's brushed face (the rim
  curve moved 16 art px down its normal), 8 s per pass, half a cycle after that ribbon's rim pulse.
- **Sparks:** each rim pulse sheds tiny sparks (one every 0.08 s, < 1 s life) that drift off the edge and fall.
- **Haze:** four very faint, large patches of warm haze drift through the light at the top right.
- Everything behind the hero's text stays dimmed. Measured at 1440 @2x: 60 fps; trace ~60 ms of script per second
  for the whole page.

Verified in Edge on the local site (1671, 1920, 1440 @2x, 390 @3x: 60 fps; reduced motion = still picture; no
horizontal scroll; aura visible around the coin in a with / without-canvas diff). One phone run once logged WebGL
"shader"/"link" errors from the page's other (hidden) WebGL scene while the PC was out of memory; not reproduced in
two more runs; this layer is 2D only. `tsc`, `eslint`, vitest 69/69 and `npm run build` pass; e2e
a11y/motion/smoke 36 passed / 1 skipped. `npm run build:original`: its build worker first crashed
with "the paging file is too small" (the PC was out of memory); re-run later it passed (36/36 pages).

Company hero, results (2026-11-26): pictures re-encoded at higher quality to keep the stone grain (AVIF 27 / 84 / 235 KB
for 1920 / 3840 / 7680, phone slice 57 KB). Verified in Edge on both sites: 60 fps, 0 frames over 25 ms at 1920,
1440@2x and 390@3x (1024: 1 frame); no console or hydration errors; no horizontal scroll; canvas draws 60/s on screen,
0 off screen, resumes when scrolled back; reduced motion: one still frame, no drift. The only frame-diff "spikes" are
the planned corner flare fading in. `tsc`, `eslint .`, 69/69 unit tests, `npm run build`, `npm run build:original`;
e2e a11y/motion/smoke: 34 passed, 1 skipped, and 2 (home @1440, /blog @390) that failed on ERR_INSUFFICIENT_RESOURCES /
a load timeout while the PC was out of memory and passed on re-run. Nothing committed or deployed.

## Partners hero: owner's champagne light-beam artwork at 8K, one animated canvas (2026-11-27)

Owner: sent `fxlyf-partner-background-8k.zip` (champagne light beams and caustic reflections on dark graphite; a
1671x941 `source.png` with the areas behind the pyramid and text reconstructed, plus a plain Lanczos "8K" upscale) and
a mock-up of /introducing-broker: "set up properly in partner page and background coming 8k quality". It replaces the
WebGL `globe` scene and the captured lime glows on this hero. The hero's LAYOUT (split columns, tags, stats) belongs
to another session (`styles/fx-partner-hero.css`, local `fx-bg/partner/partner-hero.css`) and was not touched: the
background lives in its own files.

- **8K remaster** - `python scripts/remaster-partner-8k.py` (source kept as `design/fx-bg-partner/partner-source.png`):
  7680x4325 in float, beam edges re-sharpened (clipped unsharp mask, weighted by edge strength), fine graphite grain
  where lit; 16-bit master `design/fx-bg-partner/partner-8k.png` (gitignored - regenerate). It also finds the light
  beams (Hough lines on a ridge map, merged) and the bright crossings -> `lib/fx-bg/partner-geometry.ts`.
- **Files** - `node scripts/build-partner-background.mjs [names...]` -> `public/fx-bg/partner-bg/` and
  `hashgraphvc-local/fx-bg/partner-bg/`: `partner-8k-{1920,2560,3840,5120,7680}` AVIF 10-bit (20 / 38 / 72 / 108 /
  227 KB; 4:2:0 at 5120+) + WebP, phone slices `partner-8k-m-{720,1440,2160}` (art from x = 760; 9-83 KB). Same
  `image-set()` tiers as Account Types (`--fxp-img` in `styles/fx-partner-bg.css`). Measured: 1671@1 -> 1920 AVIF
  20 KB; 390@3 -> phone 2160 AVIF 84 KB.
- **Layout of the picture** - desktop: cover, right-aligned (as in the mock-up); phones: the art in the lower 60 % of
  the hero behind the pyramid, fading out above, text on plain dark ground.
- **Animation** - `lib/fx-bg/partner-canvas.ts` (+ shared sprites `lib/fx-bg/glow-kit.ts`), same rules as Account Types
  (one clock, calm start, fade-in, no pops, paused off screen, still under reduced motion, dimmed behind the text,
  canvas only over the art's part of the hero): the light source at the top right breathing with soft rays fanning
  out of it; a caustic shimmer on every beam; light gliding along the beams one after another (soft streak + tail);
  the crossings twinkling, with star glints; an aura of slowly turning rays + warm halo behind the pyramid (follows
  the pyramid image); champagne motes; soft bokeh.
- **Where** - rebuild: `components/backgrounds/PartnerHeroBackdrop.tsx`, first child of the hero in
  `components/sections/IntroducingHero.tsx`, which also gives the hero `fx-partner-hero-bg` and `data-fx-bg-skip`.
  Local: `node scripts/build-partner-extras.mjs` generates `fx-bg/partner-bg/partner-canvas.js`, `partner-geometry.js`,
  `glow-kit.js`, `partner-bg.css` (still picture on the hero's `::before`); hand-written loader
  `fx-bg/partner-bg/partner-bg.js`; linked from `introducing-broker/index.html`; a row in the `fxlyf-site.js` page
  loader; `partner-bg/partner-bg.css` added to `hashgraphvc-local/build-all-heroes.mjs` (re-run after changes:
  `node build-all-heroes.mjs`). The page-ready script (`fxlyf-bg-ready.src.js`, another session) already waits for this
  hero's `::before` picture. Backups `*.bak-before-partner-bg`.

Verified in Edge on the local site: 1671x941 matches the mock-up; 60 fps (p95 <= 17 ms) at 1920, 1440 @2x, 1024 and
390 @3x; no console errors; no horizontal scroll; reduced motion = still picture, canvas hidden; menu navigation
Partners -> Account Types -> Partners: one layer per visit. Rebuild (`.next-original`; the release build withholds the
whole Partners page, "Not published yet"): picture + canvas present, 60 fps at 1920, 1440 @2x, 390 @3x, reduced motion
OK, no errors. `tsc`, `eslint`, vitest 69/69, `npm run build`, `npm run build:original`, e2e a11y/motion/smoke 36
passed / 1 skipped. Note: the shared heavy-work lock folder (`fxlyf-perf-baseline/locks`) no longer exists, so
`scripts/perf/with-lock.mjs` fails; the builds were run directly, one at a time. Nothing committed or deployed.

## Partners hero: animation glitches fixed, light on the real ribbons, more motion (2026-11-28)

Owner: "in the background animation coming glitch ... some parts make mistakes ... add more animation" (Partners page).
Watched in Edge at 1920, 1440@2x, 1024 and 390@3x (rAF pacing with the layer on and hidden, screencast frame diffs,
24-frame sequences, the canvas alone, and the canvas geometry drawn over the artwork). Pacing was already fine (60 fps,
no slow frames); the problems were in what was drawn:
- **Light on the wrong paths.** The streaks and the shimmer ran on 14 short STRAIGHT segments from the remaster's Hough
  lines (several near-duplicates), but the artwork's beams are soft CURVED ribbons: the light cut across the curves and
  ran over dark ground. New `scripts/trace-partner-ribbons.mjs` traces the ribbons as curves on the picture (crests of
  the blurred luminance per column, linked column to column, smoothed, every 4 px) -> `lib/fx-bg/partner-ribbons.ts`
  (7 ribbons + the 14 brightest spots). Only the steep straight beam through the light source is kept from
  `partner-geometry.ts` (it is straight in the art).
- **Glints in the void.** Twinkles and star glints used points that partly sat on dark ground; they now use the
  measured brightest spots only.
- **Hard-edged rays.** The rays from the light source were filled triangles with straight edges; now long stretched
  soft glows.
- **Aura behind the pyramid stepping.** It was re-measured 4x a second while the pyramid floats (+-10 px), so it moved
  in steps; it now follows the pyramid every frame.

More motion (same canvas, `lib/fx-bg/partner-canvas.ts`): caustic waves travelling along every ribbon (light through
moving glass), glides that follow the curves with a soft tail, champagne particles flowing along the ribbons, a soft
halo swelling out of the light source every 9 s, lens ghosts on the line from the source through the pyramid; kept:
the breathing source, aura, twinkles + glints, motes, bokeh. (A stroked "light ring" tried first read as a hard circle
outline and was replaced by the soft halo.)

Files: `lib/fx-bg/partner-canvas.ts` (backup `*.bak-before-partner-glitch`), new `lib/fx-bg/partner-ribbons.ts` +
`scripts/trace-partner-ribbons.mjs`, `scripts/build-partner-extras.mjs` (also copies partner-ribbons); local
`fx-bg/partner-bg/partner-canvas.js` + `partner-ribbons.js` (generated; `partner-bg.css`, `partner-geometry.js`,
`glow-kit.js` unchanged, so `build-all-heroes.mjs` needs no re-run). Regenerate: `node scripts/trace-partner-ribbons.mjs`
then `node scripts/build-partner-extras.mjs`.
Verified on the local site in Edge: 60 fps, 0 frames over 25 ms at all four widths; no console errors; no horizontal
scroll; the only frame-diff spikes are the test's own layer toggle and the page's floating cards.

## Blog hero: load glitch fixed, background light added (2026-11-28)

Owner: "background animation coming glitch ... analyze the animation in browser ... add more animation ... blog page".
Analysed in Edge (Playwright, real GPU) on the local Blog page (the emerald page-fold artwork + F emblem built by
another session on 2026-11-27): CDP screencast with frame-difference spikes located on a grid, per-frame tracking of
the emblem's box / transforms / animations, a CPU profile with long tasks, a full browser trace, layout-shift entries.
- **Glitch: the hero froze and the emblem jumped while the page loaded.** The closing section's WebGL grid
  (`visionSection`, ~3,860 px down) was set up at an idle moment right after load - during the hero's entrance
  animation: `mountFxBackground` + shader compile = a 228 ms long task (plus GPU work); frames stopped and the emblem's
  slide/scale-in leapt ahead (an 80 px jump between two frames). Fix, shared by every page:
  `components/backgrounds/FxBackgrounds.tsx` and `scripts/fx-bg-local-director.js` (-> regenerated local `fx-bg.js`)
  now set up a background only when its section is within ~1.5 screens of the viewport; further sections wait until
  a scroll ends near them (backups `*.bak-before-near-mount`). After: no long task from the backgrounds during load;
  the grid still appears when scrolled to (checked).
- Not Blog-specific: a fresh Edge window still drops frames for ~0.3-0.8 s at start-up on every page of this PC (Terms,
  with almost no animation, too: GPU-process start-up under load); a warm browser halves it. No layout shift (CLS 0 at
  1672 and 390). After load the Blog hero runs at a steady 60 fps.
- **More animation** (local Blog page; the rebuild's Blog hero is a different "journal" design without this artwork):
  `fx-bg/blog/blog-motion.css/.js` add a light layer whose stage copies the artwork's 16:9 cover box and position
  (50% 50%, 72% 50% at <= 1024 px), so the light sits on the fold at every size (checked by painting the rim mask red at
  1672 and 390): a light running along the paper's lit rim up to the curl, the rim breathing, the bright curl
  glowing, a broad soft light drifting over the green paper, 12 rising motes; quieter rim light and no curl glow at
  <= 1024 px, where the fold runs behind the text. Masks `blog-rim.webp` / `blog-paper.webp` from
  `node scripts/build-blog-motion.mjs`. Inserted after hydration (fiber gate); linked from `blog/index.html` (backup
  `.bak-before-motion`) and a row in the `fxlyf-site.js` loader (backup `.bak-before-blog-motion`). Transform/opacity
  only, nothing under reduced motion, nothing follows the mouse; the moving strip is 3x its box (never frozen).
Verified: local Blog at 1672 / 1535@1.25 / 1024 / 390@3 - steady 60 fps (0-1 frames over 25 ms in 5 s), all new
animations running, no console errors; reduced motion: none of them. Deferred scenes still appear when scrolled to
(local Blog; rebuild Blog and Company). Both builds pass (`CIRCLE_NODE_TOTAL=4`); e2e a11y/motion/smoke 36 passed,
1 skipped (as before); routes + journeys filtered to blog|company|account-type 79 passed. Nothing committed or deployed.

## Whole-site check: errors, glitches, smoothness (2026-11-28)

Owner: "check full website and make error, bug, issue and glitch free ... make it more smooth". Both sites crawled in
Edge (real GPU) - all 29 routes at 1440x900 and 390x844 @3x: console errors, page errors, failed requests, broken
images, horizontal overflow, layout shift, LCP, long frames while scrolling - plus interaction checks (phone menu,
Markets dropdown, CTA "not available yet" dialog with Esc/focus, contact form and newsletter validation, rapid taps
and clicks on 6 pages). A multi-agent audit could not run (its agents failed to authenticate), so this was done inline.

Found and fixed (local site; the rebuild already had the fix or does not have the part):
- **Click / tap ripple crashed** ("createRadialGradient: r1 provided is less than 0", e.g. tapping on /forex on a phone):
  the captured ripple chunk computed a negative progress on the first frame (a frame timestamp slightly before the tap
  time) and its animation loop died, so later taps showed no ripple. New chunk
  `_next/static/immutable/chunks/0nkfclgm3tqj7-rc2.js` (progress clamped to >= 0, as in the rebuild's
  `components/interactive/ClickRipple.tsx`); the 30 pages that loaded `-rc.js` now load `-rc2.js` (immutable cache:
  a new name was needed). Revert = swap the name back.
- **Home scroll jank / hero below 60 fps:** the live F scene (third-party WebGPU scene in an iframe) and the candle chart
  share the GPU; with both at 60 fps the GPU was 90-100 % busy (traced) and scrolling dropped frames, sometimes the
  resting hero too (24-37 fps measured). New adaptive frame rate for the F: `fxlyf-old-f-logo.js` (governor) +
  `fx-scene-agent.js` (`{fx:'rate', fps}` message): 30 fps while the page scrolls and 1.5 s after, and whenever the page
  misses frames (3 frames > 24 ms within 1 s); back to 60 fps after 3 s of smooth frames. A/B (same browser, 3 runs,
  1440x900): frames > 50 ms during burst scrolling 6 / 12 / 3 -> 0 / 4 / 0, worst 150 / 117 / 67 ms -> 17 / 67 / 33 ms;
  a resting hero on a busy GPU 24 -> 59 fps. Whole-page crawl: Home desktop 31 -> 6 long frames (max 367 -> 167 ms),
  phone 22 -> 14 (max 466 -> 167 ms). The candle chart (owner's never-pausing live market) is unchanged. Backups
  `*.bak-before-adaptive-rate`.

Checked, not a bug: the rebuild's Home "19 hidden sections" are the original's replaying entrances (hidden on purpose
when out of view, MotionExtras); "LCP 9 s" on /privacy-policy and Home phone was a crawl artefact (real LCP 0.3-1 s,
heading visible at once); "SplitText called before fonts loaded" comes from inside the F scene bundle (not visible).
Remaining (not changed): first visit to a page can drop a few frames while its images and WebGL backgrounds are set up
for the first time (second visit clean, e.g. Account Types phone 16 -> 0-1); each WebGL background still compiles its
shaders synchronously (120-200 ms, now only at a scroll stop near the section - see "near mount" above).

Result after the fixes: local site 58 page loads (29 routes x 2 sizes) with 0 console errors, 0 page errors, 0 failed
requests, 0 broken images, 0 overflow; rebuild (full-content build) the same, interactions clean on both. Nothing
committed or deployed.
