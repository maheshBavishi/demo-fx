'use client';
// Stock page hero (owner artwork: fxlyf-stock-background-8k.zip, 2026-11-24; design/fx-bg-stock/). Images are built by
// scripts/build-stock-background.mjs, the motion is CSS (styles/fx-stock-hero.css, which says what moves and why).
//   StockHeroBackdrop  the trading-floor picture (responsive AVIF/WebP up to 7680 px wide, only big high-density
//                      screens get the large files) + light layers masked to its candles, panels and floor
//   StockEmblems       the page's emblem picture split into layers: each emblem floats on its own timed path; the
//                      card's green arrow breathes and an energy spark runs up it; a glass sheen sweeps the card, rings
//                      pulse out of its neon circles, the currency symbols twinkle
// Nothing follows the mouse (owner, 2026-11-25: backgrounds must not change position with the mouse pointer).
//   StockQuote         the glass price tags' values tick a little around their printed value (decorative, not market
//                      data), with a short green/red flash
// Everything is server-rendered (the picture is in the first HTML; seeded values keep server and client markup equal).
// Animations pause off screen and in hidden tabs (here) and while scrolling (AnimationSaver); reduced motion = still.
// The local reference site has the same layers (hashgraphvc-local/fx-bg/stock/stock-hero.js + .css): keep in step.
/* eslint-disable @next/next/no-img-element -- pre-rendered static images, srcset chosen here */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { STOCK_ART, STOCK_BG_WIDTHS } from '@/lib/fx-bg/stock-art-data';
import '@/styles/fx-stock-hero.css';

const DIR = '/fx-bg/stock';
const set = (ext: string) => STOCK_BG_WIDTHS.map((w) => `${DIR}/stock-bg-${w}.${ext} ${w}w`).join(', ');
// the stage covers the hero: as wide as the hero, or 1.78 x its height. Phones and tablets show a slice of a stage about
// 1.8 x the screen height wide (the stacked hero is taller than the screen), so they pick by that width too: a 390 px
// phone at 3x gets the 5120 file (~160 KB AVIF); only 8K-class screens ever load the 7680 file.
const SIZES = 'max(100vw, 178vh)';
const css = (o: Record<string, string | number>) => o as CSSProperties;

function seeded(seed: number) {
  return (a: number, b: number) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a);
  };
}
const rnd = seeded(20261124);
// blue motes drifting up in front of the panels (right half of the artwork)
export const MOTES = Array.from({ length: 14 }, () => css({
  '--x': rnd(46, 98).toFixed(1) + '%', '--y': rnd(30, 92).toFixed(1) + '%', '--s': rnd(2, 4.4).toFixed(1) + 'px', '--mo': rnd(.3, .75).toFixed(2),
  '--mx': rnd(-40, 40).toFixed(0) + 'px', '--my': (-rnd(60, 160)).toFixed(0) + 'px', '--md': rnd(9, 16).toFixed(1) + 's', '--ml': (-rnd(0, 16)).toFixed(1) + 's',
}));
// star glints on the floating currency symbols and the arrow's tip (% of the emblem picture, measured on it)
export const ART_GLINTS = [[34.47, 27.73], [22.75, 42.58], [21.68, 59.08], [66.99, 23.14], [80.76, 39.06], [82.23, 48.14], [81.45, 55.86], [40.04, 81.45], [52.73, 80.18], [63.09, 79.79], [73.34, 32.23]]
  .map(([x, y]) => css({ '--x': x + '%', '--y': y + '%', '--gd': rnd(5.5, 9.5).toFixed(2) + 's', '--gl': (-rnd(0, 9)).toFixed(2) + 's' }));
// emblem motion: fx/fy = float path (% of the picture width), fr = tilt (deg), fd/td = periods (s), fl = phase.
// Apple, Microsoft, the big Amazon logo and the big Tesla T touch the card: they move least (no seams).
export const EMBLEM_MOTION: Record<string, Record<string, number>> = {
  apple: { fx: .15, fy: -.3, fr: .5, fd: 6.2, td: 8.4, fl: -1.3 },
  nvidia: { fx: -.35, fy: -.9, fr: -1, fd: 7.1, td: 9.6, fl: -3 },
  microsoft: { fx: .12, fy: -.28, fr: .4, fd: 6.8, td: 8.8, fl: -.6 },
  amazonCoin: { fx: .5, fy: -1, fr: -1.8, fd: 5.6, td: 7.9, fl: -2.2 },
  amazon: { fx: .14, fy: -.3, fr: .4, fd: 7.4, td: 10.2, fl: -4.1 },
  teslaCoin: { fx: -.45, fy: -1, fr: 1.8, fd: 5.9, td: 8.1, fl: -.9 },
  tesla: { fx: -.15, fy: -.35, fr: -.4, fd: 6.6, td: 9.3, fl: -2.7 },
};

/** Pauses the hero's own animations (all named fx-stk-*) while it is off screen or the tab is hidden. */
function usePauseOffscreen(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const section = ref.current?.closest('section');
    if (!section) return;
    let visible = true;
    const apply = () => {
      const run = visible && !document.hidden;
      for (const a of section.getAnimations({ subtree: true })) {
        if (!(a as CSSAnimation).animationName?.startsWith('fx-stk-')) continue;
        if (run) a.play(); else a.pause();
      }
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; apply(); }, { rootMargin: '100px 0px' });
    io.observe(section);
    document.addEventListener('visibilitychange', apply);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', apply); };
  }, [ref]);
}

