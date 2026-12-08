// Contact v4: generated smoked-glass and platinum artwork; the form has a soft neutral shadow.
// See contact-hero.css; the older radar and aurora effects are no longer rendered.
// Added only after React has hydrated the hero (inserting earlier causes React #418 and a section re-render), and
// again whenever in-app navigation brings a new Contact hero (fxlyf-site.js loads this file on such visits).
// Same layers and seeded values as fxlyf-next-source/components/backgrounds/ContactHeroBackground.tsx: keep in step.
// Images: fxlyf-next-source/scripts/build-contact-background-v3.mjs. Nothing follows the mouse (owner rule).
const SECTION = '.contactHero-module-scss-module__kCjsEG__contactHero';
const CONTENT = '.contactHero-module-scss-module__kCjsEG__grid';
const W = 1672, H = 941;

const CARD = '.contactHero-module-scss-module__kCjsEG__grid .contactHero-module-scss-module__kCjsEG__form';
// the card backlight follows the card's real box (on load and on resize, never per frame)
function placeHalo(section, halo) {
  const card = section.querySelector(CARD);
  if (!card) return;
  // layout position (offset chain), not getBoundingClientRect: the card slides in with a transform at load, and the
  // halo must sit where the card ends up, not where it is mid-entrance
  const set = () => {
    let x = 0, y = 0, n = card;
    while (n && n !== section) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    if (n !== section) { // section is not an offsetParent: subtract its own offsets
      const sx = section.offsetLeft, sy = section.offsetTop; let m = section.offsetParent, ax = sx, ay = sy;
      while (m) { ax += m.offsetLeft; ay += m.offsetTop; m = m.offsetParent; }
      x = 0; y = 0; n = card; while (n) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      x -= ax; y -= ay;
    }
    halo.style.setProperty('--hx', x + 'px'); halo.style.setProperty('--hy', y + 'px');
    halo.style.setProperty('--hw', card.offsetWidth + 'px'); halo.style.setProperty('--hh', card.offsetHeight + 'px');
  };
  set();
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(set); ro.observe(section); ro.observe(card); }
  else window.addEventListener('resize', set);
}

