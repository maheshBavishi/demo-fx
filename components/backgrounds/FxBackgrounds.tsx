'use client';
// Decides which section of which page gets an animated 3D background (lib/fx-bg/engine.ts) and mounts it
// after hydration. Sections are matched by their CSS-module block name (the part after the last "__"), so
// this one table is the only place to change. Set NEXT_PUBLIC_FX_BACKGROUNDS=off to switch all of them off.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { mountFxBackground, type FxScene } from '@/lib/fx-bg/engine';
import articleBackgroundThemes from '@/content/blog-background-themes.json';

type Overlay = 'hero' | 'band' | 'top' | 'plain' | 'floor' | 'stage';
interface Rule { block: string; scene: FxScene; intensity?: number; overlay: Overlay; quiet?: boolean; why: string }

export const FX_BACKGROUND_RULES: Rule[] = [
  // heroes
  // herobanner: no live chart since 2026-11-30 (owner: "remove chart of candles and coming 3 line part") - the candle
  // chart and its three moving-average lines are gone from Home; the 'candles' scene stays in engine.ts, unused.
  // forexsection: no live chart; the Forex hero has its own animated artwork with its own candles (ForexHeroBackground.tsx)
  { block: 'marketHeroSection', scene: 'chart', intensity: 0.9, overlay: 'floor', quiet: true, why: 'crypto: market floor (the metals, indices, commodities and stock heroes opt out with data-fx-bg-skip: MetalsHeroBackdrop, IndicesHeroBackdrop, CommoditiesHeroBackground, StockHeroBackdrop)' },
  { block: 'accountTypeBanner', scene: 'aurora', intensity: 0.9, overlay: 'hero', why: 'account types: premium, calm' },
  // companyHero: no globe; the Company hero has the owner's faceted-graphite artwork with its own canvas animation (CompanyHeroBackground.tsx)
  { block: 'contactHero', scene: 'globe', intensity: 0.75, overlay: 'hero', why: 'contact: worldwide support (the Contact hero opts out with data-fx-bg-skip: ContactHeroBackground, the owner artwork)' },
  { block: 'introducingHero', scene: 'globe', overlay: 'hero', why: 'partners: global network' },
  { block: 'blogBanner', scene: 'aurora', intensity: 0.8, overlay: 'hero', why: 'blog index' },
  { block: 'detailsHero', scene: 'aurora', intensity: 0.6, overlay: 'hero', why: 'blog articles' },
  // legal pages: quiet light only behind the page title
  // heroSection: aurora light streaks removed on terms & refund-policy 2026-12-02 (owner)
  // privacyPolicy: aurora light streaks removed 2026-12-02 (owner)
  // kycPolicy: aurora light streaks removed 2026-12-02 (owner)
  // riskDisclosure: aurora light streaks removed 2026-12-02 (owner)
  // restrictedCountries: aurora light streaks removed 2026-12-02 (owner)
  // clientAgreement: aurora light streaks removed 2026-12-02 (owner)
  // sections
  { block: 'oneEcosystem', scene: 'aurora', intensity: 0.55, overlay: 'band', why: 'home: ecosystem section' },
  { block: 'visionSection', scene: 'grid', overlay: 'band', why: 'closing call-to-action on every page' },
];

function hostsFor(block: string): HTMLElement[] {
  const suffix = `__${block}`;
  return [...document.querySelectorAll<HTMLElement>(`[class*="${suffix}"]`)].filter((el) =>
    [...el.classList].some((c) => c.endsWith(suffix)) && !el.closest('header, footer, [hidden]') && el.getClientRects().length > 0 && !el.parentElement?.closest('.fx-bg-host') && !el.hasAttribute('data-fx-bg-skip') && !el.hasAttribute('data-fx-scene-required'));
}

// React hydrates the page in pieces (each Suspense boundary on its own, yielding between elements), so this
// layout-level effect can run before a section's own markup has been hydrated. Adding the background into a
// section React has not finished makes React find an unexpected child, report a hydration mismatch (#418) and
// re-render that section, which also throws the background away. So: start at an idle moment after the load event,
// and mount into a section only once React has marked (__reactFiber$…) both the section and its last
// element, i.e. has walked all of it. Sections not ready are retried; after FALLBACK_MS the section's own mark
// is enough (in case its last element is not React's), after GIVE_UP_MS it is skipped.
// The marks alone are not enough (2026-11-25): React sets them while it RENDERS, before it commits. If the visitor
// types or clicks while a section is still hydrating, React throws that render away and hydrates the section again
// at once; a background inserted in between is then unexpected (#418) and React rebuilds the section - which also
// wiped an e-mail address typed into the blog newsletter box (WebKit e2e failure). So also wait until React has no
// render work left (FiberRoot.pendingLanes === 0; measured to reach 0 about 30-60 ms after the marks appear).
const fiberKey = (el: Element) => Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
const hasFiber = (el: Element) => !!fiberKey(el);
type FiberLike = { return?: FiberLike | null; stateNode?: { pendingLanes?: unknown } | null };
/** true: React has no pending render work; false: it has; null: React's internals are not readable (marks only). */
function reactIdle(el: Element): boolean | null {
  const key = fiberKey(el);
  if (!key) return false;
  let f: FiberLike | null | undefined = (el as unknown as Record<string, FiberLike>)[key];
  while (f && f.return) f = f.return;                       // up to the root fiber, whose stateNode is React's root
  const lanes = f?.stateNode?.pendingLanes;
  return typeof lanes === 'number' ? lanes === 0 : null;
}
const lastElement = (el: Element) => { let x = el; while (x.lastElementChild) x = x.lastElementChild; return x; };
const RETRY_MS = 200, REQUIRED_RETRY_MS = 32, FALLBACK_MS = 5000, GIVE_UP_MS = 15000;