export default function StockHeroBackdrop() {
  const ref = useRef<HTMLDivElement>(null);
  usePauseOffscreen(ref);

  return (
    <div ref={ref} className="stk" aria-hidden="true">
      <div className="stk__stage">
        <picture>
          <source type="image/avif" srcSet={set('avif')} sizes={SIZES} />
          <img className="stk__img" alt="" width={1672} height={941} decoding="sync" fetchPriority="high" draggable={false}
            src={`${DIR}/stock-bg-1672.webp`} srcSet={set('webp')} sizes={SIZES} />
        </picture>
        <div className="stk__pool" />
        <div className="stk__fx stk__fx--floor"><div className="stk__ripple" /><div className="stk__ripple stk__ripple--b" /></div>
        <div className="stk__fx stk__fx--panels"><div className="stk__base" /><div className="stk__band" /></div>
        <div className="stk__fx stk__fx--candles"><div className="stk__base" /><div className="stk__band" /></div>
        {MOTES.map((style, i) => <div key={i} className="stk__mote" style={style} />)}
      </div>
      <div className="stk__shade" />
    </div>
  );
}

/** The emblem layers: sits inside the hero's image wrapper, over the base picture (the card without emblems). */
export function StockEmblems() {
  return (
    <span className="stk-art" role="img" aria-label="Global stock symbols around a price chart">
      <span className="stk-art__reflect" />
      {/* the card without emblems, inside this layer (as on the local site) so the arrow glow screens over it; the
          page's own <img> (the complete picture) keeps the layout, alt text and print, and is hidden on screen by
          styles/fx-stock-hero.css while this layer is there */}
      <picture style={{ display: 'contents' }}>
        <source type="image/avif" media="(max-width: 540px)" srcSet={`${DIR}/stock-screen-base-1x.avif`} />
        <img className="stk-art__base" src={`${DIR}/stock-screen-base.webp`} alt="" decoding="sync" draggable={false} />
      </picture>
      <span className="stk-art__arrow" />
      <span className="stk-art__energy"><span className="stk-art__spark" /></span>
      {/* the glass card: a sheen sweeping across it, and rings pulsing out of its neon circles (clipped to the card) */}
      <span className="stk-art__card">
        <span className="stk-art__sheen" />
        <span className="stk-art__ring" />
        <span className="stk-art__ring stk-art__ring--b" />
        <span className="stk-art__ring stk-art__ring--s" />
      </span>
      {ART_GLINTS.map((style, i) => <span key={i} className="stk-art__glint" style={style} />)}
      {Object.entries(STOCK_ART).map(([name, b]) => {
        const m = EMBLEM_MOTION[name];
        return (
          <span key={name} className={`stk-art__e stk-art__e--${name}`}
            style={css({ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%`, '--fx': m.fx, '--fy': m.fy, '--fr': m.fr, '--fd': `${m.fd}s`, '--td': `${m.td}s`, '--fl': `${m.fl}s` })}>
            <picture style={{ display: 'contents' }}>
              <source type="image/avif" media="(max-width: 540px)" srcSet={`${DIR}/stock-screen-${name}-1x.avif`} />
              <img className="stk-art__img" src={`${DIR}/stock-screen-${name}.webp`} alt="" decoding="sync" draggable={false} />
            </picture>
          </span>
        );
      })}
    </span>
  );
}

/**
 * A price on the hero's glass tags that ticks a little around its printed value (decorative: the page has no market
 * data feed). Renders exactly the printed text on the server and in the first client render.
 * variant "value": "$234.80" + the change pill; variant "line": "NVDA: $138.50 (+3.42%)".
 */
export function StockQuote({ symbol, price, change, variant, pillClass }: { symbol: string; price: number; change: number; variant: 'value' | 'line'; pillClass?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [q, setQ] = useState({ d: 0, dir: '' });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rm = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false, timer = 0, flash = 0, d = 0;
    const step = () => {
      // mean-reverting random walk, at most +-0.35 % from the printed price
      const g = (Math.random() + Math.random() + Math.random() - 1.5) * 0.0011;
      const next = Math.max(-0.0035, Math.min(0.0035, d + g - d * 0.12));
      const dir = next > d ? 'up' : next < d ? 'down' : '';
      d = next;
      setQ({ d, dir });
      clearTimeout(flash);
      flash = window.setTimeout(() => setQ((s) => ({ ...s, dir: '' })), 420);
      schedule();
    };
    // ticks only while visible, in a visible tab, without reduced motion; turning reduced motion on puts the printed value back
    const schedule = () => {
      clearTimeout(timer);
      if (rm.matches) { if (d) { d = 0; setQ({ d: 0, dir: '' }); } return; }
      if (visible && !document.hidden) timer = window.setTimeout(step, 1600 + Math.random() * 1800);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); });
    io.observe(el);
    document.addEventListener('visibilitychange', schedule);
    rm.addEventListener('change', schedule);
    return () => { io.disconnect(); clearTimeout(timer); clearTimeout(flash); document.removeEventListener('visibilitychange', schedule); rm.removeEventListener('change', schedule); };
  }, []);
  const p = price * (1 + q.d);
  const c = (p / (price / (1 + change / 100)) - 1) * 100;
  const pct = `${c >= 0 ? '+' : ''}${c.toFixed(2)}%`;
  if (variant === 'line') return <span ref={ref} className="stk-q" data-dir={q.dir || undefined}>{`${symbol}: $${p.toFixed(2)} (${pct})`}</span>;
  return (
    <>
      <span ref={ref} className="stk-q" data-dir={q.dir || undefined}>{`$${p.toFixed(2)}`}</span>
      <span className={pillClass}>{pct}</span>
    </>
  );
}
