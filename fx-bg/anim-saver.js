/* Lightweight standalone Animation Saver + lazy WebGL scene loader for pages without first-screen .fx-bg */
(function () {
  if (window.__fxAnimSaverStarted) return;
  window.__fxAnimSaverStarted = true;
  const MARGIN = '200px 0px';
  const HOLD_MS = 160;
  const SMIL = 'animate, animateTransform, animateMotion, set';
  const GROUP = 'section, header, footer, [data-fx-anim-group]';
  const svgs = new Set();
  const groups = new Map();
  const known = new WeakSet();
  const visible = new WeakSet();
  const appliedState = new WeakMap();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(pointer: coarse), (max-width: 1024px)');
  let holdT = 0, scanT = 0, navRaf = 0;
  const secCache = new WeakMap();
  const groupOf = (t) => {
    if (!t || !t.closest) return null;
    if (secCache.has(t)) return secCache.get(t);
    const g = t.closest(GROUP) || t;
    secCache.set(t, g);
    return g;
  };
  const runs = (g) => visible.has(g) && !reduce.matches && !document.hidden && !window.__fxNavPaused && !document.documentElement.classList.contains('fx-bg-wait');
  const apply = (g) => {
    const run = runs(g);
    if (appliedState.get(g) === run) return;
    appliedState.set(g, run);
    if (svgs.has(g)) {
      if (run) g.unpauseAnimations(); else g.pauseAnimations();
    }
    const set = groups.get(g);
    if (set) {
      for (const a of set) {
        if (a.playState === 'finished' || a.playState === 'idle' || !a.effect?.target?.isConnected) {
          set.delete(a); known.delete(a); continue;
        }
        if (run) { if (a.playState !== 'running') a.play(); }
        else if (a.playState !== 'paused') a.pause();
      }
    }
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target);
      apply(e.target);
    }
  }, { rootMargin: MARGIN });
  const scan = () => {
    if (!document.body) return;
    for (const svg of document.querySelectorAll('svg')) {
      if (svgs.has(svg) || svg.ownerSVGElement || !svg.querySelector(SMIL)) continue;
      svgs.add(svg); io.observe(svg);
    }
    for (const a of document.getAnimations()) {
      if (known.has(a)) continue;
      const t = a.effect?.target, repeats = a.effect?.getTiming().iterations;
      if (!t || t === document.documentElement || !(repeats === Infinity || repeats >= 10000)) continue;
      known.add(a);
      const g = groupOf(t) || t;
      let set = groups.get(g);
      if (!set) { set = new Set(); groups.set(g, set); io.observe(g); }
      else if (!runs(g)) a.pause();
      set.add(a);
    }
    for (const t of [...svgs]) if (!t.isConnected) { svgs.delete(t); io.unobserve(t); }
    for (const g of [...groups.keys()]) if (!g.isConnected) { groups.delete(g); io.unobserve(g); }
  };
  const applyAll = () => { for (const t of svgs) apply(t); for (const g of groups.keys()) apply(g); };
  let wasWaiting = document.documentElement.classList.contains('fx-bg-wait');
  const syncGate = () => {
    const waiting = document.documentElement.classList.contains('fx-bg-wait');
    if (wasWaiting && !waiting) {
      for (const g of groups.keys()) appliedState.delete(g);
      wasWaiting = waiting;
      applyAll();
      return;
    }
    wasWaiting = waiting;
    // Deferring pause/unpause by 1 rAF keeps pointerdown feedback (<16-33 ms) unobstructed.
    if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; applyAll(); });
  };
  const navigationGateObserver = new MutationObserver(syncGate);
  navigationGateObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('fx:navgate', syncGate);
  document.addEventListener('visibilitychange', applyAll);
  reduce.addEventListener('change', () => { scan(); applyAll(); });
  const onScroll = (e) => {
    if (!mobile.matches || e.target !== document) return;
    // Pace canvas draws on smaller devices without stopping visible SVG or CSS motion.
    window.__fxPageScrolling = true;
    clearTimeout(holdT);
    holdT = window.setTimeout(() => { window.__fxPageScrolling = false; }, HOLD_MS);
  };
  const schedScan = (ms) => {
    if (scanT) return;
    scanT = window.setTimeout(() => { scanT = 0; if (!document.documentElement.classList.contains('fx-bg-wait')) scan(); }, ms);
  };
  const mo = new MutationObserver((recs) => {
    for (let i = 0; i < recs.length; i++) if (recs[i].addedNodes.length) { schedScan(300); return; }
  });
  const onAnimationStart = (e) => {
    if (e.target === document.documentElement || e.target.id === 'fx-nav-bar') return;
    const g = groupOf(e.target);
    if (g && appliedState.has(g)) { if (!runs(g)) schedScan(250); return; }
    schedScan(250);
  };
  const start = () => {
    scan();
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    document.addEventListener('animationstart', onAnimationStart, true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
  // Lazy-load full fx-bg.js for below-the-fold WebGL scenes only when user nears view (also while scrolling, 2026-11-30).
  let bgLoaded = false, lazyIo = null;
  const BG_SEL = '[class*="__visionSection"],[class*="__oneEcosystem"]';
  const loadFullBg = () => {
    if (bgLoaded || document.querySelector('script[src*="/fx-bg/fx-bg.js"]')) { bgLoaded = true; return; }
    bgLoaded = true;
    if (lazyIo) lazyIo.disconnect();
    const go = () => {
      if (document.querySelector('script[src*="/fx-bg/fx-bg.js"]')) return;
      const s = document.createElement('script'); s.type = 'module'; s.src = '/fx-bg/fx-bg.js';
      document.head.appendChild(s);
    };
    go();
  };
  const schedBg = () => {
    setTimeout(scan, 900);
    const watchTargets = () => {
      if (bgLoaded || document.querySelector('script[src*="/fx-bg/fx-bg.js"]')) { bgLoaded = true; return; }
      if (document.documentElement.classList.contains('fx-bg-wait')) {
        window.addEventListener('fx:navgate', watchTargets, { once: true });
        return;
      }
      const els = [...document.querySelectorAll(BG_SEL)].filter((el) => !el.closest('[data-fx-hold]'));
      if (!els.length) return;
      if (!document.querySelector('link[rel="modulepreload"][href="/fx-bg/fx-bg.js"]')) {
        const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = '/fx-bg/fx-bg.js'; document.head.appendChild(l);
      }
      if (!lazyIo) lazyIo = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) loadFullBg(); }, { rootMargin: '600px 0px' });
      els.forEach((el) => lazyIo.observe(el));
    };
    const queueWatch = () => {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(watchTargets, { timeout: 1500 });
      else setTimeout(watchTargets, 500);
    };
    setTimeout(queueWatch, 400);
  };
  if (document.readyState === 'complete') schedBg(); else window.addEventListener('load', schedBg, { once: true });
})();
