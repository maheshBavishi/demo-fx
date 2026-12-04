'use client';
import { useLayoutEffect, useRef } from 'react';
import { mountFxBackground, type FxScene } from '@/lib/fx-bg/engine';

export default function FxRequiredScene({
  scene,
  overlay,
  intensity,
  quiet,
}: {
  scene: FxScene;
  overlay: 'stage' | 'floor';
  intensity?: number;
  quiet?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (process.env.NEXT_PUBLIC_FX_BACKGROUNDS === 'off') return;
    const host = ref.current?.parentElement;
    if (!host || host.querySelector(':scope > .fx-bg')) return;
    return mountFxBackground(host, { scene, overlay, intensity, quiet });
  }, [scene, overlay, intensity, quiet]);

  return <span ref={ref} hidden aria-hidden="true" />;
}
