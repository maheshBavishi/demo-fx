// Commodities page hero: animated layer over the owner's copper-contour artwork (see commodities-hero.css).
// Added only after React has hydrated the hero (inserting earlier causes React #418 and a section re-render), and
// again whenever in-app navigation brings a new Commodities hero (fxlyf-site.js loads this file on such visits).
// Same markup as fxlyf-next-source/components/backgrounds/CommoditiesHeroBackground.tsx: keep both in step.
const SECTION = '.marketHeroBanner-module-scss-module__3M-mGG__marketHeroSection';
const CONTENT = '.marketHeroBanner-module-scss-module__3M-mGG__contentAlignment';
const NS = 'http://www.w3.org/2000/svg';
const W = 1672, H = 941; // artwork coordinates
// the copper glow points of the artwork (measured on the source)
const POINTS = [[717, 511], [745, 649], [791, 755], [1258, 456], [1608, 360], [1554, 586], [1483, 784], [1097, 866]];
// straight copper lines of the sky (measured on the artwork): a comet runs along each [x1, y1, x2, y2, seconds, delay]
const COMETS = [[1030, 497, 1690, 380, 9, 2], [610, 441, 975, 371, 11, 5.5], [660, 509, 830, 521, 8, 3.8], [1470, 582, 1645, 591, 10, 7], [860, 516, 995, 481, 12, 9]];
// meteors: start point (% of the artwork), path length (% of its width), angle, seconds, delay
const METEORS = [[96, 6, 24, -18, 14, 4], [84, 15, 20, -22, 21, 11], [71, 3, 26, -15, 27, 19]];
// star glints: bright spots on the copper lines (picked from com-lines.webp)
const GLINTS = [[689, 656], [775, 542], [869, 814], [884, 639], [963, 559], [1054, 835], [1244, 891], [1505, 864], [1586, 764], [1648, 640], [1400, 431], [880, 386]];

function seeded(seed) {
  return (a, b) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a);
  };
}
const rnd = seeded(20261124);
const POINT_DATA = POINTS.map(([x, y]) => ({ x, y, pd: rnd(2.6, 4.8).toFixed(2) + 's', pl: (-rnd(0, 5)).toFixed(2) + 's', fd: rnd(6, 11).toFixed(2) + 's', fl: (-rnd(0, 11)).toFixed(2) + 's' }));
const pc = (v) => v.toFixed(3) + '%';
const COMET_DATA = COMETS.map(([x1, y1, x2, y2, d, l]) => {
  const len = Math.hypot(x2 - x1, y2 - y1), head = 140;
  return { '--x': pc(x1 / W * 100), '--y': pc(y1 / H * 100), '--w': pc(len / W * 100), '--a': (Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI).toFixed(2) + 'deg',
    '--hw': pc(head / len * 100), '--tr': pc(len / head * 100), '--d': d + 's', '--l': l + 's' };
});
const METEOR_DATA = METEORS.map(([x, y, w, a, d, l]) => ({ '--x': (x - w) + '%', '--y': y + '%', '--w': w + '%', '--a': a + 'deg', '--d': d + 's', '--l': l + 's' }));
const GLINT_DATA = GLINTS.map(([x, y]) => ({ '--x': pc(x / W * 100), '--y': pc(y / H * 100), '--gd': rnd(5, 9.5).toFixed(2) + 's', '--gl': (-rnd(0, 9)).toFixed(2) + 's' }));
const EMBERS = Array.from({ length: 22 }, () => ({
  '--x': rnd(44, 98).toFixed(1) + '%', '--y': rnd(58, 98).toFixed(1) + '%', '--s': rnd(2, 4.6).toFixed(1) + 'px', '--eo': rnd(.35, .85).toFixed(2),
  '--ex': rnd(-30, 50).toFixed(0) + 'px', '--ey': (-rnd(90, 220)).toFixed(0) + 'px', '--ed': rnd(7, 14).toFixed(1) + 's', '--el': (-rnd(0, 14)).toFixed(1) + 's',
}));
// stars in the dark sky, top right (drawn after the embers so the earlier values stay the same; as in the rebuild)
const STARS = Array.from({ length: 18 }, () => ({
  '--x': rnd(56, 98).toFixed(1) + '%', '--y': rnd(2, 36).toFixed(1) + '%', '--s': rnd(1.6, 3.4).toFixed(1) + 'px', '--so': rnd(.35, .9).toFixed(2),
  '--sd': rnd(3, 7).toFixed(1) + 's', '--sl': (-rnd(0, 7)).toFixed(1) + 's',
}));

const div = (cls, parent, vars, tag) => {
  const d = document.createElement(tag || 'div'); if (cls) d.className = cls;
  if (vars) for (const k in vars) d.style.setProperty(k, vars[k]);
  if (parent) parent.appendChild(d); return d;
};
const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };

