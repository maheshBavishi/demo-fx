// Stock page hero: animated layers over the owner's trading-floor artwork (see stock-hero.css for the full picture).
// Added only after React has hydrated the hero (inserting earlier causes React #418 and a section re-render), and
// again whenever in-app navigation brings a new Stock hero (fxlyf-site.js loads this file on such visits).
// Same layers as fxlyf-next-source/components/backgrounds/StockHeroBackdrop.tsx: keep both in step.
// Images + stock-art-data.js: fxlyf-next-source/scripts/build-stock-background.mjs.
// Nothing follows the mouse (owner, 2026-11-25: backgrounds must not change position with the mouse pointer).
import { STOCK_ART } from './stock-art-data.js';

const SECTION = '.marketHeroBanner-module-scss-module__3M-mGG__marketHeroSection';
const CONTENT = '.marketHeroBanner-module-scss-module__3M-mGG__contentAlignment';
const DIR = '/fx-bg/stock';
// phones (<= 540 px): small -1x.avif (or -1x.webp without AVIF); desktop keeps fast lossless .webp; fxlyf-bg-ready decodes the same files
const AVIF = window.CSS && CSS.supports && CSS.supports('background-image', 'image-set(url("/x.avif") type("image/avif") 1x)');
const EXT = window.matchMedia('(max-width: 540px)').matches ? (AVIF ? '-1x.avif' : '-1x.webp') : '.webp';
const COMPOSITE = window.matchMedia('(max-width: 540px)').matches ? (AVIF ? `${DIR}/stock-emblem-mobile.avif` : `${DIR}/stock-emblem-mobile.webp`) : (AVIF ? `${DIR}/stock-emblem.avif` : `${DIR}/stock-emblem.webp`);

function seeded(seed) {
  return (a, b) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a);
  };
}
const rnd = seeded(20261124);
const MOTES = Array.from({ length: 14 }, () => ({
  '--x': rnd(46, 98).toFixed(1) + '%', '--y': rnd(30, 92).toFixed(1) + '%', '--s': rnd(2, 4.4).toFixed(1) + 'px', '--mo': rnd(.3, .75).toFixed(2),
  '--mx': rnd(-40, 40).toFixed(0) + 'px', '--my': (-rnd(60, 160)).toFixed(0) + 'px', '--md': rnd(9, 16).toFixed(1) + 's', '--ml': (-rnd(0, 16)).toFixed(1) + 's',
}));
// star glints on the floating currency symbols and the arrow's tip (% of the emblem picture; same as the rebuild)
const ART_GLINTS = [[34.47, 27.73], [22.75, 42.58], [21.68, 59.08], [66.99, 23.14], [80.76, 39.06], [82.23, 48.14], [81.45, 55.86], [40.04, 81.45], [52.73, 80.18], [63.09, 79.79], [73.34, 32.23]]
  .map(([x, y]) => ({ '--x': x + '%', '--y': y + '%', '--gd': rnd(5.5, 9.5).toFixed(2) + 's', '--gl': (-rnd(0, 9)).toFixed(2) + 's' }));
const EMBLEM_MOTION = {
  apple: { fx: .15, fy: -.3, fr: .5, fd: 6.2, td: 8.4, fl: -1.3 },
  nvidia: { fx: -.35, fy: -.9, fr: -1, fd: 7.1, td: 9.6, fl: -3 },
  microsoft: { fx: .12, fy: -.28, fr: .4, fd: 6.8, td: 8.8, fl: -.6 },
  amazonCoin: { fx: .5, fy: -1, fr: -1.8, fd: 5.6, td: 7.9, fl: -2.2 },
  amazon: { fx: .14, fy: -.3, fr: .4, fd: 7.4, td: 10.2, fl: -4.1 },
  teslaCoin: { fx: -.45, fy: -1, fr: 1.8, fd: 5.9, td: 8.1, fl: -.9 },
  tesla: { fx: -.15, fy: -.35, fr: -.4, fd: 6.6, td: 9.3, fl: -2.7 },
};

const div = (cls, parent, tag = 'div') => { const d = document.createElement(tag); d.className = cls; if (parent) parent.appendChild(d); return d; };
const image = (cls, src) => { const i = new Image(); i.className = cls; i.alt = ''; i.decoding = 'sync'; i.draggable = false; i.src = src; return i; };
const ready = (img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve());

