"use client";
// Forex page hero background: the owner's world-map artwork (design/fx-bg-forex/forex-source.png, sent 2026-11-24
// as fxlyf-forex-background.zip) as a real 8K master cut into responsive files (scripts/build-forex-background.mjs),
// with the animation drawn on one canvas by lib/fx-bg/forex-canvas.ts (2026-11-25): route comets in a chain with
// landing flashes, breathing city beacons, twinkling map dots, data streams, self-drawing city links, a light wave
// over every candle of the chart with a comet on the price line, a live candle forming at the end of the chart with
// its price line and tag, currency tags with ticking prices next to cities, faint floating currency symbols, dust,
// the slow camera drift (applied to the picture too) and a breathing glow (CSS). Styles: "Forex page hero background"
// in styles/fxlyf-enhancements.css. The earlier SVG layer (~200 CSS-animated elements) was re-rasterised every frame
// and held Edge at ~30 fps: see docs/FXLYF-3D-BACKGROUNDS.md.
// The markup is static (no random values), so server and client render the same HTML. The canvas starts after
// hydration. The local reference site has the same layer as fx-bg/forex/forex-hero.js + .css; keep both in step.
import { useEffect, useRef } from "react";
import {
  FOREX_ART_H,
  FOREX_ART_W,
  FOREX_PICTURE as P,
  FOREX_TIERS as Q,
  forexAvoid,
  mountForexCanvas,
} from "@/lib/fx-bg/forex-canvas";

const W8 = 7680,
  H8 = Math.round((FOREX_ART_H * W8) / FOREX_ART_W);

export default function ForexHeroBackground() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = layer.current,
      section = el?.closest("section");
    if (!el || !section) return;
    return mountForexCanvas(el, { avoid: forexAvoid(section) });
  }, []);

  return (
    <div className="fxf" aria-hidden="true" ref={layer}>
      <div className="fxf__media">
        {/* One file per screen class (same media queries as the local site's CSS / JS, FOREX_TIERS): phones get the
            right-hand slice that cover + object-position 100% shows there (tall enough for 3x phones); 1x screens
            1920 wide; high-DPI / 2K+ screens 3840; only screens over ~3600 device px get the 8K file.
            decoding="sync": the map is painted in the same frame as the headline. */}
        <picture>
          <source
            media={Q.narrow}
            type="image/avif"
            srcSet={`${P}-portrait-narrow.avif`}
            width={1700}
            height={3400}
          />
          <source
            media={Q.portrait}
            type="image/avif"
            srcSet={`${P}-portrait.avif`}
            width={2108}
            height={3400}
          />
          <source
            media={Q.portrait}
            srcSet={`${P}-1920.webp`}
            width={1920}
            height={1104}
          />
          <source
            media={Q.q8k}
            type="image/avif"
            srcSet={`${P}-7680.avif`}
            width={W8}
            height={H8}
          />
          <source
            media={Q.q8k}
            srcSet={`${P}-7680.webp`}
            width={W8}
            height={H8}
          />
          <source
            media={Q.q4k}
            type="image/avif"
            srcSet={`${P}-3840.avif`}
            width={3840}
            height={2208}
          />
          <source
            media={Q.q4k}
            srcSet={`${P}-3840.webp`}
            width={3840}
            height={2208}
          />
          <source
            type="image/avif"
            srcSet={`${P}-1920.avif`}
            width={1920}
            height={1104}
          />
          <img
            className="fxf__img"
            src={`${P}-1920.webp`}
            alt=""
            width={1920}
            height={1104}
            decoding="sync"
            fetchPriority="high"
          />
        </picture>
      </div>
      <canvas className="fxf__canvas" />
      <div className="fxf__glow" />
      <div className="fxf__shade" />
    </div>
  );
}
