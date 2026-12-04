'use client';
// Site header, rebuilt from the original header component (same markup, classes and behaviour):
// hides while scrolling down and returns when scrolling up, "scrolled" look after 40 px, dark capsule on the
// legal pages, Markets dropdown on hover/click, mobile drawer, Escape closes everything.
//
// Mobile menu before hydration ("native" phase, 2026-11-25). On a cold, throttled phone the menu button is on screen
// ~2-3 s before React has hydrated it; a tap used to wait for hydration. Until React takes over, the server HTML now
// carries a working menu: the drawer is a native popover (popover="auto") opened by the button's popovertarget, so a
// tap opens it in the same frame, with no script (also with JavaScript off); tapping outside or Escape closes it
// (browser light dismiss), the links are plain links. SiteHeader.module.css gives it the captured look and animation.
// A small inline script (MENU_SCRIPT) keeps these taps away from React's hydration replay and the layout's
// EARLY_TAP replay (else a tap would count twice) and makes the Markets list toggle before hydration.
// Takeover: in the commit that hydrates the header, a layout effect reads what the visitor did (drawer open or not,
// Markets list open or not) and re-renders the header exactly as before this change (the drawer is mounted only while
// open, no popover). It runs synchronously inside that commit, so no tap can slip in between reading and rendering:
// open before hydration stays open, open-then-closed stays closed, a tap during hydration is handled once.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from '@/components/navigation/IntentLink';
import { usePathname } from 'next/navigation';
import CtaButton from '@/components/cta/CtaButton';
import { header_ME5lHG as s } from '@/components/sections/class-maps';
import pre from './SiteHeader.module.css';

const DRAWER_ID = 'fx-mobile-menu';
// Runs while the HTML is parsed, before the menu button exists. Only acts on the native-phase controls (the
// popovertarget / data-fx-acc attributes are gone once React has taken over), and only where popovers work
// (elsewhere the layout's EARLY_TAP replays the tap after hydration, as before).
// - menu button: the browser toggles the popover itself; its pointer/touch/key/click events are stopped at window
//   capture so React does not force a synchronous hydration of the whole page for them and EARLY_TAP does not replay
//   them (both would toggle the menu a second time). stopPropagation does not cancel the browser's own action.
// - Markets button: toggled here (aria-expanded + the captured active/open classes); the takeover reads aria-expanded.
const MENU_SCRIPT = `(function(){if(!('popover' in HTMLElement.prototype))return;
function h(e){var t=e.target;if(!t||!t.closest)return;
if(t.closest('[popovertarget="${DRAWER_ID}"]')){e.stopPropagation();return}
var b=t.closest('[data-fx-acc]');if(!b)return;e.stopPropagation();if(e.type!=='click')return;
var o=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',o?'true':'false');b.classList.toggle('${s.active}',o);
var c=b.querySelector('svg');if(c)c.classList.toggle('${s.open}',o)}
var n='pointerdown pointerup touchstart touchend mousedown mouseup click keydown keyup keypress'.split(' '),f=function(a){n.forEach(function(x){a(x,h,{capture:true,passive:true})})};
f(addEventListener);window.__fxMenuOff=function(){f(removeEventListener)}})();`;
type MenuWindow = Window & { __fxMenuOff?: () => void };

