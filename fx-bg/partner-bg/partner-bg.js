// Partners (Introducing Broker) hero background: animated layer over the owner's champagne light-beam artwork
// (8K remaster; see partner-bg.css). Same layer as the rebuild (fxlyf-next-source/components/backgrounds/
// PartnerHeroBackdrop.tsx). Added only after React has hydrated the hero (inserting earlier causes React #418 and a
// section re-render). All motion is ONE canvas: partner-canvas.js, GENERATED from the rebuild
// (fxlyf-next-source/lib/fx-bg/partner-canvas.ts by scripts/build-partner-extras.mjs).
import { mountPartnerCanvas, partnerAvoid, partnerFocus } from './partner-canvas.js?v=f97a851f8548';
const SECTION = '.introducingHero-module-scss-module__DQ8N8G__introducingHero';
const CONTENT = '.introducingHero-module-scss-module__DQ8N8G__heroInner';

const div = (cls) => { const n = document.createElement('div'); n.className = cls; return n; };
const live = [];
const sweep = () => { for (let i = live.length - 1; i >= 0; i--) if (!live[i].section.isConnected) { live[i].stop(); live.splice(i, 1); } };

function build(section) {
  if (section.querySelector(':scope > .fx-partner-bg')) return;
  const root = div('fx-partner-bg');
  root.setAttribute('aria-hidden', 'true');
  root.append(div('fx-partner-bg__stage')); // the picture's box (the hero's ::before paints the picture itself)
  section.insertBefore(root, section.firstChild);
  live.push({ section, stop: mountPartnerCanvas(root, { avoid: partnerAvoid(section), focus: partnerFocus(section) }) });
}

const hasFiber = (n) => !!n && Object.keys(n).some((k) => k.startsWith('__reactFiber$'));
let startedAt = 0, retry = 0;
function tryStart() {
  sweep();
  if (!startedAt) startedAt = performance.now();
  clearTimeout(retry);
  const section = document.querySelector(SECTION);
  if (!section) { startedAt = 0; return; }
  if (section.querySelector(':scope > .fx-partner-bg') || section.dataset.fxPartner) return;
  if (hasFiber(section) && hasFiber(section.querySelector(CONTENT))) { section.dataset.fxPartner = '1'; startedAt = 0; return build(section); }
  if (performance.now() - startedAt < 15000) retry = setTimeout(tryStart, 200);
}
let navT = 0, navRaf = 0;
const scheduleStart = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; tryStart(); }); };
const start = () => {
  tryStart();
  new MutationObserver(() => { scheduleStart(); clearTimeout(navT); navT = setTimeout(scheduleStart, 150); }).observe(document.body, { childList: true, subtree: true });
};
if (!window.__fxPartnerBg) {
  window.__fxPartnerBg = true;
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
}
