'use client';
// Partners (Introducing Broker) hero background (owner artwork: fxlyf-partner-background-8k.zip, 2026-11-27):
// champagne light beams and caustic reflections on dark graphite. Picture: the 8K remaster
// (scripts/remaster-partner-8k.py), AVIF / WebP sizes picked in CSS (styles/fx-partner-bg.css) by viewport and pixel
// density, painted on the stage (the picture's own box). Motion (after hydration): ONE canvas,
// lib/fx-bg/partner-canvas.ts. Paused off screen and in hidden tabs; reduced motion = still picture. The hero carries
// data-fx-bg-skip, so FxBackgrounds mounts no WebGL scene there. Layout stays in styles/fx-partner-hero.css.
import StagePicture from './StagePicture';
import { useEffect, useRef } from 'react';
import { mountPartnerCanvas, partnerAvoid, partnerFocus } from '@/lib/fx-bg/partner-canvas';
import '@/styles/fx-partner-bg.css';

export default function PartnerHeroBackdrop() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = ref.current;
    const section = layer?.parentElement;
    if (!layer || !section) return;
    return mountPartnerCanvas(layer, { avoid: partnerAvoid(section), focus: partnerFocus(section) });
  }, []);
  return (
    <div ref={ref} className="fx-partner-bg" aria-hidden="true">
      <div className="fx-partner-bg__stage"><StagePicture prefix="/fx-bg/partner-bg/partner-8k" /></div>
    </div>
  );
}
