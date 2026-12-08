// Crypto page hero: animated layer over the owner's silver-and-mint particle stream (see crypto-hero.css).
// Added only after React has hydrated the hero (inserting earlier causes React #418 and a section re-render).
// The layer shows the very same picture file as the still ::before (same media queries), so adding it changes nothing
// until the light fades in; the animation is ONE canvas drawn by crypto-canvas.js.
import { CRYPTO_PICTURE as P, CRYPTO_TIERS as Q, mountCryptoCanvas } from './crypto-canvas.js?v=2d353373a973';
const SECTION = '[class*="__marketHeroSection"]';
const isCrypto = (s) => !!s && !!s.querySelector('img[src*="/crypto_3d"]') && !s.closest('[data-fx-bg-probe]');
const CONTENT = '[class*="__contentAlignment"]';

function build(section) {
  const layer = document.createElement('div');
  layer.className = 'fxk';
  layer.setAttribute('aria-hidden', 'true');
  const media = document.createElement('div');
  media.className = 'fxk__media';
  const picture = document.createElement('picture');
  const src = (m, type, srcset) => { const s = document.createElement('source'); if (m) s.media = m; if (type) s.type = type; s.srcset = srcset; picture.appendChild(s); };
  src(Q.portrait, 'image/avif', `${P}-portrait.avif`);
  src(Q.portrait, '', `${P}-portrait.webp`);
  src(Q.q8k, 'image/avif', `${P}-7680.avif`);
  src(Q.q8k, '', `${P}-7680.webp`);
  src(Q.q4k, 'image/avif', `${P}-3840.avif`);
  src(Q.q4k, '', `${P}-3840.webp`);
  src('', 'image/avif', `${P}-1920.avif`);
  const img = new Image();
  img.className = 'fxk__img'; img.alt = ''; img.decoding = 'async'; img.src = `${P}-1920.webp`;
  picture.appendChild(img);
  media.appendChild(picture);
  const canvas = document.createElement('canvas');
  canvas.className = 'fxk__canvas';
  media.appendChild(canvas);
  const veil = document.createElement('div'); veil.className = 'fxk__veil';
  layer.append(media, veil);

  let stop = null;
  const insert = () => {
    if (!section.isConnected || section.querySelector(':scope > .fxk')) return;
    section.insertBefore(layer, section.firstChild);
    stop = mountCryptoCanvas(layer);
    const mo = new MutationObserver(() => { if (!section.isConnected) { stop && stop(); mo.disconnect(); } });
    mo.observe(document.body, { childList: true, subtree: true });
  };
  // the <picture> picks its source once it is in a document: decode it off-screen first (it is the file the still
  // picture already loaded, so this is instant), then put the layer in
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  probe.appendChild(layer);
  document.body.appendChild(probe);
  const done = () => { probe.remove(); insert(); };
  img.decode ? img.decode().then(done, () => probe.remove()) : (img.onload = done);
}

const hasFiber = (n) => !!n && Object.keys(n).some((k) => k.startsWith('__reactFiber$'));
let startedAt = 0, retry = 0;
function tryStart() {
  if (!startedAt) startedAt = performance.now();
  clearTimeout(retry);
  const section = [...document.querySelectorAll(SECTION)].find(isCrypto);
  if (!section) { startedAt = 0; return; }
  if (section.querySelector(':scope > .fxk') || section.dataset.fxCrypto) return;
  if (hasFiber(section) && hasFiber(section.querySelector(CONTENT))) { section.dataset.fxCrypto = '1'; startedAt = 0; return build(section); }
  if (performance.now() - startedAt < 15000) retry = setTimeout(tryStart, 200);
}
// in-app navigation (Crypto from the menu, or back to it) brings a new hero without this file loading again
let navT = 0, navRaf = 0;
const scheduleStart = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; tryStart(); }); };
const start = () => {
  tryStart();
  new MutationObserver(() => { scheduleStart(); clearTimeout(navT); navT = setTimeout(scheduleStart, 150); }).observe(document.body, { childList: true, subtree: true });
};
if (!window.__fxCryptoHero) {
  window.__fxCryptoHero = true;
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
}
