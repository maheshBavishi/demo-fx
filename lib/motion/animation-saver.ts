// Keeps the page's looping decorative animations from costing anything when nobody can see them.
// The captured sections run infinite CSS animations (pulsing dots, the hub's glow, flowing dashes) and SVG
// SMIL animations (glowing dots moving along the step arrows and around the hub, each with a blur filter).
// Browsers keep ticking these even far off screen, and the SMIL ones re-lay out and repaint the whole page
// every frame: measured on the home page at rest on the hero, 181 page repaints in 3 s without this, 2 with it.
//   - off screen (with an 80px margin): paused; they resume the moment they come back into view
//   - while scrolling: visible motion keeps its timeline; canvas renderers can lower their draw rate
// Only decorative loops and SVG SMIL are touched; entrances and transitions run as before.
// The legacy float generator uses 100000 repeats, so those must be owned just like infinite loops.
// Also used by the local reference site: scripts/build-fx-bg-local.mjs appends it to fx-bg/fx-bg.js.

const MARGIN = '80px 0px';
const HOLD_MS = 160;
const SMIL = 'animate, animateTransform, animateMotion, set';

// Visibility is checked per GROUP, not per animated element (2026-11-25): the Forex hero alone has ~200 animated SVG
// parts, and one IntersectionObserver target each cost ~1.2 s of main-thread time per 10 s of scrolling on a throttled
// phone. A group is the animated element's section (or header/footer, or an element marked data-fx-anim-group).
const GROUP = 'section, header, footer, [data-fx-anim-group]';

export function startAnimationSaver(): () => void {
  const svgs = new Set<SVGSVGElement>();
  const groups = new Map<Element, Set<Animation>>();
  const known = new WeakSet<Animation>();
  const visible = new WeakSet<Element>();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const win = window as Window & { __fxPageScrolling?: boolean; __fxNavPaused?: boolean };
  let holdT = 0, scanT = 0, startT = 0;
  const runs = (g: Element) =>
    visible.has(g) && !document.hidden && !reduce.matches &&
    !win.__fxNavPaused && !document.documentElement.classList.contains('fx-bg-wait');
  const apply = (g: Element) => {
    if (svgs.has(g as SVGSVGElement)) { if (runs(g)) (g as SVGSVGElement).unpauseAnimations(); else (g as SVGSVGElement).pauseAnimations(); }
    const set = groups.get(g);
    if (set) for (const a of set) {
      if (a.playState === 'finished' || a.playState === 'idle' || !(a.effect as KeyframeEffect | null)?.target?.isConnected) { set.delete(a); known.delete(a); continue; }
      if (runs(g)) { if (a.playState !== 'running') a.play(); } else if (a.playState !== 'paused') a.pause();
    }
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); apply(e.target); }
  }, { rootMargin: MARGIN });

  const scan = () => {
    for (const svg of document.querySelectorAll('svg')) {
      if (svgs.has(svg) || svg.ownerSVGElement || !svg.querySelector(SMIL)) continue;
      svgs.add(svg); io.observe(svg);
    }
    for (const a of document.getAnimations()) {
      if (known.has(a)) continue;
      const t = (a.effect as KeyframeEffect | null)?.target;
      const iterations = a.effect?.getTiming().iterations ?? 1;
      if (!t || (iterations !== Infinity && iterations < 1000)) continue;
      known.add(a);
      const g = t.closest(GROUP) || t;
      let set = groups.get(g);
      if (!set) { set = new Set(); groups.set(g, set); io.observe(g); }   // the first callback applies the state
      else if (!runs(g)) a.pause();
      set.add(a);
    }
    for (const t of [...svgs]) if (!t.isConnected) { svgs.delete(t); io.unobserve(t); }
    for (const g of [...groups.keys()]) if (!g.isConnected) { groups.delete(g); io.unobserve(g); }
  };
  const applyAll = () => { for (const t of svgs) apply(t); for (const g of groups.keys()) apply(g); };

  // Inner scroll containers do not change the page's canvas pacing.
  const onScroll = (e: Event) => {
    if (e.target !== document) return;
    win.__fxPageScrolling = true;
    clearTimeout(holdT);
    holdT = window.setTimeout(() => { win.__fxPageScrolling = false; }, HOLD_MS);
  };
  // re-scan at most 300 ms after the first change (not after the page has been quiet for 300 ms: something that changes
  // the page every frame, such as a live price tag, would postpone the scan forever)
  const mo = new MutationObserver(() => { if (!scanT) scanT = window.setTimeout(() => { scanT = 0; scan(); }, 300); });
  const start = () => {
    scan();
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
  };
  // Starts at once (2026-11-25, phone scrolling): it used to wait for the load event + 1 s, which on a cold, throttled
  // phone visit is 3-5 s after the first paint. A visitor who scrolls during that time had all ~250 animations of the
  // Forex hero running on the main thread every frame, also with the hero off screen (style + SVG layout + paint per
  // frame, measured in scroll traces). Late stylesheets can start new looping animations without any DOM mutation,
  // so the page is scanned once more 1 s after the load event.
  start();
  const onVisibility = () => applyAll();
  const onReduce = () => { scan(); applyAll(); };
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('fx:navgate', onVisibility);
  reduce.addEventListener('change', onReduce);
  const onLoad = () => { startT = window.setTimeout(scan, 1000); };
  if (document.readyState === 'complete') onLoad(); else window.addEventListener('load', onLoad, { once: true });

  return () => {
    clearTimeout(startT); clearTimeout(holdT); clearTimeout(scanT);
    window.removeEventListener('load', onLoad); window.removeEventListener('scroll', onScroll, { capture: true });
    document.removeEventListener('visibilitychange', onVisibility); reduce.removeEventListener('change', onReduce);
    window.removeEventListener('fx:navgate', onVisibility);
    mo.disconnect(); io.disconnect();
    for (const s of svgs) s.unpauseAnimations();
    for (const set of groups.values()) for (const a of set) if (a.playState === 'paused') a.play();
    win.__fxPageScrolling = false;
  };
}
