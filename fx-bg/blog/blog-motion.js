// Blog hero background motion (2026-11-28): adds the light layer over the owner's emerald page-fold artwork (see
// blog-motion.css). Inserted only after React has hydrated the hero (earlier would cause React #418 and a section
// re-render), and again whenever in-app navigation brings a new Blog hero (fxlyf-site.js loads this file on such
// visits). Values that look random come from a fixed seed. Nothing follows the mouse (owner rule).
const SECTION = '.blogHero-module-scss-module__TTXdiG__blogBanner';

function seeded(seed) {
  return (a, b) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a);
  };
}
const rnd = seeded(20261128);
// motes over the lit fold (stage %), rising slowly
const MOTES = Array.from({ length: 12 }, () => ({
  '--x': rnd(52, 97).toFixed(1) + '%', '--y': rnd(22, 92).toFixed(1) + '%', '--s': rnd(2, 4.2).toFixed(1) + 'px', '--mo': rnd(.3, .7).toFixed(2),
  '--mx': rnd(-30, 30).toFixed(0) + 'px', '--my': (-rnd(60, 150)).toFixed(0) + 'px', '--md': rnd(10, 17).toFixed(1) + 's', '--ml': (-rnd(0, 17)).toFixed(1) + 's',
}));

const div = (cls, parent, vars) => {
  const d = document.createElement('div'); d.className = cls;
  if (vars) for (const k in vars) d.style.setProperty(k, vars[k]);
  if (parent) parent.appendChild(d); return d;
};

function build(section) {
  const layer = div('fxbm');
  layer.setAttribute('aria-hidden', 'true');
  const stage = div('fxbm__stage', layer);
  const paper = div('fxbm__paper', stage); div('fxbm__shine', paper);
  const rim = div('fxbm__rim', stage); div('fxbm__rim-glow', rim); div('fxbm__run', rim);
  div('fxbm__curl', stage);
  for (const m of MOTES) div('fxbm__mote', stage, m);
  section.insertBefore(layer, section.firstChild);
}

const hasFiber = (n) => !!n && Object.keys(n).some((k) => k.startsWith('__reactFiber$'));
// the deepest last element React rendered (the Blog hero's own script appends parts React does not know)
const lastReact = (el) => { let x = el; for (;;) { let c = x.lastElementChild; while (c && !hasFiber(c)) c = c.previousElementSibling; if (!c) return x; x = c; } };
let startedAt = 0, retry = 0;
function tryStart() {
  if (!startedAt) startedAt = performance.now();
  clearTimeout(retry);
  const section = document.querySelector(SECTION);
  if (!section) { startedAt = 0; return; }
  if (section.querySelector(':scope > .fxbm')) return;
  if (hasFiber(section) && hasFiber(lastReact(section)) && section.firstElementChild && hasFiber(section.firstElementChild)) { startedAt = 0; return build(section); }
  if (performance.now() - startedAt < 15000) retry = setTimeout(tryStart, 200);
}
let navT = 0;
const start = () => {
  tryStart();
  new MutationObserver(() => { tryStart(); clearTimeout(navT); navT = setTimeout(tryStart, 150); }).observe(document.body, { childList: true, subtree: true });
};
if (!window.__fxBlogMotion) {
  window.__fxBlogMotion = true;
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
}