// ===== v4 scene animation (2026-12-02, owner: "add more animation properly", then "same animation on phone too, and
// make it perfect"). An art box with the shown picture's own size is laid exactly over it (laptop: cover, anchored
// bottom-right; phone portrait art: contain, anchored bottom-centre - the same as .cnt__img), so every effect sits on
// the artwork at every screen size. Positions below were MEASURED from the pictures' pixels (lime seams, highlights):
// a light sweep that only catches the glass (masked by the picture's own brightness), glints running exactly along
// each lime seam with a soft glow of the seam itself, breathing highlights, floor glints and slow dust.
// Only transform / opacity animate.
const ARTS = {
  land: { w: 1672, h: 941, fit: 'cover', sweep: [-700, 1900],
    seams: [
      [[700, 774], [760, 759], [820, 744], [880, 729], [940, 718], [1000, 702], [1060, 690]],
      [[980, 176], [1020, 162], [1060, 149], [1100, 135], [1140, 127], [1165, 123]],
      [[1440, 643], [1480, 624], [1520, 596], [1540, 578], [1560, 548], [1580, 531], [1605, 515]],
    ],
    specs: [[1460, 55, 120, 0], [1580, 18, 95, 2.2], [1655, 178, 70, 3.6], [1262, 660, 85, 1.1], [1252, 96, 60, 4.4], [830, 520, 55, 2.8]],
    floor: [1080, 862, 905, 620], motes: [760, 1660, 100, 780] },
  port: { w: 941, h: 1672, fit: 'contain', sweep: [-700, 1300],
    seams: [
      [[240, 1521], [300, 1501], [360, 1476], [420, 1450], [460, 1427], [500, 1413]],
      [[826, 1240], [846, 1230], [866, 1218], [886, 1206]],
    ],
    specs: [[740, 1378, 100, 0], [462, 1462, 75, 2.4], [928, 1338, 55, 3.8], [60, 905, 50, 1.3]],
    floor: [470, 1600, 1640, 440], motes: [40, 900, 1130, 1600] },
};
const madeKf = new Set();
// premium glint path (2026-12-02, owner: "more smooth and premium"): the measured seam points are joined by a
// Catmull-Rom curve (no corners), sampled by arc length, and the glint eases in, glides and eases out (sine in-out)
// over the first 34 % of the cycle; the head turns smoothly with the curve.
function seamKeyframes(name, pts) {
  if (madeKf.has(name)) return; madeKf.add(name);
  const P = [pts[0], ...pts, pts[pts.length - 1]], dense = [];
  for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < 8; k++) {
    const t = k / 8, t2 = t * t, t3 = t2 * t, p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
    const c = (j) => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
    dense.push([c(0), c(1)]);
  }
  dense.push(pts[pts.length - 1]);
  const cum = [0]; for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const L = cum[cum.length - 1], at = (d) => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const f = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
    return [dense[i - 1][0] + (dense[i][0] - dense[i - 1][0]) * f, dense[i - 1][1] + (dense[i][1] - dense[i - 1][1]) * f]; };
  const N = 28, fr = [];
  for (let n = 0; n <= N; n++) {
    const tau = n / N, e = 0.5 - 0.5 * Math.cos(Math.PI * tau), d = e * L;
    const [x, y] = at(d), [xa, ya] = at(Math.max(0, d - 6)), [xb, yb] = at(Math.min(L, d + 6));
    const ang = Math.atan2(yb - ya, xb - xa) * 180 / Math.PI;
    const op = tau < .14 ? Math.sin(tau / .14 * Math.PI / 2) : tau > .82 ? Math.cos((tau - .82) / .18 * Math.PI / 2) : 1;
    fr.push((tau * 34).toFixed(2) + '%{transform:translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + ang.toFixed(1) + 'deg);opacity:' + Math.max(0, op).toFixed(3) + '}');
  }
  const last = pts[pts.length - 1];
  fr.push('100%{transform:translate(' + last[0] + 'px,' + last[1] + 'px);opacity:0}');
  const st = document.createElement('style'); st.textContent = '@keyframes ' + name + '{' + fr.join('') + '}'; document.head.appendChild(st);
}
function buildArt(stage, src) {
  const kind = /portrait/.test(src) ? 'port' : 'land', A = ARTS[kind];
  const art = div('cnt__art cnt__art--' + kind, stage);
  art.style.width = A.w + 'px'; art.style.height = A.h + 'px';
  const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    art.style.setProperty('--k', (A.fit === 'cover' ? Math.max(w / A.w, h / A.h) : Math.min(w / A.w, h / A.h)).toFixed(5)); };
  fit();
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(stage); else window.addEventListener('resize', fit);
  // 1) light sweep over the glass (the picture's own brightness is the mask)
  const sheen = div('cnt__sheen', art, 'div', { '--src': 'url("' + src + '")', '--sx0': A.sweep[0] + 'px', '--sx1': A.sweep[1] + 'px' });
  div('cnt__band', sheen); div('cnt__band cnt__band--b', sheen);
  // 2) a glint exactly along every lime seam, plus the seam's own soft glow
  A.seams.forEach((pts, i) => {
    const name = 'cnt-seam-' + kind + '-' + i; seamKeyframes(name, pts);
    const d = (0.8 + i * (10 / A.seams.length)).toFixed(2) + 's';
    div('cnt__seam', art, 'div', { '--kf': name, '--sd': d });
    const [x0, y0] = pts[0], [x1, y1] = pts[pts.length - 1], len = Math.hypot(x1 - x0, y1 - y0);
    div('cnt__seamglow', art, 'div', { '--x': ((x0 + x1) / 2) + 'px', '--y': ((y0 + y1) / 2) + 'px', '--w': (len + 60).toFixed(0) + 'px',
      '--a': (Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI).toFixed(1) + 'deg', '--sd': d });
  });
  // 3) breathing highlights
  A.specs.forEach(([x, y, r, d]) => div('cnt__spec', art, 'div', { '--x': x + 'px', '--y': y + 'px', '--r': r + 'px', '--sd': d + 's' }));
  // 4) floor glints
  const [fx, fy, fy2, span] = A.floor;
  div('cnt__floor', art, 'div', { '--x': fx + 'px', '--y': fy + 'px', '--span': span + 'px' });
  div('cnt__floor cnt__floor--b', art, 'div', { '--x': (fx + 120) + 'px', '--y': fy2 + 'px', '--span': (span * .8).toFixed(0) + 'px' });
  // 5) slow dust in the light
  const [mx0, mx1, my0, my1] = A.motes;
  for (let i = 0; i < 10; i++) {
    const x = mx0 + ((i * 0.618034) % 1) * (mx1 - mx0), y = my0 + ((i * 0.41421 + .17) % 1) * (my1 - my0);
    div('cnt__mote', art, 'div', { '--x': x.toFixed(0) + 'px', '--y': y.toFixed(0) + 'px', '--md': (17 + (i % 5) * 2.6).toFixed(1) + 's', '--ml': (-(i * 2.3) % 19).toFixed(1) + 's',
      '--mx': ((i % 2 ? 1 : -1) * (10 + (i % 4) * 6)) + 'px', '--my': (-(40 + (i % 3) * 25)) + 'px', '--ms': (1.6 + (i % 3) * .7).toFixed(1) + 'px' });
  }
}

