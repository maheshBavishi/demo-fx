// Partners (Introducing Broker) hero: stats strip in the Account Types look (2026-11-30, owner: "same stats strip set
// up into partners page"), the same way as the Company page (fx-bg/company/company-hero.js).
// Account Types has a full-width strip under both hero columns whose numbers count in. This builds the same strip
// (plain, non-React) at the end of the hero's .container-xl after React has hydrated the hero (inserting earlier causes
// React #418). partner-hero.css hides the React row (never moved or removed) and gives this strip Account Types' look
// and fade-up. The count copies the counter Account Types' chunk really runs on this site (its patched CountUp): 1.8 s,
// easeOutQuart, tabular figures with a min-width of the final text, starts once >= 30 % is in view and the strip is
// shown (opacity > .55, not behind the loading gate), once; final values at once under reduced motion.
// Same values and labels as the React row: "80%" counts 0 -> 80, "0s" counts 9 -> 0, the words "Instant" and
// "Unlimited" only fade up with the strip.
const SECTION = '.introducingHero-module-scss-module__DQ8N8G__introducingHero';
const CONTENT = '.introducingHero-module-scss-module__DQ8N8G__heroInner';
const STATS = [
  { start: 0, end: 80, decimals: 0, prefix: '', accent: '%', label: 'Max Rebate Share' },
  { word: 'Instant', label: 'IB Account Setup' },
  { start: 9, end: 0, decimals: 0, prefix: '', accent: 's', label: 'Payout Latency' },
  { word: 'Unlimited', label: 'Earning Potential' },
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
  if (!box || box.querySelector(':scope > .fxp-stats')) return;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const strip = document.createElement('div');
  strip.className = 'fxp-stats' + (reduce ? '' : ' fxp-stats--pre');
  const counted = [];
  STATS.forEach((d) => {
    const item = document.createElement('div'); item.className = 'fxp-stats__item' + (d.word ? ' fxp-stats__item--word' : '');
    const value = document.createElement('div'); value.className = 'fxp-stats__value';
    const num = document.createElement('span'); num.className = 'fxp-stats__num';
    if (d.word) num.textContent = d.word;
    else { num.textContent = fmt(d, reduce ? d.end : d.start); counted.push([num, d]); }
    value.appendChild(num);
    // words get an empty (zero-width) accent so their line box, and so their label, sits level with the counted items
    if (d.accent || d.word) { const acc = document.createElement('span'); acc.className = 'fxp-stats__accent'; acc.textContent = d.accent || '​'; value.appendChild(acc); }
    const label = document.createElement('div'); label.className = 'fxp-stats__label'; label.textContent = d.label;
    item.append(value, label); strip.appendChild(item);
  });
  box.appendChild(strip);
  counted.forEach(([n, d]) => counter(n, d));
  if (reduce) return;
  // fade-up from opacity 0 / 30 px (the transition itself is in partner-hero.css, same as Account Types' strip)
  strip.getBoundingClientRect();
  requestAnimationFrame(() => requestAnimationFrame(() => strip.classList.remove('fxp-stats--pre')));
}

const hasFiber = (n) => !!n && Object.keys(n).some((k) => k.startsWith('__reactFiber$'));
let startedAt = 0, retry = 0;
function tryStart() {
  if (!startedAt) startedAt = performance.now();
  clearTimeout(retry);
  const section = document.querySelector(SECTION);
  if (!section) { startedAt = 0; return; }
  if (section.dataset.fxPartnerStats) {
    // the stats strip again if a re-render dropped it
    if (hasFiber(section.querySelector(CONTENT))) mountStats(section);
    return;
  }
  if (hasFiber(section) && hasFiber(section.querySelector(CONTENT))) { section.dataset.fxPartnerStats = '1'; startedAt = 0; return mountStats(section); }
  if (performance.now() - startedAt < 15000) { retry = setTimeout(tryStart, 200); return; }
  // fallback: React never hydrated the hero within 15 s (JS error or a very slow phone). The React row is hidden by
  // partner-hero.css, so add the strip now instead of leaving an empty band; mountStats re-adds it should React's
  // recovery re-render drop it.
  mountStats(section);
}
// in-app navigation (Partners from the menu, or back to it) brings a new hero without this file loading again
let navT = 0, navRaf = 0;
const scheduleStart = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; tryStart(); }); };
const start = () => {
  tryStart();
  new MutationObserver(() => { scheduleStart(); clearTimeout(navT); navT = setTimeout(scheduleStart, 150); }).observe(document.body, { childList: true, subtree: true });
};
if (!window.__fxPartnerHero) {
  window.__fxPartnerHero = true;
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
}