function build(section) {
  const layer = div('cmf');
  layer.setAttribute('aria-hidden', 'true');
  const par = div('cmf__par', layer);   // kept as a plain wrapper (same markup as the rebuild)
  const stage = div('cmf__stage', par);
  // the picture is the very file the hero's ::before already shows (the browser's own image-set choice for this
  // screen, from fxlyf-bg-ready): no second size or format, nothing swapped. Unknown: no picture in the layer, the
  // ::before underneath stays the picture (2026-11-26; was srcset/sizes, which picked another file).
  const shown = window.__fxBg && window.__fxBg.art(section, /\/com-bg/);
  let img = null;
  if (shown) {
    img = new Image();
    img.className = 'cmf__img'; img.alt = ''; img.decoding = 'async'; img.width = W * 2; img.height = H * 2;
    img.src = shown;
    stage.appendChild(img);
  }
  const fx = div('cmf__fx', stage);
  const sky = div('cmf__sky', fx);
  div('cmf__haze cmf__haze--a', sky); div('cmf__haze cmf__haze--b', sky); div('cmf__storm', sky);
  for (const s of STARS) div('cmf__star', sky, s);
  for (const m of METEOR_DATA) div('', div('cmf__meteor', fx, m), null, 'i');
  div('cmf__glow', fx);
  div('', div('cmf__dunes', fx), null, 'i');
  const plain = div('cmf__plain', fx); div('', plain, null, 'i'); div('', plain, null, 'i');
  const flow = div('cmf__flow', fx);
  div('cmf__flow-base', flow); div('cmf__pulse', flow); div('cmf__pulse cmf__pulse--2', flow);
  div('cmf__orbit-arm', div('cmf__orbit', flow));
  for (const c of COMET_DATA) div('', div('cmf__comet', flow, c), null, 'i');

  const svg = el('svg', { class: 'cmf__svg', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', focusable: 'false' }, fx);
  const defs = el('defs', {}, svg);
  const pt = el('radialGradient', { id: 'cmf-pt' }, defs);
  el('stop', { offset: '0', 'stop-color': '#ffe2b0', 'stop-opacity': '.95' }, pt);
  el('stop', { offset: '.3', 'stop-color': '#ff9a48', 'stop-opacity': '.45' }, pt);
  el('stop', { offset: '1', 'stop-color': '#ff7a2a', 'stop-opacity': '0' }, pt);
  const fl = el('radialGradient', { id: 'cmf-flare' }, defs);
  el('stop', { offset: '0', 'stop-color': '#fff6e6', 'stop-opacity': '1' }, fl);
  el('stop', { offset: '.35', 'stop-color': '#ffc27a', 'stop-opacity': '.55' }, fl);
  el('stop', { offset: '1', 'stop-color': '#ff8a3a', 'stop-opacity': '0' }, fl);
  for (const p of POINT_DATA) {
    const g = el('circle', { class: 'cmf__pt-glow', cx: p.x, cy: p.y, r: 16 }, svg);
    g.style.setProperty('--pd', p.pd); g.style.setProperty('--pl', p.pl);
    const f = el('ellipse', { class: 'cmf__pt-flare', cx: p.x, cy: p.y, rx: 70, ry: 2.2 }, svg);
    f.style.setProperty('--fd', p.fd); f.style.setProperty('--fl', p.fl);
    el('circle', { class: 'cmf__pt-core', cx: p.x, cy: p.y, r: 1.6 }, svg);
  }
  for (const g of GLINT_DATA) div('cmf__glint', fx, g);
  for (const e of EMBERS) div('cmf__ember', fx, e);
  div('cmf__shade', layer);

  // show the layer once its picture is decoded: the ::before picture underneath is the same, so no pop
  const insert = () => section.insertBefore(layer, section.firstChild);
  // no picture known (its ::before has none): no layer, its veil and drift would not match the ::before
  if (!img) return;
  // only once the picture is decoded; if it fails, no layer (the ::before shows the plain colour and veil alone)
  if (img.decode) img.decode().then(insert, () => {}); else img.onload = insert;
  // no pointer parallax: the owner wants the background to stay put when the mouse moves (2026-11-25)
}

// the Commodities hero is the market hero that shows the commodities artwork (other market pages reuse the class)
const hero = () => [...document.querySelectorAll(SECTION)].find((s) => s.querySelector('img[src*="/commodities-img"]'));
const hasFiber = (n) => !!n && Object.keys(n).some((k) => k.startsWith('__reactFiber$'));
let startedAt = 0, retry = 0;
function tryStart() {
  if (!startedAt) startedAt = performance.now();
  clearTimeout(retry);
  const section = hero();
  if (!section) { startedAt = 0; return; }
  if (section.querySelector(':scope > .cmf') || section.dataset.fxCommodities) return;
  if (hasFiber(section) && hasFiber(section.querySelector(CONTENT))) { section.dataset.fxCommodities = '1'; startedAt = 0; return build(section); }
  if (performance.now() - startedAt < 15000) retry = setTimeout(tryStart, 200);
}
let navT = 0, navRaf = 0;
const scheduleStart = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; tryStart(); }); };
const start = () => {
  tryStart();
  new MutationObserver(() => { scheduleStart(); clearTimeout(navT); navT = setTimeout(scheduleStart, 150); }).observe(document.body, { childList: true, subtree: true });
};
const later = () => setTimeout(() => (window.requestIdleCallback || setTimeout)(start, { timeout: 1200 }), 300);
if (!window.__fxCommoditiesHero) {
  window.__fxCommoditiesHero = true;
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
}
