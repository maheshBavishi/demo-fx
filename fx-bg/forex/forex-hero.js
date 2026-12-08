// Forex page hero: animated layer over the owner's world-map artwork (see forex-hero.css for the full picture).
// Added only after React has hydrated the hero (inserting earlier causes React #418 and a section re-render).
// The animation is ONE canvas drawn by forex-canvas.js, GENERATED from the rebuild (fxlyf-next-source/lib/fx-bg/
// forex-canvas.ts, scripts/build-forex-extras.mjs). 2026-11-25: replaces the SVG layer (~200 CSS animations,
// ~30 fps in Edge) and its forex-extras.js/.css.
import { FOREX_PICTURE as P, FOREX_TIERS as Q, forexAvoid, mountForexCanvas } from './forex-canvas.js?v=e9b67608b158';
const SECTION = '.forexBanner-module-scss-module__IBHMtW__forexsection';
const CONTENT = '.forexBanner-module-scss-module__IBHMtW__contentAlignment';

function build(section) {
  const layer = document.createElement('div');
  layer.className = 'fxf';
  layer.setAttribute('aria-hidden', 'true');
  const media = document.createElement('div');
  media.className = 'fxf__media';
  // same files and media queries as forex-hero.css (::before) and the rebuild's <picture>: the browser picks the
  // same file as the still picture underneath, so it comes from the cache and the hand-over is invisible
  const picture = document.createElement('picture');
  const src = (media, type, srcset) => {
    const s = document.createElement('source');
    if (media) s.media = media;
    if (type) s.type = type;
    s.srcset = srcset;
    picture.appendChild(s);
  };
  src(Q.narrow, 'image/avif', `${P}-portrait-narrow.avif`);
  src(Q.portrait, 'image/avif', `${P}-portrait.avif`);
  src(Q.portrait, '', `${P}-1920.webp`);
  src(Q.q8k, 'image/avif', `${P}-7680.avif`);
  src(Q.q8k, '', `${P}-7680.webp`);
  src(Q.q4k, 'image/avif', `${P}-3840.avif`);
  src(Q.q4k, '', `${P}-3840.webp`);
  src('', 'image/avif', `${P}-1920.avif`);
  const img = new Image();
  img.className = 'fxf__img';
  img.alt = '';
  img.decoding = 'async';
  img.src = `${P}-1920.webp`;
  picture.appendChild(img);
  media.appendChild(picture);
  const canvas = document.createElement('canvas');
  canvas.className = 'fxf__canvas';
  const glow = document.createElement('div'); glow.className = 'fxf__glow';
  const shade = document.createElement('div'); shade.className = 'fxf__shade';
  layer.append(media, canvas, glow, shade);

  // show the layer only once its picture is decoded: the ::before still picture underneath is identical (same file,
  // box and crop), so no pop; the canvas light fades in over 1.2 s
  let stop = null;
  const insert = () => {
    if (!section.isConnected || section.querySelector(':scope > .fxf')) return;
    section.insertBefore(layer, section.firstChild);
    stop = mountForexCanvas(layer, { avoid: forexAvoid(section) });
    // in-app navigation away removes the section: stop drawing
    const mo = new MutationObserver(() => { if (!section.isConnected) { stop && stop(); mo.disconnect(); } });
    mo.observe(document.body, { childList: true, subtree: true });
  };
  // the <picture> resolves its source once it is in a document: decode it off-screen first
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  probe.appendChild(layer);
  document.body.appendChild(probe);
  const done = () => { probe.remove(); insert(); };
  // only once the picture is decoded; if it fails, no layer (the ::before shows the plain colour and veil alone)
  img.decode ? img.decode().then(done, () => probe.remove()) : (img.onload = done);
}

const hasFiber = (n) => !!n && Object.keys(n).some((k) => k.startsWith('__reactFiber$'));
let startedAt = 0, retry = 0;
function tryStart() {
  if (!startedAt) startedAt = performance.now();
  clearTimeout(retry);
  const section = document.querySelector(SECTION);
  if (!section) { startedAt = 0; return; }
  if (section.querySelector(':scope > .fxf') || section.dataset.fxForex) return;
  if (hasFiber(section) && hasFiber(section.querySelector(CONTENT))) { section.dataset.fxForex = '1'; startedAt = 0; return build(section); }
  if (performance.now() - startedAt < 15000) retry = setTimeout(tryStart, 200);
}
// in-app navigation (Forex from the Markets menu, or back to it) brings a new hero, without this file loading again:
// start again whenever one appears (fxlyf-site.js loads this file on such visits)
let navT = 0, navRaf = 0;
const scheduleStart = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; tryStart(); }); };
const start = () => {
  tryStart();
  new MutationObserver(() => { scheduleStart(); clearTimeout(navT); navT = setTimeout(scheduleStart, 150); }).observe(document.body, { childList: true, subtree: true });
};
const later = () => setTimeout(() => (window.requestIdleCallback || setTimeout)(start, { timeout: 1200 }), 300);
if (!window.__fxForexHero) {
  window.__fxForexHero = true;
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
}