function backdrop(section) {
  const layer = div('stk');
  layer.setAttribute('aria-hidden', 'true');
  const stage = div('stk__stage', layer);
  // the picture is the very file the hero's ::before already shows (the browser's own image-set choice for this
  // screen, from fxlyf-bg-ready): no second size or format, nothing swapped. Unknown: no picture in the layer, the
  // ::before underneath stays the picture (2026-11-26; was srcset/sizes, which could pick another width).
  const shown = window.__fxBg && window.__fxBg.art(section, /\/stock-(?:bg-|mobile)/);
  let img = null;
  if (shown) {
    img = new Image();
    img.className = 'stk__img'; img.alt = ''; img.width = 1672; img.height = 941; img.decoding = 'async'; img.draggable = false;
    img.src = shown;
    stage.appendChild(img);
  }
  div('stk__pool', stage);
  const floor = div('stk__fx stk__fx--floor', stage); div('stk__ripple', floor); div('stk__ripple stk__ripple--b', floor);
  const panels = div('stk__fx stk__fx--panels', stage); div('stk__base', panels); div('stk__band', panels);
  const candles = div('stk__fx stk__fx--candles', stage); div('stk__base', candles); div('stk__band', candles);
  for (const m of MOTES) { const d = div('stk__mote', stage); for (const k in m) d.style.setProperty(k, m[k]); }
  div('stk__shade', layer);
  return { layer, img };
}

