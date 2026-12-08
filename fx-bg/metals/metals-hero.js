// Metals page hero: animated layer over the owner's precious-metals artwork (8K remaster; see metals-hero.css).
// Same layers as the rebuild (fxlyf-next-source/components/backgrounds/MetalsHeroBackdrop.tsx).
// Added only after React has hydrated the hero (inserting earlier causes React #418 and a section re-render).
// All motion on the artwork is ONE canvas: metals-canvas.js, GENERATED from the rebuild
// (fxlyf-next-source/lib/fx-bg/metals-canvas.ts by scripts/build-metals-extras.mjs). The SVG layer was replaced
// on 2026-11-25 (it repainted the whole hero every frame on the main thread).
import { mountMetalsCanvas, metalsAvoid } from './metals-canvas.js?v=7069f43d0683';
const SECTION = '.marketHeroBanner-module-scss-module__3M-mGG__marketHeroSection';
const CONTENT = '.marketHeroBanner-module-scss-module__3M-mGG__contentAlignment';
const WRAPPER = '.marketHeroBanner-module-scss-module__3M-mGG__imgWrapper';
// star glints on the bar edges: x %, y % of the bars picture, delay s
const GLINTS = [[45.6, 3.6, 0], [66.6, 14.8, 2.6], [27.4, 21.6, 5.1], [85.8, 27.2, 1.4], [54.6, 79.4, 3.9], [32.8, 71.6, 6.3]];

const div = (cls, tag = 'div') => { const n = document.createElement(tag); n.className = cls; return n; };

function build(section) {
  if (section.querySelector(':scope > .fx-metals-bg')) return;
  const root = div('fx-metals-bg');
  root.setAttribute('aria-hidden', 'true');
  root.append(div('fx-metals-bg__stage')); // the picture's box (the hero's ::before paints the picture itself)
  section.insertBefore(root, section.firstChild);

  const stop = mountMetalsCanvas(root, { avoid: metalsAvoid(section) });
  watch(section, stop);

  // bars: glints, in exactly the bars picture's box (added after canvas measure so it doesn't force extra layout)
  const wrapper = section.querySelector(WRAPPER);
  if (wrapper?.querySelector('img') && !wrapper.querySelector('.fx-metals-bars')) {
    const bars = div('fx-metals-bars', 'span');
    bars.setAttribute('aria-hidden', 'true');
    for (const [x, y, d] of GLINTS) {
      const g = div('fx-metals-bars__glint', 'span');
      g.style.left = `${x}%`; g.style.top = `${y}%`; g.style.animationDelay = `${d}s`;
      bars.append(g);
    }
    wrapper.append(bars);
  }
}

// Pause the CSS animations left (bar glints, floating tags) off screen and in hidden tabs; stop when the hero is gone
// (in-app navigation replaces it), so nothing piles up across visits.
function watch(section, stopCanvas) {
  let visible = true;
  const ours = () => section.getAnimations({ subtree: true }).filter((a) => a.animationName?.startsWith('fx-metals-'));
  const apply = () => {
    if (!section.isConnected) { io.disconnect(); document.removeEventListener('visibilitychange', apply); stopCanvas(); return; }
    const run = visible && !document.hidden;
    for (const a of ours()) { if (run) a.play(); else a.pause(); }
  };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; apply(); }, { rootMargin: '100px 0px' });
  io.observe(section);
  document.addEventListener('visibilitychange', apply);
  cleanups.push(() => { if (!section.isConnected) apply(); });
}
const cleanups = [];

// The Metals hero is the market hero that shows the metals bars (Indices, Crypto ... reuse the same hero class).
const metalsHero = () => [...document.querySelectorAll(SECTION)].find((s) => s.querySelector('img[src*="/metals-img"]'));
const hasFiber = (n) => !!n && Object.keys(n).some((k) => k.startsWith('__reactFiber$'));
let startedAt = 0, retry = 0, mountedSection = null;
function tryStart() {
  if (mountedSection && mountedSection.isConnected && mountedSection.dataset.fxMetals) return;
  cleanups.forEach((f) => f());
  if (!startedAt) startedAt = performance.now();
  clearTimeout(retry);
  const section = metalsHero();
  if (!section) { startedAt = 0; return; }
  if (section.querySelector(':scope > .fx-metals-bg') || section.dataset.fxMetals) { mountedSection = section; return; }
  if (hasFiber(section) && hasFiber(section.querySelector(CONTENT))) { section.dataset.fxMetals = '1'; mountedSection = section; startedAt = 0; return build(section); }
  if (performance.now() - startedAt < 15000) retry = setTimeout(tryStart, 200);
}
// in-app navigation (to Metals from another page, or back to it) brings a new hero: start again when one appears
let navT = 0, navRaf = 0;
const scheduleStart = () => { if (mountedSection && mountedSection.isConnected && mountedSection.dataset.fxMetals) return; if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; tryStart(); }); };
const start = () => {
  tryStart();
  new MutationObserver(() => { scheduleStart(); clearTimeout(navT); navT = setTimeout(scheduleStart, 150); }).observe(document.body, { childList: true, subtree: true });
};
const later = () => setTimeout(() => (window.requestIdleCallback || setTimeout)(start, { timeout: 1200 }), 300);
if (window.__fxMetalsHero) { /* already running (loaded twice) */ } else {
  window.__fxMetalsHero = true;
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
}
