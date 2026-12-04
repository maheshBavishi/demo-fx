const mounted = new Map();
const hasFiber = (el) => Object.keys(el).some((k) => k.startsWith('__reactFiber$'));
// the deepest last element React rendered (elements a page script appended, e.g. the Blog hero's stats row, have no fiber)
const lastElement = (el) => {
  let x = el;
  for (;;) { let c = x.lastElementChild; while (c && !hasFiber(c)) c = c.previousElementSibling; if (!c) return x; x = c; }
};
// Start-up is spread out (2026-11-26): setting up a WebGL background (context, shader compile, first frame) waits on
// the graphics card; mounting every background of a page in one go made one long main-thread task (Account Types:
// 140 ms on a desktop, measured up to 750 ms with a busy GPU), during which a click or scroll waited. Now: ONE
// background per idle moment, never while the page is being scrolled, the next one at the following idle moment.
// Except the first screen's own background (2026-11-26, see firstScreen below): it is part of the page's first view.
let startedAt = 0, retry = 0, idle = 0, lastScroll = -1e9, farT = 0, farPending = false;
// Only backgrounds near the screen are set up (2026-11-28, Blog: the closing section's grid, ~4 screens down, was set
// up during the hero's entrance - a 160-230 ms main-thread stall that made the hero picture jump). A section further
// than ~1.5 screens away waits until a scroll ends near it (that waiting does not count toward the 15 s limit).
const near = (el) => { const r = el.getBoundingClientRect(), h = innerHeight; return r.top < h * 2.5 && r.bottom > -h * 1.5; };
addEventListener('scroll', () => {
  lastScroll = performance.now();
  if (farPending) { clearTimeout(farT); farT = setTimeout(() => { farPending = false; startedAt = 0; schedule(0); }, 350); }
}, { passive: true });
function schedule(ms) {
  clearTimeout(retry);
  retry = setTimeout(() => { idle = (window.requestIdleCallback || ((f) => setTimeout(f, 1)))(scan, { timeout: 1000 }); }, ms);
}
function candidates() {
  const out = [];
  for (const r of RULES) {
    const suf = '__' + r.block;
    for (const el of document.querySelectorAll('[class*="' + suf + '"]')) {
      if (mounted.has(el) || ![...el.classList].some((c) => c.endsWith(suf)) || el.closest('header, footer, [data-fx-bg-probe]')) continue;
      if (el.parentElement && el.parentElement.closest('.fx-bg-host')) continue;
      out.push([el, r]);
    }
  }
  return out;
}
function mountOne(el, r, now) {
  const stop = mountFxBackground(el, { scene: r.scene, intensity: r.intensity ?? undefined, quiet: r.quiet });
  const w = el.querySelector(':scope > .fx-bg');
  if (w) { w.classList.add('fx-bg--' + r.overlay); if (now) w.classList.add('fx-bg--now', 'is-live'); }
  mounted.set(el, stop);
}
function scan() {
  if (!startedAt) startedAt = performance.now();
  if (performance.now() - lastScroll < 300) { startedAt += 200; schedule(200); return; }   // scrolling: wait, without counting it
  let waiting = false, done = false;
  for (const [host, stop] of mounted) if (!host.isConnected) { stop(); mounted.delete(host); }
  for (const [el, r] of candidates()) {
    if (hiddenHost.has(el)) continue;
    if (!near(el)) { farPending = true; continue; }
    if (done || !hasFiber(el) || (!hasFiber(lastElement(el)) && performance.now() - startedAt < 5000)) { waiting = true; continue; }
    // a layer the page's CSS hides (e.g. Partners, Blog, the picture pages) is not started at all: no WebGL work
    if (layerHidden(el)) { hiddenHost.add(el); continue; }
    mountOne(el, r, false);
    done = true;   // the next background at the next idle moment
  }
  if (waiting && performance.now() - startedAt < 15000) schedule(done ? 0 : 200);
}
// The first screen's own animated background (2026-11-26): mounted as soon as its section belongs to React (hydrated
// on a direct visit; at once after an in-app navigation, from the mutation callback, i.e. before that frame is
// painted), drawn right away and shown without the fade-in, so the page's content and its background appear in the
// same frame (fxlyf-bg-ready waits for it on a direct visit). Not for: a layer the page's CSS hides (its picture is the
// background there), and Home's candle chart (it starts empty and builds up: its first frame is the picture alone).
// React marks a DOM node with its fiber while rendering, before that render is committed (hydration is time-sliced and
// can restart, and would then meet a node it did not expect). React's own "is this fiber mounted" test: a fiber with
// no alternate is still being inserted or hydrated while it or an ancestor carries Placement (2) | Hydrating (4096);
// a committed tree leads up to the HostRoot (tag 3).
function committed(el) {
  const k = Object.keys(el).find((x) => x.startsWith('__reactFiber$')); if (!k) return false;
  let node = el[k];
  if (!node.alternate) { let f = node; while (f) { if (f.flags & 4098) return false; node = f; f = f.return; } }
  else while (node.return) node = node.return;
  return node.tag === 3;
}
const hiddenHost = new WeakSet();   // sections whose layer the page's CSS hides (their picture is the background)
// does the page's CSS hide this section's background layer? (a probe element with the layer's class, removed at once)
function layerHidden(el) {
  const probe = document.createElement('div'); probe.className = 'fx-bg';
  el.insertBefore(probe, el.firstChild); const hidden = getComputedStyle(probe).display === 'none'; probe.remove();
  return hidden;
}
function firstScreen(now) {
  let pending = false, handled = false;
  for (const [el, r] of candidates()) {
    if (r.block === 'herobanner' || hiddenHost.has(el) || el.getBoundingClientRect().top >= innerHeight) continue;
    // (not committed after 3 s: React keeps no such marks in this build - fall back to the fiber marks alone)
    if (!hasFiber(el) || !hasFiber(lastElement(el)) || (!committed(el) && performance.now() < firstUntil - 12000)) { pending = true; continue; }
    const hidden = layerHidden(el);
    handled = true;
    if (hidden) { hiddenHost.add(el); continue; }
    mountOne(el, r, now);
  }
  return { pending, handled };
}
let timer = 0, path = '', firstUntil = 0, pend = false, pollT = 0, navNow = false, navSeen = true;
function early() {   // until the first screen's background is in: at each DOM change, and every 50 ms (15 s at most)
  clearTimeout(pollT); pollT = 0;
  if (!firstUntil) firstUntil = performance.now() + 15000;
  // without the fade only when the page and its scene appear together: in-app navigation (mounted before that frame
  // is painted) or a direct visit whose page is still held hidden by fxlyf-bg-ready until the scene is drawn
  const s = firstScreen(navNow || document.documentElement.classList.contains('fx-bg-wait'));
  if (s.handled) navSeen = true;
  // after an in-app navigation, keep looking until the new page's first screen has been seen: the address can change
  // before the page does (a Back/Forward held by fxlyf-bg-ready until the destination's picture is ready)
  pend = (s.pending || !navSeen) && performance.now() < firstUntil;
  if (pend) pollT = setTimeout(early, 50);
}
const isProbe = (n) => n.nodeType === 1 && (n.hasAttribute('data-fx-bg-probe') || n.classList.contains('fx-bg'));
const start = () => {
  path = location.pathname;
  early();
  new MutationObserver((recs) => {
    // our own probe / layer insertions and fxlyf-bg-ready's invisible copies are not page changes
    if (recs.every((m) => [...m.addedNodes, ...m.removedNodes].every(isProbe))) return;
    if (location.pathname !== path) { path = location.pathname; firstUntil = 0; navNow = true; navSeen = false; early(); }   // in-app navigation
    else if (pend) early();
    clearTimeout(timer); timer = setTimeout(() => { startedAt = 0; schedule(0); }, 150);
  }).observe(document.body, { childList: true, subtree: true });
};
// never touch the page before React has hydrated it (that would be a hydration mismatch): the first screen's
// background as soon as its section is hydrated and committed, the others after the load event at idle moments
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
const later = () => schedule(600);
if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true });
