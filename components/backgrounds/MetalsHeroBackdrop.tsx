'use client';
// Metals page hero background (owner artwork: fxlyf-metals-background.zip).
// Picture: the 8K remaster (scripts/remaster-metals-8k.py), AVIF/WebP sizes picked in CSS (styles/fx-metals-hero.css)
// by viewport and pixel density, painted on the stage, which is the picture's own box (right-aligned cover).
// Motion (after hydration): ONE canvas, lib/fx-bg/metals-canvas.ts - warm breathing light, bevel edges catching the
// light with gliding highlights and floor reflections, sparks running into the floor, star glints, a gold light wave
// on the floor chart (exactly on the drawn candles), a live candle forming at its tip, drifting gold motes and bokeh.
// MetalsBarsSheen (inside the artwork column): star glints on the bars; the page's floating price tags float gently.
// Everything pauses off screen and in hidden tabs; prefers-reduced-motion shows the still picture only.
import { METALS_STAGE } from '@/lib/fx-bg/stage-sources';
import StagePicture from './StagePicture';
import { useEffect, useRef } from 'react';
import { mountMetalsCanvas, metalsAvoid } from '@/lib/fx-bg/metals-canvas';
import '@/styles/fx-metals-hero.css';

export default function MetalsHeroBackdrop() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = ref.current;
    const section = layer?.parentElement;
    if (!layer || !section) return;
    const stopCanvas = mountMetalsCanvas(layer, { avoid: metalsAvoid(section) });
    // the CSS animations left (bar glints, floating tags): paused off screen and in hidden tabs
    let visible = true;
    const ours = () => section.getAnimations({ subtree: true }).filter((a) =>
      (a as CSSAnimation).animationName?.startsWith('fx-metals-'));
    const apply = () => {
      const run = visible && !document.hidden;
      section.toggleAttribute('data-fx-metals-paused', !run);
      for (const a of ours()) { if (run) a.play(); else a.pause(); }
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; apply(); }, { rootMargin: '100px 0px' });
    io.observe(section);
    document.addEventListener('visibilitychange', apply);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', apply); stopCanvas(); };
  }, []);

  return (
    <div ref={ref} className="fx-metals-bg" aria-hidden="true">
      <div className="fx-metals-bg__stage"><StagePicture prefix={METALS_STAGE} /></div>
    </div>
  );
}

// Sits inside the artwork column's image wrapper, over the bars picture, in exactly the picture's box.
const GLINTS: Array<[number, number, number]> = [
  // x %, y % of the bars picture, delay s
  [45.6, 3.6, 0], [66.6, 14.8, 2.6], [27.4, 21.6, 5.1], [85.8, 27.2, 1.4], [54.6, 79.4, 3.9], [32.8, 71.6, 6.3],
];

// (src is kept so the call site stays the same; the bars sweep that used it was removed on 2026-11-25)
export function MetalsBarsSheen({ src }: { src: string }) {
  return (
    <span className="fx-metals-bars" aria-hidden="true" data-src={src}>
      {GLINTS.map(([x, y, d]) => (
        <span key={`${x}-${y}`} className="fx-metals-bars__glint" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />
      ))}
    </span>
  );
}
