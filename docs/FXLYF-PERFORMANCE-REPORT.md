# FXLYF — Performance report (reconstruction vs captured site)

**Lab data only** (Lighthouse 12 in headless Chrome on this PC, simulated throttling). Not real-user (field)
data — that needs a deployed site (PageSpeed Insights / Vercel Speed Insights). Machine had significant
background CPU load (Google Drive sync), so single runs vary by several points.

Method: `fxlyf-perf-reports\scripts\lhab-recon.cjs` — for each page and preset the captured site (:4173,
with all previous optimisations) and the reconstruction production build (:3300) are measured
back-to-back, alternating, same minutes. One run per cell (16 runs, 1 Lighthouse error). Raw JSON:
`fxlyf-perf-reports\reconstruction\lh_ab\`, log `lh_ab.log`. The 3D F-logo was **off** on the reconstruction
(switched off, see compliance A9) and **on** on the capture — this explains the home-page row.

## Final results (2026-11-21, after the fixes below)

| Page | Preset | Capture perf | Recon perf | Capture LCP | Recon LCP | Capture TBT | Recon TBT | Capture KB | Recon KB |
|---|---|---|---|---|---|---|---|---|---|
| `/` | desktop | 88 | **99** | 2 361 | 821 | 0 | 21 | 2 162 | 603 |
| `/` | mobile | 57 | **83** | 12 297 | 3 995 | 413 | 171 | 2 127 | 558 |
| `/forex` | desktop | 99 | 99 | 995 | 926 | 27 | 50 | 642 | 617 |
| `/forex` | mobile | 76 | 76 | 4 816 | 4 626 | 261 | 322 | 641 | 617 |
| `/contact` | desktop | 100 | 99 | 779 | 900 | 26 | 43 | 398 | 385 |
| `/contact` | mobile | 87 | 86 | 3 518 | 3 564 | 213 | 254 | 397 | 385 |
| `/blog/mt5-…` | desktop | 99 | 100 | 828 | 801 | 8 | 9 | 511 | 479 |
| `/blog/mt5-…` | mobile | ERROR (run failed) | **90** | — | 3 611 | — | 75 | — | 479 |

CLS 0 on every run of the final build. Accessibility 100 and Best Practices 100 on both sides, every run.

Reading: apart from the home page, the reconstruction is **equal to the optimised capture within run-to-run
noise** (±1–3 points), with slightly fewer bytes. The home-page gain comes from not loading the 3D scene
(~1.6 MB), not from a code improvement — when the scene is switched on again it will cost roughly what it
costs the capture. Mobile 90+ is reached on the blog article; market/picture-led pages stay ~76 because LCP
is the large hero image under simulated slow 4G (same limitation as documented for the capture).

## Regressions found and fixed in this round (measured)

| Problem (first A/B run) | Cause | Fix | After |
|---|---|---|---|
| `/forex` transferred **2 457 KB** vs 642 KB (capture) | (a) `footer.png` served as 785 KB PNG — the capture server swapped in a 58 KB WebP; (b) every page downloaded the **other pages'** images: React adds preload hints for every eager `<img>` of a route that Next.js prefetches, and header/footer links prefetch on sight | (a) CSS points to `footer.png.webp` (importer updated); (b) non-hero images `loading="lazy"`; internal links prefetch on intent (`components/navigation/IntentLink.tsx`) | **617 KB**; images on load 843 → 284 KB; hover→click navigation still 136–164 ms |
| Blog article mobile CLS 0.045 after making images lazy | article hero image (outside the detected hero) became lazy | first image of each page stays eager (importer rule) | CLS 0 |
| Home: ~1.6 MB 3D scene downloaded on every visit and never shown | scene needs unpublished third-party data | scene off by default (`NEXT_PUBLIC_FX_SCENE`) | home 2 210 → 558–603 KB |

## Not achieved / open

* Mobile Lighthouse 90+ on picture-led pages (LCP of the hero image on simulated slow 4G). Options with
  real impact, not done because they change the design or need approval: smaller/responsive hero images via
  `next/image` (needs image-quality sign-off), subsetting the 4 GeneralSans OTF fonts (~123 KB, licence check).
* Real-user Core Web Vitals (INP, LCP p75): need deployment + monitoring.
