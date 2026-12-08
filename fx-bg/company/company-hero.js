// Company page hero: animated layer over the owner's faceted-graphite artwork (see company-hero.css).
// Added only after React has hydrated the hero (inserting earlier causes React #418 and a section re-render).
// The animation is ONE canvas drawn by company-canvas.js, GENERATED from the rebuild (fxlyf-next-source/lib/fx-bg/
// company-canvas.ts, scripts/build-company-extras.mjs).
import { COMPANY_PICTURE as P, COMPANY_TIERS as Q, companyAvoid, mountCompanyCanvas } from './company-canvas.js?v=86d56a77edae';
const SECTION = '.companyHero-module-scss-module__I514Ca__companyHero';
const CONTENT = '.companyHero-module-scss-module__I514Ca__contentAlignment';

function build(section) {
  const layer = document.createElement('div');
  layer.className = 'fxc';
  layer.setAttribute('aria-hidden', 'true');
  const media = document.createElement('div');
  media.className = 'fxc__media';
  // same files and media queries as company-hero.css (::before) and the rebuild's <picture>: the browser picks the
  // file the still picture already loaded, so the hand-over is invisible
  const picture = document.createElement('picture');
  const src = (m, type, srcset) => {
    const s = document.createElement('source');
    if (m) s.media = m;
    if (type) s.type = type;
    s.srcset = srcset;
    picture.appendChild(s);
  };
  src(Q.portrait, 'image/avif', `${P}-portrait.avif`);
  src(Q.portrait, '', `${P}-1920.webp`);
  src(Q.q8k, 'image/avif', `${P}-7680.avif`);
  src(Q.q8k, '', `${P}-7680.webp`);
  src(Q.q4k, 'image/avif', `${P}-3840.avif`);
  src(Q.q4k, '', `${P}-3840.webp`);
  src('', 'image/avif', `${P}-1920.avif`);
  const img = new Image();
  img.className = 'fxc__img';
  img.alt = '';
  img.decoding = 'async';
  img.src = `${P}-1920.webp`;
  picture.appendChild(img);
  media.appendChild(picture);
  const canvas = document.createElement('canvas');
  canvas.className = 'fxc__canvas';
  const glow = document.createElement('div'); glow.className = 'fxc__glow';
  const shade = document.createElement('div'); shade.className = 'fxc__shade';
  layer.append(media, canvas, glow, shade);

  let stop = null;
  const insert = () => {
    if (!section.isConnected || section.querySelector(':scope > .fxc')) return;
    section.insertBefore(layer, section.firstChild);
    stop = mountCompanyCanvas(layer, { avoid: companyAvoid(section) });
    const mo = new MutationObserver(() => { if (!section.isConnected) { stop && stop(); mo.disconnect(); } });
    mo.observe(document.body, { childList: true, subtree: true });
  };
  // the <picture> picks its source once it is in a document: decode it off-screen first
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  probe.appendChild(layer);
  document.body.appendChild(probe);
  const done = () => { probe.remove(); insert(); };
  // only once the picture is decoded; if it fails, no layer (the ::before shows the plain colour and veil alone)
  img.decode ? img.decode().then(done, () => probe.remove()) : (img.onload = done);
}

