// Account Types hero: animated layer over the owner's ribbon artwork (8K remaster; see account-hero.css).
// Same layer as the rebuild (fxlyf-next-source/components/backgrounds/AccountHeroBackdrop.tsx).
// Added only after React has hydrated the hero (inserting earlier causes React #418 and a section re-render).
// All motion is ONE canvas: account-canvas.js, GENERATED from the rebuild (fxlyf-next-source/lib/fx-bg/
// account-canvas.ts by scripts/build-account-extras.mjs).
import { mountAccountCanvas, accountAvoid, accountFocus } from './account-canvas.js?v=66e3e842708a';
const SECTION = '.accountTypeBanner-module-scss-module__C_a4yW__accountTypeBanner';
const CONTENT = '.accountTypeBanner-module-scss-module__C_a4yW__container';

const div = (cls) => { const n = document.createElement('div'); n.className = cls; return n; };

function build(section) {
  if (section.querySelector(':scope > .fx-acct-bg')) return;
  const root = div('fx-acct-bg');
  root.setAttribute('aria-hidden', 'true');
  root.append(div('fx-acct-bg__stage')); // the picture's box (the hero's ::before paints the picture itself)
  section.insertBefore(root, section.firstChild);
  const stop = mountAccountCanvas(root, { avoid: accountAvoid(section), focus: accountFocus(section) });
  live.push({ section, stop });
}
// stop the canvas when in-app navigation removes the hero, so nothing piles up across visits
const live = [];
const sweep = () => { for (let i = live.length - 1; i >= 0; i--) if (!live[i].section.isConnected) { live[i].stop(); live.splice(i, 1); } };

const hasFiber = (n) => !!n && Object.keys(n).some((k) => k.startsWith('__reactFiber$'));
let startedAt = 0, retry = 0;
function tryStart() {
  sweep();
  if (!startedAt) startedAt = performance.now();
  clearTimeout(retry);
  const section = document.querySelector(SECTION);
  if (!section) { startedAt = 0; return; }
  if (section.querySelector(':scope > .fx-acct-bg') || section.dataset.fxAcct) return;
  if (hasFiber(section) && hasFiber(section.querySelector(CONTENT))) { section.dataset.fxAcct = '1'; startedAt = 0; return build(section); }
  if (performance.now() - startedAt < 15000) retry = setTimeout(tryStart, 200);
}
let navT = 0, navRaf = 0;
const scheduleStart = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; tryStart(); }); };
const start = () => {
  tryStart();
  new MutationObserver(() => { scheduleStart(); clearTimeout(navT); navT = setTimeout(scheduleStart, 150); }).observe(document.body, { childList: true, subtree: true });
};
const later = () => setTimeout(() => (window.requestIdleCallback || setTimeout)(start, { timeout: 1200 }), 300);
if (!window.__fxAcctHero) {
  window.__fxAcctHero = true;
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
}
