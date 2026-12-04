'use client';
// Indices page hero background (owner artwork: fxlyf-indices-background-8k.zip, see scripts/build-indices-background.mjs).
// The backdrop picture (dark emerald fog, two glowing price lines, flowing floor waves) is server-rendered, so it is
// there from the first paint. After hydration lib/fx-bg/indices-scene.ts adds the motion:
//   - a canvas at the screen's own pixel density: light travelling along the price lines and floor waves, drifting
//     and twinkling particles (sharp on high-DPI / 4K screens)
//   - the page's globe + ticker-cards picture split into layers: the cards float on their own, a soft glow breathes
//     behind the globe, the arrow pulses, an energy spark runs up it, grid nodes twinkle (styles/fx-indices-hero.css)
// Everything pauses off screen and in hidden tabs; reduced motion gets one still frame. No WebGL; if the picture
// cannot load, a CSS-painted emerald fog shows instead. The same code runs on the local reference site.
import { useEffect, useRef } from 'react';
import { mountIndicesScene, watchIndicesAnimations } from '@/lib/fx-bg/indices-scene';
import '@/styles/fx-indices-hero.css';

const SRC = '/fx-bg/indices/indices-bg.webp';
const SRC_1X = '/fx-bg/indices/indices-bg-1x.webp';
const SRCSET_WEBP = `${SRC_1X} 1672w, ${SRC} 3344w`;
const SRCSET_AVIF = '/fx-bg/indices/indices-bg-1x.avif 1672w, /fx-bg/indices/indices-bg.avif 3344w';
// cover, right-aligned: the picture is at least as wide as the hero; phones get 1x AVIF directly
const SIZES = '(max-width: 768px) 180vh, max(100vw, 178vh)';

export default function IndicesHeroBackdrop() {
  const ref = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const root = ref.current, canvas = canvasRef.current, section = root?.parentElement;
    if (!root || !canvas || !section) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stops: Array<() => void> = [mountIndicesScene(canvas, section, { still }), watchIndicesAnimations(section)];
    return () => {
      stops.forEach((f) => f());
    };
  }, []);

  return (
    <div ref={ref} className="fx-idx-bg" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative CSS-positioned layer, srcset chosen here */}
      <picture style={{ display: 'contents' }}>
        <source type="image/avif" srcSet={SRCSET_AVIF} sizes={SIZES} />
        <img className="fx-idx-bg__img" src={SRC} srcSet={SRCSET_WEBP} sizes={SIZES} alt="" decoding="sync" fetchPriority="high" draggable={false} />
      </picture>
      <canvas ref={canvasRef} className="fx-idx-bg__canvas" />
    </div>
  );
}
