'use client';
// Account Types hero background (owner artwork: fxlyf-account-types-background-8k.zip, 2026-11-26): graphite ribbons
// with gold rims, warm light and a reflective floor. Picture: the 8K remaster (scripts/remaster-account-8k.py), AVIF /
// WebP sizes picked in CSS (styles/fx-account-hero.css) by viewport and pixel density, painted on the stage (the
// picture's own box). Motion (after hydration): ONE canvas, lib/fx-bg/account-canvas.ts - light pulses gliding along
// the gold rims with floor reflections, light spots flaring with star glints, shimmering floor reflections, warm
// breathing light, drifting gold motes and bokeh. Paused off screen and in hidden tabs; reduced motion = still picture.
// The hero carries data-fx-bg-skip, so FxBackgrounds mounts no WebGL scene there.
import StagePicture from './StagePicture';
import { useEffect, useRef } from 'react';
import { mountAccountCanvas, accountAvoid, accountFocus } from '@/lib/fx-bg/account-canvas';
import '@/styles/fx-account-hero.css';

export default function AccountHeroBackdrop() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = ref.current;
    const section = layer?.parentElement;
    if (!layer || !section) return;
    return mountAccountCanvas(layer, { avoid: accountAvoid(section), focus: accountFocus(section) });
  }, []);
  return (
    <div ref={ref} className="fx-acct-bg" aria-hidden="true">
      <div className="fx-acct-bg__stage"><StagePicture prefix="/fx-bg/account/account-8k" /></div>
    </div>
  );
}
