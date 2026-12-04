'use client';
// Company page hero background (2026-11-26): the owner's faceted-graphite artwork with the emerald plane
// (design/fx-bg-company/company-source.png, fxlyf-company-background-8k.zip), as a real 8K master cut into
// responsive files (scripts/build-company-background.mjs), with the animation on one canvas
// (lib/fx-bg/company-canvas.ts): light runners along the lit edges, a corner flare, breathing edges, emerald haze in
// the green plane, glints, floating motes, the wet floor shimmering and mirroring the runners, a slow drift and a
// breathing glow (CSS). Replaces the WebGL globe that this hero had (its rule is gone from FX_BACKGROUND_RULES).
// Styles: styles/fx-company-hero.css. Static markup (no random values): server and client render the same HTML.
// The local reference site has the same layer as fx-bg/company/company-hero.js + .css; keep both in step.
import { useEffect, useRef } from 'react';
import { COMPANY_ART_H, COMPANY_ART_W, COMPANY_PICTURE as P, COMPANY_TIERS as Q, companyAvoid, mountCompanyCanvas } from '@/lib/fx-bg/company-canvas';
import '@/styles/fx-company-hero.css';

const H8 = Math.round((COMPANY_ART_H * 7680) / COMPANY_ART_W);

export default function CompanyHeroBackground() {
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = layer.current, section = el?.closest('section');
    if (!el || !section) return;
    return mountCompanyCanvas(el, { avoid: companyAvoid(section) });
  }, []);
  return (
    <div className="fxc" aria-hidden="true" ref={layer}>
      <div className="fxc__media">
        {/* one file per screen class (COMPANY_TIERS, same queries as the local site): phones get the right-hand
            slice, 1x screens 1920, high-DPI / 2K+ screens 3840, only screens over ~3600 device px the 8K file */}
        <picture>
          <source media={Q.portrait} type="image/avif" srcSet={`${P}-portrait.avif`} width={1825} height={2944} />
          <source media={Q.portrait} srcSet={`${P}-1920.webp`} width={1920} height={1081} />
          <source media={Q.q8k} type="image/avif" srcSet={`${P}-7680.avif`} width={7680} height={H8} />
          <source media={Q.q8k} srcSet={`${P}-7680.webp`} width={7680} height={H8} />
          <source media={Q.q4k} type="image/avif" srcSet={`${P}-3840.avif`} width={3840} height={2161} />
          <source media={Q.q4k} srcSet={`${P}-3840.webp`} width={3840} height={2161} />
          <source type="image/avif" srcSet={`${P}-1920.avif`} width={1920} height={1081} />
          <img className="fxc__img" src={`${P}-1920.webp`} alt="" width={1920} height={1081} decoding="sync" fetchPriority="high" />
        </picture>
      </div>
      <canvas className="fxc__canvas" />
      <div className="fxc__glow" />
      <div className="fxc__shade" />
    </div>
  );
}
