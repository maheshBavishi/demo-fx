'use client';

// Premium Contact artwork: smoked glass, platinum folds and a dedicated portrait composition.
// Keep the layers in step with hashgraphvc-local/fx-bg/contact/contact-hero.js.
import { useEffect, useRef } from 'react';
import '@/styles/fx-contact-hero.css';

const W = 1672, H = 941;
const WIDTHS = [960, 1672, 3344];
const set = (ext: string) => WIDTHS.map((w) => `/fx-bg/contact/contact-premium-v4-${w}.${ext}?v=glass4 ${w}w`).join(', ');
// the stage covers the hero: as wide as the hero, or 1.78 x its height (taller phone heroes: about 1.8 x the screen height)
const SIZES = '(min-aspect-ratio: 1672/941) 100vw, 180vh';

function layoutPosition(element: HTMLElement) {
  let x = 0, y = 0;
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y };
}

export default function ContactHeroBackground() {
  const layer = useRef<HTMLDivElement>(null);
  const halo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = layer.current?.closest('section');
    const glow = halo.current;
    const card = section?.querySelector<HTMLElement>('[class*="__grid"] [class*="__form"]');
    if (!section || !glow || !card) return;
    const place = () => {
      // Offset positions ignore the card's reveal transform so the light stays at its final position.
      const origin = layoutPosition(section), box = layoutPosition(card);
      glow.style.setProperty('--hx', `${box.x - origin.x}px`);
      glow.style.setProperty('--hy', `${box.y - origin.y}px`);
      glow.style.setProperty('--hw', `${card.offsetWidth}px`);
      glow.style.setProperty('--hh', `${card.offsetHeight}px`);
    };
    place();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', place);
      return () => window.removeEventListener('resize', place);
    }
    const observer = new ResizeObserver(place);
    observer.observe(section);
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="cnt" aria-hidden="true" ref={layer}>
      <div className="cnt__stage">
        <picture>
          <source media="(max-width: 768px)" type="image/avif" srcSet="/fx-bg/contact/contact-premium-v4-portrait-941.avif?v=glass4" />
          <source media="(max-width: 768px)" type="image/webp" srcSet="/fx-bg/contact/contact-premium-v4-portrait-941.webp?v=glass4" />
          <source type="image/avif" srcSet={set('avif')} sizes={SIZES} />
          <img className="cnt__img" alt="" width={W} height={H} decoding="sync" fetchPriority="high" draggable={false}
            src="/fx-bg/contact/contact-premium-v4-1672.webp?v=glass4" srcSet={set('webp')} sizes={SIZES} />
        </picture>
      </div>
      <div className="cnt__halo" ref={halo} />
      <div className="cnt__grain" />
      <div className="cnt__shade" />
    </div>
  );
}
