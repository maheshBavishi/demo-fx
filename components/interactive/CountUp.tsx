'use client';
// Animated number. The server renders the FINAL value (readable without JavaScript, by search engines and
// by screen readers); when the number scrolls into view it counts up from zero in an overlay, in the space
// the final value already reserves, so nothing around it moves. Respects "reduce motion".
import { useEffect, useRef, useState } from 'react';

interface Parsed { prefix: string; target: number; decimals: number; suffix: string }
/** "$9.6T+" -> $ / 9.6 / T+ ; "1:2000" -> "1:" / 2000 ; "< 12" -> "< " / 12. Values without a number are not animated. */
export function parseCount(value: string): Parsed | null {
  const m = value.match(/^(1:|[^0-9]*?)(\d+(?:[.,]\d+)?)(.*)$/);
  if (!m) return null;
  const num = m[2].replace(',', '.');
  const target = parseFloat(num);
  if (!isFinite(target) || target === 0) return null;
  return { prefix: m[1], target, decimals: (num.split('.')[1] || '').length, suffix: m[3] };
}
const fmt = (p: Parsed, v: number) => p.prefix + v.toFixed(p.decimals) + p.suffix;

export default function CountUp({ value, duration = 1600 }: { value: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [live, setLive] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current; const p = parseCount(value);
    if (!el || !p || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0, done = false;
    const run = () => {
      // Anchor t0 to the first rAF timestamp and clamp k to [0, 1] so begin-frame timestamps earlier than
      // performance.now() cannot produce negative eased values (e.g. "-0.0" or "1:-6") on the opening frames.
      let t0: number | null = null;
      const tick = (t: number) => {
        if (t0 === null) t0 = t;
        const k = Math.max(0, Math.min(1, (t - t0) / duration)), e = 1 - Math.pow(1 - k, 3);
        setLive(k < 1 ? fmt(p, p.target * e) : null);
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      setLive(fmt(p, 0));
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((en) => {
      if (en[0].isIntersecting && !done) { done = true; io.disconnect(); run(); }
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value, duration]);

  return (
    <span ref={ref} className="fx-count" data-counting={live !== null ? '' : undefined}>
      <span className="fx-count-final">{value}</span>
      {live !== null && <span className="fx-count-live" aria-hidden="true">{live}</span>}
    </span>
  );
}