export default function FxBackgrounds() {
  const pathname = usePathname();
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_FX_BACKGROUNDS === 'off') return;
    // Article pages now have static, topic-specific vector backdrops and need no WebGL scenes.
    if (pathname.startsWith('/blog/') && Object.hasOwn(articleBackgroundThemes, pathname.slice(6))) return;
    const cleanups: Array<() => void> = [];
    let started = performance.now();
    // id: animation frame, timer: setTimeout, idle: requestIdleCallback - three id series, each cancelled with its own call
    let id = 0, timer = 0, idle = 0, lastScroll = -1e9, farT = 0, farPending = false;
    const hasRequired = () => [...document.querySelectorAll<HTMLElement>('[data-fx-scene-required]')].some((el) =>
      !el.classList.contains('fx-bg-host') && !el.closest('[hidden]') && el.getClientRects().length > 0);
    const ready = (host: Element) => {
      if (!hasFiber(host)) return false;
      const late = performance.now() - started > FALLBACK_MS;
      return (hasFiber(lastElement(host)) || late) && (reactIdle(host) !== false || late);
    };
    // Setting up a WebGL background (context, shaders, first frame) can hold the graphics card for a moment. Measured
    // 2026-11-25 on a throttled phone: done while the page was still loading and being scrolled, it stalled the scroll
    // for up to 1.2 s. So: one background per idle moment, and never while the page is scrolling (the time spent
    // waiting for the scroll to stop does not count toward FALLBACK_MS / GIVE_UP_MS).
    // Only backgrounds near the screen are set up (2026-11-28, Blog: the closing section's grid, ~4 screens down, was
    // set up during the hero's entrance - a 160-230 ms main-thread stall that made the hero picture jump). A section
    // further than ~1.5 screens away waits until a scroll ends near it (this waiting does not count toward GIVE_UP_MS).
    const near = (host: Element) => { const r = host.getBoundingClientRect(), h = window.innerHeight; return r.top < h * 2.5 && r.bottom > -h * 1.5; };
    const onScroll = () => {
      lastScroll = performance.now();
      if (farPending) { clearTimeout(farT); farT = window.setTimeout(() => { farPending = false; started = performance.now(); schedule(0); }, 350); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const schedule = (ms: number) => {
      const go = () => {
        if (!hasRequired() && window.requestIdleCallback) idle = window.requestIdleCallback(() => { id = requestAnimationFrame(mountReady); }, { timeout: 600 });
        else id = requestAnimationFrame(mountReady);
      };
      if (ms > 0) timer = window.setTimeout(go, ms);
      else go();
    };
    const mountReady = () => {
      const needsRequired = hasRequired();
      if (!needsRequired && performance.now() - lastScroll < 300) { started += RETRY_MS; schedule(RETRY_MS); return; }
      let waiting = false, mounted = false;
      for (const rule of FX_BACKGROUND_RULES) {
        for (const host of hostsFor(rule.block)) {
          if (host.querySelector(':scope > .fx-bg')) continue;
          // The page waits for required hero art even if the visitor scrolls past it before mounting.
          if (!host.hasAttribute('data-fx-scene-required') && !near(host)) { farPending = true; continue; }
          if (mounted || !ready(host)) { waiting = true; continue; }
          const stop = mountFxBackground(host, { scene: rule.scene, intensity: rule.intensity, quiet: rule.quiet });
          host.querySelector(':scope > .fx-bg')?.classList.add(`fx-bg--${rule.overlay}`);
          cleanups.push(stop);
          mounted = true;                                         // the next one at the next idle moment
        }
      }
      if (waiting && performance.now() - started < GIVE_UP_MS) schedule(mounted ? 0 : (needsRequired ? REQUIRED_RETRY_MS : RETRY_MS));
    };
    // Start after the load event (every image and font of the first screen is in by then) and after the first frame has
    // been shown. The home chart starts empty and builds up, so its first frame is the CSS-painted artwork, which is now
    // preloaded and visible with the headline (app/page.tsx); starting the WebGL layer earlier (tried 2026-11-25:
    // right after hydration) only moved its set-up into the loading phase, where it stalled scrolling on phones.
    const begin = () => { id = requestAnimationFrame(() => schedule(0)); };
    if (document.readyState === 'complete') begin(); else window.addEventListener('load', begin, { once: true });
    return () => {
      window.removeEventListener('load', begin); window.removeEventListener('scroll', onScroll); clearTimeout(farT);
      if (idle) window.cancelIdleCallback(idle);
      cancelAnimationFrame(id); clearTimeout(timer); cleanups.forEach((f) => f());
    };
  }, [pathname]);
  return null;
}