const div = (cls, parent, tag = 'div', vars) => {
  const d = document.createElement(tag); if (cls) d.className = cls;
  if (vars) for (const k in vars) d.style.setProperty(k, vars[k]);
  if (parent) parent.appendChild(d); return d;
};

function build(section) {
  section.classList.add('fx-contact-hero');
  const layer = div('cnt');
  layer.setAttribute('aria-hidden', 'true');
  const stage = div('cnt__stage', layer);
  // the picture is the very file the hero's ::before already shows (the browser's own image-set choice for this
  // screen, from fxlyf-bg-ready): no second size or format, nothing swapped. Unknown: no picture in the layer, the
  // ::before underneath stays the picture (2026-11-26; was srcset/sizes, which could pick another width).
  const shown = window.__fxBg && window.__fxBg.art(section, /\/contact-premium-v4-/);
  let img = null;
  if (shown) {
    img = new Image();
    img.className = 'cnt__img'; img.alt = ''; img.width = W; img.height = H; img.decoding = 'async'; img.draggable = false;
    img.src = shown;
    stage.appendChild(img);
  }
  // v2b: pulse rings from the signal source, a glint down the light beam, embers; the card backlight sits outside
  // the stage (it follows the card, not the picture's drift)
  // v3 (2026-12-02): the radar pulse rings and the old beam glint are gone (the picture is a lit studio scene now)
  if (img) buildArt(stage, shown);
  placeHalo(section, div('cnt__halo', layer));
  div('cnt__grain', layer);
  div('cnt__shade', layer);
  // show the layer once its picture is decoded: the first-paint ::before picture underneath is the same, so no pop
  const insert = () => { if (section.isConnected) section.insertBefore(layer, section.firstChild); };
  // no picture known (its ::before has none): no layer, its veil and drift would not match the ::before
  if (!img) return;
  // only once the picture is decoded; if it fails, no layer (the ::before shows the plain colour and veil alone)
  if (img.decode) img.decode().then(insert, () => {}); else img.onload = insert;
}