// ===== Stats strip in the Account Types look (2026-11-30, owner: "that type of part ... and that type of animation").
// Account Types has a full-width strip under both hero columns whose numbers count in. This builds the same strip
// (plain, non-React) at the end of the hero's .container-xl after hydration; company-hero.css hides the React row
// (never moved or removed) and gives the strip Account Types' look and fade-up. The count copies the counter that
// Account Types' chunk really runs on this site (its patched CountUp): 1.8 s, easeOutQuart, tabular figures with a
// min-width of the final text, starts once >= 30 % is in view and the strip is shown (opacity > .55, not behind the
// loading gate), final values at once under reduced motion. Same numbers, units and labels as the React row.
const STATS = [
  { start: 0, end: 6, decimals: 0, prefix: '', accent: 'Markets', label: 'Multi-Asset Range' },
  { start: 50, end: 20, decimals: 0, prefix: '< ', accent: 'ms', label: 'Execution Speed' },
  { start: 0.8, end: 0, decimals: 1, prefix: '', accent: 'pips', label: 'Raw Spreads' },
  { start: 0, end: 100, decimals: 0, prefix: '', accent: '%', label: 'Segregated Funds' },
];
const fmt = (d, v) => d.prefix + Math.abs(v).toFixed(d.decimals);
function counter(el, d) {
  const dur = 1800;
  let raf = 0, poll = 0, io = null, inView = false, started = false, last = '', was = 0;
  const reduce = window.__fxReduce || (window.__fxReduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches));
  el.style.fontVariantNumeric = 'tabular-nums'; el.style.whiteSpace = 'nowrap'; el.style.display = 'inline-block';
  el.style.minWidth = Math.max(1, fmt(d, d.end).length) + 'ch';
  const seen = () => {
    if (document.documentElement.classList.contains('fx-bg-wait')) return 0;
    let o = 1;
    for (let n = el, k = 0; n && k < 14; k++, n = n.parentElement) {
      const c = getComputedStyle(n);
      if (c.visibility === 'hidden' || c.display === 'none') return 0;
      o *= parseFloat(c.opacity); if (o <= 0.55) return o;
    }
    return o;
  };
  const stop = () => { clearInterval(poll); poll = 0; window.removeEventListener('fx:navgate', check); if (io) { io.disconnect(); io = null; } };
  const run = () => {
    if (started) return; started = true; stop();
    if (reduce) { el.textContent = fmt(d, d.end); return; }
    let t0 = null;
    const step = (now) => {
      if (t0 === null) t0 = now;
      const k = Math.min(1, Math.max(0, (now - t0) / dur)), z = 1 - Math.pow(1 - k, 4), txt = fmt(d, d.start + (d.end - d.start) * z);
      if (txt !== last) { el.textContent = txt; last = txt; }
      if (k < 1 && el.isConnected) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  function check() {
    if (!inView && !was) return;
    if (seen() > 0.55) return run();
    if (was && Date.now() - was > 1e4) { stop(); if (!started) { started = true; el.textContent = fmt(d, d.end); } }
  }
  if (!('IntersectionObserver' in window)) return run();
  window.addEventListener('fx:navgate', check);
  io = new IntersectionObserver((x) => {
    inView = x[0].isIntersecting;
    if (inView) { if (!was) was = Date.now(); check(); if (!started && !poll) poll = setInterval(check, 250); }
  }, { threshold: 0.3 });
  io.observe(el);
}
function mountStats(section) {
  const box = section.querySelector('.container-xl');
  if (!box || box.querySelector(':scope > .fxc-stats')) return;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const strip = document.createElement('div');
  strip.className = 'fxc-stats' + (reduce ? '' : ' fxc-stats--pre');
  const nums = STATS.map((d) => {
    const item = document.createElement('div'); item.className = 'fxc-stats__item';
    const value = document.createElement('div'); value.className = 'fxc-stats__value';
    const num = document.createElement('span'); num.className = 'fxc-stats__num';
    num.textContent = fmt(d, reduce ? d.end : d.start);
    const acc = document.createElement('span'); acc.className = 'fxc-stats__accent'; acc.textContent = d.accent;
    const label = document.createElement('div'); label.className = 'fxc-stats__label'; label.textContent = d.label;
    value.append(num, acc); item.append(value, label); strip.appendChild(item);
    return num;
  });
  box.appendChild(strip);
  nums.forEach((n, i) => counter(n, STATS[i]));
  if (reduce) return;
  // fade-up from opacity 0 / 30 px (the transition itself is in company-hero.css, same as Account Types' strip)
  strip.getBoundingClientRect();
  requestAnimationFrame(() => requestAnimationFrame(() => strip.classList.remove('fxc-stats--pre')));
}

const hasFiber = (n) => !!n && Object.keys(n).some((k) => k.startsWith('__reactFiber$'));
let startedAt = 0, retry = 0;
function tryStart() {
  if (!startedAt) startedAt = performance.now();
  clearTimeout(retry);
  const section = document.querySelector(SECTION);
  if (!section) { startedAt = 0; return; }
  if (section.querySelector(':scope > .fxc') || section.dataset.fxCompany) {
    // the stats strip again if a re-render dropped it
    if (hasFiber(section.querySelector(CONTENT))) mountStats(section);
    return;
  }
  if (hasFiber(section) && hasFiber(section.querySelector(CONTENT))) { section.dataset.fxCompany = '1'; startedAt = 0; mountStats(section); return build(section); }
  if (performance.now() - startedAt < 15000) { retry = setTimeout(tryStart, 200); return; }
  // fallback (review fix): React never hydrated the hero within 15 s (JS error or a very slow phone). The React row
  // is hidden by company-hero.css and stays at opacity 0 without React anyway, so add the strip now instead of leaving
  // an empty band. If React does hydrate later, the observer above still runs build(), and mountStats re-adds the
  // strip should React's recovery re-render drop it.
  mountStats(section);
}
// in-app navigation (Company from the menu, or back to it) brings a new hero without this file loading again
let navT = 0, navRaf = 0;
const scheduleStart = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; tryStart(); }); };
const start = () => {
  tryStart();
  new MutationObserver(() => { scheduleStart(); clearTimeout(navT); navT = setTimeout(scheduleStart, 150); }).observe(document.body, { childList: true, subtree: true });
};
const later = () => setTimeout(() => (window.requestIdleCallback || setTimeout)(start, { timeout: 1200 }), 300);
if (!window.__fxCompanyHero) {
  window.__fxCompanyHero = true;
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
}
