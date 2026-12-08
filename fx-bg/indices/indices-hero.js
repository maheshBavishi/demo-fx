// Indices page hero: adds the animated layers over the owner's backdrop (see indices-hero.css for the full picture).
// The drawing code is indices-scene.js, generated from the rebuild (fxlyf-next-source/lib/fx-bg/indices-scene.ts),
// so both sites run the same animation. Added only after React has hydrated the hero (inserting earlier causes
// React #418 and a section re-render). Scoped to the market hero that shows the Indices globe picture.
import { mountIndicesScene, mountIndicesArt, watchIndicesAnimations } from './indices-scene.js?v=49f183a15b6f';

const SECTION = '.marketHeroBanner-module-scss-module__3M-mGG__marketHeroSection';
const CONTENT = '.marketHeroBanner-module-scss-module__3M-mGG__contentAlignment';
const WRAPPER = '.marketHeroBanner-module-scss-module__3M-mGG__imgWrapper';
const GLOBE = 'img[src*="/indices_3d"]';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function build(section) {
  const root = document.createElement('div');
  root.className = 'fx-idx-bg';
  root.setAttribute('aria-hidden', 'true');
  // the picture is the very file the hero's ::before already shows (the browser's own image-set choice for this
  // screen, from fxlyf-bg-ready): no second size, nothing swapped. Unknown: no picture in the layer, the ::before
  // underneath stays the picture (2026-11-26; was srcset/sizes, which could pick the other file).
  const shown = window.__fxBg && window.__fxBg.art(section, /\/indices-(?:bg|mobile)/);
  let img = null;
  if (shown) {
    img = new Image();
    img.className = 'fx-idx-bg__img'; img.alt = ''; img.decoding = 'async'; img.draggable = false;
    img.src = shown;
    root.append(img);
  }
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-idx-bg__canvas';
  root.append(canvas);

  // insert once the picture is decoded: the ::before still underneath is the same picture, so no pop
  const insert = () => {
    if (!section.isConnected || section.querySelector(':scope > .fx-idx-bg')) return;
    section.insertBefore(root, section.firstChild);
    mountIndicesScene(canvas, section, { still: reduced() });
    const wrapper = section.querySelector(WRAPPER), globe = wrapper?.querySelector(GLOBE);
    if (wrapper && globe) {
      const art = () => mountIndicesArt(wrapper, globe);
      if (globe.complete) art(); else globe.addEventListener('load', art, { once: true });
    }
    watchIndicesAnimations(section);
  };
  // no picture known (its ::before has none): no layer, its veil and drift would not match the ::before
  if (!img) return;
  // only once the picture is decoded; if it fails, no layer (the ::before shows the plain colour and veil alone)
  if (img.decode) img.decode().then(insert, () => {}); else img.onload = insert;
}

const indicesHero = () => [...document.querySelectorAll(SECTION)].find((s) => s.querySelector(GLOBE));
const hasFiber = (n) => !!n && Object.keys(n).some((k) => k.startsWith('__reactFiber$'));
let startedAt = 0, retry = 0;
function tryStart() {
  if (!startedAt) startedAt = performance.now();
  clearTimeout(retry);
  const section = indicesHero();
  if (!section) { startedAt = 0; return; }
  if (section.querySelector(':scope > .fx-idx-bg') || section.dataset.fxIndices) return;
  if (hasFiber(section) && hasFiber(section.querySelector(CONTENT))) { section.dataset.fxIndices = '1'; startedAt = 0; return build(section); }
  if (performance.now() - startedAt < 60000) retry = setTimeout(tryStart, 200);   // was 15 s (slow phones hydrate later)
}
// in-app navigation (to Indices from another page, or back to it) brings a new hero: tried at once (React has attached
// its fibers when it inserts the nodes) and again after the DOM settles
let navT = 0, navRaf = 0;
const scheduleStart = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; tryStart(); }); };
const start = () => {
  tryStart();
  new MutationObserver(() => { scheduleStart(); clearTimeout(navT); navT = setTimeout(scheduleStart, 150); }).observe(document.body, { childList: true, subtree: true });
};
if (!window.__fxIndicesHero) {
  window.__fxIndicesHero = true;
  // from DOMContentLoaded (2026-11-29; was window load + 100 ms): the background gate keeps a direct visit hidden until
  // these layers are in, so waiting for every image / font on the page made Indices appear ~3 s late on a desktop
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
}