const svg = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const MARKETS = [
  { title: 'Forex', desc: 'Trade 60+ Major, Minor & Exotic Currency Pairs', href: '/forex',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" {...svg} strokeWidth="2.2"><line x1="12" y1="2" x2="12" y2="22" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg> },
  { title: 'Metals', desc: 'Gold, Silver & Platinum with Competitive Spreads', href: '/metals',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" {...svg} strokeWidth="2"><path d="M6 3h12l4 6-10 12L2 9l4-6z" /><path d="M2 9h20" /><path d="M10 3l-2 6 4 12 4-12-2-6" /></svg> },
  { title: 'Indices', desc: 'US500, NASDAQ, GER40 & Global Benchmarks', href: '/indices',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" {...svg} strokeWidth="2.2"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" /></svg> },
  { title: 'Commodities', desc: 'Crude Oil, Brent, Natural Gas & Energy', href: '/commodities',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" {...svg} strokeWidth="2"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" /></svg> },
  { title: 'Stock', desc: 'CFDs on Top Global US, EU & Asian Shares', href: '/stock',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" {...svg} strokeWidth="2.2"><line x1="3" y1="21" x2="21" y2="21" /><line x1="3" y1="3" x2="3" y2="21" /><polyline points="6 15 11 10 15 14 20 8" /></svg> },
  { title: 'Crypto', desc: 'Digital asset CFDs', href: '/crypto',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" {...svg} strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M9 7v10m3-10v2m0 6v2m-3-8h4a1.5 1.5 0 0 1 0 3H9m4 0a1.5 1.5 0 0 1 0 3H9" /></svg> },
];
const NAV = [
  { label: 'Account Types', href: '/account-type' },
  { label: 'Partners', href: '/introducing-broker' },
  { label: 'Blog', href: '/blog' },
  { label: 'Company', href: '/company' },
  { label: 'Contact', href: '/contact' },
];
const LEGAL = ['/privacy-policy', '/privacy', '/risk-disclosure', '/client-agreement', '/kyc-policy', '/kyc', '/restricted-countries', '/restricted'];
const chevron = (open: boolean) => (
  <svg className={`${s.chevron} ${open ? s.open : ''}`} viewBox="0 0 24 24" {...svg} strokeWidth="2.5"><polyline points="6 9 12 15 18 9" /></svg>
);
const menuIcon = (className?: string) => (
  <svg key="menu" className={className} viewBox="0 0 24 24" {...svg} strokeWidth="2.5"><line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="20" y2="17" /></svg>
);
const closeIcon = (className?: string) => (
  <svg key="close" className={className} viewBox="0 0 24 24" {...svg} strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
);

export default function SiteHeader() {
  const pathname = usePathname() || '/';
  const legal = LEGAL.some((p) => pathname === p || pathname.startsWith(p));
  const [marketsOpen, setMarketsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileMarketsOpen, setMobileMarketsOpen] = useState(false);
  const [shown, setShown] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const pointerType = useRef('');
  const marketsRef = useRef<HTMLButtonElement>(null);
  const marketsItemRef = useRef<HTMLDivElement>(null);
  // true in the server HTML and during hydration (the menu works as a native popover), false once React has taken over
  const [native, setNative] = useState(true);
  const drawerRef = useRef<HTMLDivElement>(null);
  const accRef = useRef<HTMLButtonElement>(null);
  const refocus = useRef<HTMLElement | null>(null);

  // Takeover (see the note at the top). Layout effect + state update = one synchronous step inside the hydration
  // commit: nothing can run between reading the DOM and the re-render.
  useLayoutEffect(() => {
    const d = drawerRef.current;
    let open = false;
    try { open = !!d?.matches(':popover-open'); } catch { /* no popover support: it cannot have been opened */ }
    if (window.innerWidth > 768) open = false;   // as the resize rule below: no mobile menu on wide screens
    // removing the popover attribute from an open popover moves focus that is inside it back to the button; put it back
    const a = document.activeElement;
    if (open && d && a instanceof HTMLElement && d.contains(a)) refocus.current = a;
    setMobileOpen(open);
    setMobileMarketsOpen(accRef.current?.getAttribute('aria-expanded') === 'true');
    setNative(false);
    (window as MenuWindow).__fxMenuOff?.();   // the inline script's listeners have nothing left to do
  }, []);
  useLayoutEffect(() => {
    if (!native && refocus.current) { refocus.current.focus({ preventScroll: true }); refocus.current = null; }
  }, [native]);

  const closeAll = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMarketsOpen(false);
    setMobileOpen(false);
  };

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let anchor = Math.max(0, window.scrollY), frame = 0;
    let hidden = false, pastTop = false;
    const setHidden = (next: boolean) => {
      if (hidden === next) return;
      hidden = next;
      setShown(!next);
    };
    const reset = () => { anchor = Math.max(0, window.scrollY); setHidden(false); };
    const tick = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      if ((y > 40) !== pastTop) { pastTop = y > 40; setScrolled(pastTop); }
      const header = headerRef.current;
      const busy = header?.querySelector('[aria-expanded="true"], :focus-visible');
      if (reduce.matches || y < 160 || busy) { anchor = y; setHidden(false); return; }
      // A direction change must move past the last high or low point before switching the header.
      anchor = hidden ? Math.max(anchor, y) : Math.min(anchor, y);
      if (hidden ? anchor - y >= 10 : y - anchor >= 16) { setHidden(!hidden); anchor = y; }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(tick); };
    const onFocus = (event: FocusEvent) => {
      if (event.target instanceof Node && headerRef.current?.contains(event.target)) reset();
    };
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) reset(); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('focusin', onFocus);
    reduce.addEventListener('change', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('focusin', onFocus);
      reduce.removeEventListener('change', schedule);
    };
  }, []);

  useEffect(() => {
    const onResize = () => { if (window.innerWidth > 768) setMobileOpen(false); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (mobileOpen) toggleRef.current?.focus();
        else if (marketsRef.current?.getAttribute('aria-expanded') === 'true') marketsRef.current.focus();
      closeAll();
    };
    const onOutside = (e: Event) => {
      const target = e.target as Node | null;
      if (!target || !marketsItemRef.current?.contains(target)) setMarketsOpen(false);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('focusin', onOutside);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('focusin', onOutside);
    };
  }, [mobileOpen]);

  // close menus on navigation, including back/forward (the header stays mounted across pages)
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setMarketsOpen(false); setMobileOpen(false); setMobileMarketsOpen(false); }

  return (
    <header
      ref={headerRef}
      className={`${s.header} ${scrolled ? s.scrolled : ''} ${legal ? s.darkCapsule : ''}`}
      data-fx-header=""
      data-fx-header-hidden={shown ? undefined : ''}
    >
      {/* before the menu button in the HTML, so it is active before the button can be tapped. Executable in the server
          HTML only (React never runs scripts it renders; text/plain on the client avoids React's dev warning) */}
      <script
        type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: MENU_SCRIPT }}
      />
      <div className="container">
        <div className={s.headerAlignment}>
          <div className={s.logo}>
            <Link href="/" onClick={closeAll}>
              {/* eslint-disable-next-line @next/next/no-img-element -- SVG logo, sized by the captured CSS */}
              <img src="/assets/logo/logo.svg" alt="Fxlyf Logo" fetchPriority="high" decoding="async" />
            </Link>
          </div>
          <nav className={s.nav} aria-label="Main navigation">
            <div
              ref={marketsItemRef}
              className={s.navItem}
              onPointerEnter={(e) => { if (e.pointerType !== 'mouse') return; if (closeTimer.current) clearTimeout(closeTimer.current); setMarketsOpen(true); }}
              onPointerLeave={(e) => { if (e.pointerType !== 'mouse') return; closeTimer.current = setTimeout(() => setMarketsOpen(false), 180); }}
            >
              <button
                type="button"
                className={`${s.navLink} ${marketsOpen ? s.active : ''}`}
                onPointerDown={(e) => { pointerType.current = e.pointerType; }}
                onClick={() => {
                  // A mouse has already opened the menu by hovering, so a click must not toggle it shut again.
                  // Keyboard (Enter/Space) and touch taps toggle.
                  const mouse = pointerType.current === 'mouse';
                  pointerType.current = '';
                  setMarketsOpen((o) => (mouse ? true : !o));
                }}
                ref={marketsRef}
                  aria-expanded={marketsOpen}
                aria-controls="fx-markets-menu"
              >
                <span>Markets</span>
                {chevron(marketsOpen)}
              </button>
              {marketsOpen && <div className={s.dropdownBridge} />}
              {marketsOpen && (
                <div className={`${s.dropdownWrapper} fx-pop`} id="fx-markets-menu">
                  <div className={s.dropdownCard}>
                    <div className={s.dropdownHeader}><span>TRADING MARKETS</span></div>
                    <div className={s.marketsGrid}>
                      {MARKETS.map((m) => (
                        <Link key={m.title} href={m.href} className={s.marketItem} onClick={closeAll}>
                          <div className={s.iconSquircle} aria-hidden="true">{m.icon}</div>
                          <div className={s.itemContent}>
                            <div className={s.marketTitle}>{m.title}</div>
                            <div className={s.marketDesc}>{m.desc}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            {NAV.map((n) => (
              <div key={n.label} className={s.navItem}>
                <Link href={n.href} className={s.navLink} onClick={closeAll} aria-current={pathname === n.href ? 'page' : undefined}>{n.label}</Link>
              </div>
            ))}
          </nav>
          <div className={s.headerActions}>
            <div className={s.desktopCta}><CtaButton cta="open-live-account" label="Open Live Account" /></div>
            {/* native phase: popovertarget opens the drawer without script; both icons are present and CSS shows the
                one for the popover's state (aria-expanded is left to the browser, which derives it from the popover) */}
            <button
              ref={toggleRef}
              type="button"
              className={native ? `${s.hamburgerBtn} ${pre.burger}` : `${s.hamburgerBtn} ${mobileOpen ? s.active : ''}`}
              onClick={native ? undefined : () => setMobileOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              aria-expanded={native ? undefined : mobileOpen}
              aria-controls={DRAWER_ID}
              popoverTarget={native ? DRAWER_ID : undefined}
            >
              {native ? [menuIcon(pre.iconMenu), closeIcon(pre.iconClose)] : mobileOpen ? closeIcon() : menuIcon()}
            </button>
          </div>
        </div>
      </div>
      {(native || mobileOpen) && <div className={native ? `${s.mobileBackdrop} fx-fade ${pre.backdrop}` : `${s.mobileBackdrop} fx-fade`} onClick={closeAll} />}
      {(native || mobileOpen) && (
        <div
          ref={drawerRef}
          className={native ? `${s.mobileDrawer} fx-drop ${pre.drawer}` : `${s.mobileDrawer} fx-drop`}
          id={DRAWER_ID}
          popover={native ? 'auto' : undefined}
        >
          <div className={s.mobileNavList}>
            <div className={s.mobileMarketsBox}>
              <button
                ref={accRef}
                type="button"
                className={native ? `${s.mobileMarketsBtn} ${pre.accBtn}` : `${s.mobileMarketsBtn} ${mobileMarketsOpen ? s.active : ''}`}
                onClick={() => setMobileMarketsOpen((o) => !o)}
                aria-expanded={mobileMarketsOpen}
                data-fx-acc={native ? '' : undefined}
              >
                <span>Markets</span>
                {chevron(mobileMarketsOpen)}
              </button>
              {(native || mobileMarketsOpen) && (
                <div className={native ? `fx-fade ${pre.accGrid}` : 'fx-fade'}>
                  <div className={s.mobileMarketsGrid}>
                    {MARKETS.map((m) => (
                      <Link key={m.title} href={m.href} className={s.mobileMarketItem} onClick={closeAll}>
                        <div className={s.mobileMarketIcon} aria-hidden="true">{m.icon}</div>
                        <div className={s.mobileMarketMeta}>
                          <span className={s.mobileMarketTitle}>{m.title}</span>
                          <span className={s.mobileMarketDesc}>{m.desc}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {NAV.map((n) => (
              <Link key={n.label} href={n.href} className={s.mobileNavLink} onClick={closeAll}>
                <span>{n.label}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" {...svg} strokeWidth="2.2" aria-hidden="true"><polyline points="9 18 15 12 9 6" /></svg>
              </Link>
            ))}
          </div>
          <div className={s.mobileCtaBox}><CtaButton cta="open-live-account" label="Open Live Account" onAction={() => setMobileOpen(false)} /></div>
        </div>
      )}
    </header>
  );
}