function emblems() {
  const art = div('stk-art', null, 'span');
  art.setAttribute('aria-hidden', 'true');
  const composite = image('stk-art__composite', COMPOSITE);
  art.appendChild(composite);
  div('stk-art__reflect', art, 'span');
  const base = image('stk-art__base', `${DIR}/stock-screen-base${EXT}`);
  art.appendChild(base);
  div('stk-art__arrow', art, 'span');
  div('stk-art__spark', div('stk-art__energy', art, 'span'), 'span');
  // the glass card: a sheen sweeping across it, rings pulsing out of its neon circles (clipped to the card)
  const card = div('stk-art__card', art, 'span');
  div('stk-art__sheen', card, 'span'); div('stk-art__ring', card, 'span'); div('stk-art__ring stk-art__ring--b', card, 'span'); div('stk-art__ring stk-art__ring--s', card, 'span');
  for (const g of ART_GLINTS) { const d = div('stk-art__glint', art, 'span'); for (const k in g) d.style.setProperty(k, g[k]); }
  const imgs = [base];
  for (const [name, b] of Object.entries(STOCK_ART)) {
    const m = EMBLEM_MOTION[name];
    const e = div(`stk-art__e stk-art__e--${name}`, art, 'span');
    Object.assign(e.style, { left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` });
    e.style.setProperty('--fx', m.fx); e.style.setProperty('--fy', m.fy); e.style.setProperty('--fr', m.fr);
    e.style.setProperty('--fd', `${m.fd}s`); e.style.setProperty('--td', `${m.td}s`); e.style.setProperty('--fl', `${m.fl}s`);
    const i = image('stk-art__img', `${DIR}/stock-screen-${name}${EXT}`);
    e.appendChild(i); imgs.push(i);
  }
  return { art, imgs, composite };
}

// The glass tags' prices tick a little around their printed value (decorative: the page has no market data feed).
// Only the text is changed (no new elements inside React's markup).
function quote(life, textNode, flashEl, pillEl, symbol, price, change, line) {
  if (!textNode) return;
  flashEl.classList.add('stk-q');
  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  let d = 0, timer = 0, flash = 0, visible = false;
  life.stops.push(() => { clearTimeout(timer); clearTimeout(flash); });
  const render = () => {
    const p = price * (1 + d), c = (p / (price / (1 + change / 100)) - 1) * 100;
    const pct = `${c >= 0 ? '+' : ''}${c.toFixed(2)}%`;
    if (line) textNode.nodeValue = `${symbol}: $${p.toFixed(2)} (${pct})`;
    else { textNode.nodeValue = `$${p.toFixed(2)}`; if (pillEl) pillEl.textContent = pct; }
  };
  const step = () => {
    const g = (Math.random() + Math.random() + Math.random() - 1.5) * 0.0011;
    const next = Math.max(-0.0035, Math.min(0.0035, d + g - d * 0.12));
    // no flash when the walk is held at its bound (value unchanged), as in the rebuild's StockQuote
    const dir = next > d ? 'up' : next < d ? 'down' : '';
    if (dir) flashEl.dataset.dir = dir; else delete flashEl.dataset.dir;
    d = next; render();
    clearTimeout(flash); flash = setTimeout(() => { delete flashEl.dataset.dir; }, 420);
    schedule();
  };
  // ticks only while visible, in a visible tab, without reduced motion; turning reduced motion on puts the printed value back
  const schedule = () => {
    clearTimeout(timer);
    if (rm.matches) { if (d) { d = 0; render(); } delete flashEl.dataset.dir; return; }
    if (visible && !document.hidden) timer = setTimeout(step, 1600 + Math.random() * 1800);
  };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); });
  io.observe(flashEl); life.observers.push(io);
  document.addEventListener('visibilitychange', schedule, { signal: life.ac.signal });
  rm.addEventListener('change', schedule, { signal: life.ac.signal });
}

// Everything one Stock visit sets up (observers, listeners, timers); torn down when in-app navigation removes the hero.
let current = null;
function teardown() {
  if (!current) return;
  current.ac.abort();
  current.observers.forEach((o) => o.disconnect());
  current.stops.forEach((f) => f());
  current = null;
}

function build(section) {
  teardown();
  const life = current = { section, ac: new AbortController(), observers: [], stops: [] };
  section.classList.add('fx-stock-hero');
  const { layer, img } = backdrop(section);
  // show the layer once its picture is decoded: the ::before picture underneath is the same file, so no pop
  // (then the pause state applies to the new animations at once, e.g. when the visitor has already scrolled away)
  // no picture known (its ::before has none): no layer, its veil and drift would not match the ::before
  // only once the picture is decoded; if it fails, no layer (the ::before shows the plain colour and veil alone)
  if (img) (img.decode ? img.decode() : new Promise((res, rej) => { img.onload = res; img.onerror = rej; })).then(() => { if (current !== life) return; section.insertBefore(layer, section.firstChild); life.apply(); }, () => {});

  const wrapper = section.querySelector('[class*="__imgWrapper"]');
  if (wrapper) {
    const { art, imgs, composite } = emblems();
    const put = () => { if (current !== life || wrapper.hasAttribute('data-stk-split')) return; wrapper.appendChild(art); wrapper.setAttribute('data-stk-split', ''); if (life.apply) life.apply(); };   // (apply is set at the end of build; it runs there for a synchronous insert)
    // The complete composite is the first frame. It is the same repaired base and cut-outs as the animated layers,
    // so revealing it cannot expose a placeholder or cause a late art swap.
    if (composite.complete && composite.naturalWidth > 0) put();
    else ready(composite).then(put);
    Promise.all(imgs.map(ready)).then(() => { if (current !== life) return; art.classList.add('stk-art--layers-ready'); });
  }

  const tl = section.querySelector('[class*="__cardTopLeft"] [class*="__cardValue"]');
  if (tl) quote(life, [...tl.childNodes].find((n) => n.nodeType === 3), tl, tl.querySelector('[class*="__up"]'), 'AAPL', 234.8, 1.64, false);
  const bl = section.querySelector('[class*="__cardBottomLeft"] [class*="__activityText"]');
  if (bl) quote(life, bl.firstChild && bl.firstChild.nodeType === 3 ? bl.firstChild : null, bl, null, 'NVDA', 138.5, 3.42, true);

  // pause the hero's own animations (fx-stk-*) off screen and in hidden tabs
  let visible = true;
  const apply = () => {
    const run = visible && !document.hidden;
    wrapper.classList.toggle('stk--paused', !run);
    for (const a of section.getAnimations({ subtree: true })) {
      if (!a.animationName || !a.animationName.startsWith('fx-stk-')) continue;
      if (run) a.play(); else a.pause();
    }
  };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; apply(); }, { rootMargin: '100px 0px' });
  io.observe(section); life.observers.push(io);
  document.addEventListener('visibilitychange', apply, { signal: life.ac.signal });
  // the layers arrive after their pictures decode: apply the current state to their animations too
  life.apply = apply;
  apply();   // layers inserted synchronously above get the current play / pause state too
}

// the Stock hero is the market hero that shows the stock emblem picture (other market pages reuse the class)
const hero = () => [...document.querySelectorAll(SECTION)].find((s) => s.querySelector('img[src*="/stock_3d"]'));
const hasFiber = (n) => !!n && Object.keys(n).some((k) => k.startsWith('__reactFiber$'));
let startedAt = 0, retry = 0;
function tryStart() {
  if (!startedAt) startedAt = performance.now();
  clearTimeout(retry);
  if (current && !current.section.isConnected) teardown(); // in-app navigation removed the previous Stock hero
  const section = hero();
  if (!section) { startedAt = 0; return; }
  if (section.querySelector(':scope > .stk') || section.dataset.fxStock) return;
  if (hasFiber(section) && hasFiber(section.querySelector(CONTENT))) { section.dataset.fxStock = '1'; startedAt = 0; return build(section); }
  if (performance.now() - startedAt < 60000) retry = setTimeout(tryStart, 200);   // was 15 s (slow phones hydrate later)
}
let navT = 0, navRaf = 0;
const scheduleStart = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; tryStart(); }); };
const start = () => {
  tryStart();
  // a new Stock hero (in-app navigation): tried at next frame, and again after the DOM settles
  new MutationObserver(() => { scheduleStart(); clearTimeout(navT); navT = setTimeout(scheduleStart, 150); }).observe(document.body, { childList: true, subtree: true });
};
if (!window.__fxStockHero) {
  window.__fxStockHero = true;
  // from DOMContentLoaded (was window load + 100 ms: a direct visit waited for every image / font on the page, and the
  // background gate keeps the page hidden until the layers are in)
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
}