// ===== Stats strip in the Account Types look (2026-11-30, owner: "same stats strip set up into contact page"), the
// same way as the Company and Partners pages (fx-bg/company/company-hero.js, fx-bg/partner/partner-hero.js).
// Account Types has a full-width strip under both hero columns whose numbers count in. This builds the same strip
// (plain, non-React) at the end of the hero's .container-xl after React has hydrated the hero (inserting earlier causes
// React #418): under the text AND the message form. contact-hero.css hides the React row (never moved or removed) and
// gives this strip Account Types' look and fade-up. The count copies the counter Account Types' chunk really runs on
// this site (its patched CountUp): 1.8 s, easeOutQuart, tabular figures with a min-width of the final text, starts once
// >= 30 % is in view and the strip is shown (opacity > .55, not behind the loading gate), once; final values at once
// under reduced motion. Same values and labels as the React row: "< 3 mins" counts < 9 -> < 3 (same width all the way,
// so "mins" never moves), "24 / 5" counts 0 -> 24 with "/ 5" as the lime accent, "100%" counts 0 -> 100.
const STATS = [
  { start: 9, end: 3, decimals: 0, prefix: '< ', accent: 'mins', label: 'Avg Response Time' },
  { start: 0, end: 24, decimals: 0, prefix: '', accent: '/ 5', label: 'Multi-Language Desk' },
  { start: 0, end: 100, decimals: 0, prefix: '', accent: '%', label: 'Direct Human Support' },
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
  if (!box || box.querySelector(':scope > .fxct-stats')) return;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const strip = document.createElement('div');
  strip.className = 'fxct-stats' + (reduce ? '' : ' fxct-stats--pre');
  const nums = STATS.map((d) => {
    const item = document.createElement('div'); item.className = 'fxct-stats__item';
    const value = document.createElement('div'); value.className = 'fxct-stats__value';
    const num = document.createElement('span'); num.className = 'fxct-stats__num';
    num.textContent = fmt(d, reduce ? d.end : d.start);
    const acc = document.createElement('span'); acc.className = 'fxct-stats__accent'; acc.textContent = d.accent;
    const label = document.createElement('div'); label.className = 'fxct-stats__label'; label.textContent = d.label;
    value.append(num, acc); item.append(value, label); strip.appendChild(item);
    return num;
  });
  box.appendChild(strip);
  nums.forEach((n, i) => counter(n, STATS[i]));
  if (reduce) return;
  // fade-up from opacity 0 / 30 px (the transition itself is in contact-hero.css, same as Account Types' strip)
  strip.getBoundingClientRect();
  requestAnimationFrame(() => requestAnimationFrame(() => strip.classList.remove('fxct-stats--pre')));
}

const hasFiber = (n) => !!n && Object.keys(n).some((k) => k.startsWith('__reactFiber$'));
let startedAt = 0, retry = 0;
function tryStart() {
  if (!startedAt) startedAt = performance.now();
  clearTimeout(retry);
  const section = document.querySelector(SECTION);
  if (!section) { startedAt = 0; return; }
  if (section.querySelector(':scope > .cnt') || section.dataset.fxContact) {
    // the stats strip again if a re-render dropped it
    if (hasFiber(section.querySelector(CONTENT))) mountStats(section);
    return;
  }
  if (hasFiber(section) && hasFiber(section.querySelector(CONTENT))) { section.dataset.fxContact = '1'; startedAt = 0; mountStats(section); return build(section); }
  if (performance.now() - startedAt < 15000) { retry = setTimeout(tryStart, 200); return; }
  // fallback: React never hydrated the hero within 15 s (JS error or a very slow phone). The React row is hidden by
  // contact-hero.css, so add the strip now instead of leaving an empty band. If React does hydrate later, the branch
  // above still runs build(), and mountStats re-adds the strip should React's recovery re-render drop it.
  mountStats(section);
}
// in-app navigation (Contact from the menu, or back to it) brings a new hero without this file loading again
let navT = 0, navRaf = 0;
const scheduleStart = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; tryStart(); }); };
const start = () => {
  tryStart();
  new MutationObserver(() => { scheduleStart(); clearTimeout(navT); navT = setTimeout(scheduleStart, 150); }).observe(document.body, { childList: true, subtree: true });
};
const later = () => setTimeout(() => (window.requestIdleCallback || setTimeout)(start, { timeout: 1200 }), 300);
if (!window.__fxContactHero) {
  window.__fxContactHero = true;
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
}
