# FXLYF — Asset rights register

Inventory of what `public/` and the styles ship (2026-11-22). "Rights" = what is known; nothing here is a
licence check by a lawyer. Release builds serve only the rows marked *served*.

| Asset | Files | Origin | Rights status | In release builds |
|---|---|---|---|---|
| Site images (heroes, cards, icons, logo SVG) | `public/assets/images/**`, `public/assets/logo/**` (WebP copies of the captured PNGs) | Captured from fxlyf-webapp.vercel.app | Presumed FXLYF-owned or licensed by the site's creator — **confirm with the owner** (who made them; AI-generated or stock licence?) | Served |
| GeneralSans (4 weights, OTF) | `public/assets/font/` | Captured site; typeface by Indian Type Foundry, distributed via Fontshare | Fontshare fonts are offered free for commercial use under the ITF Free Font License (from general knowledge, not re-checked) — **confirm the licence terms** | Served |
| Stardos Stencil (one WOFF2) | `public/fonts/2accfd223eb11211-…woff2` | Captured site (Next.js font) | Google Fonts typeface, SIL Open Font License (general knowledge) | Served |
| Favicons | `public/favicon.ico`, `favicon.svg` | Captured site | As site images | Served |
| **3D F-logo scene** (Nuxt bundle, page shell, landing scripts) | `public/fx-scene/`, `public/_nuxt/` (51 files), `public/fx-landing.*`, `public/fx-scene-agent.js` | **Hashgraph Ventures** website | **Disputed — no rights on record** (compliance A9) | **Not served** (404, `next.config.ts` rewrites) |
| 3D model | `public/gl/global/logo.glb` | Hashgraph Ventures scene | Disputed | **Not served** |
| Hashgraph Title font | `public/fonts/Hashgraph-Title.woff2` | Hashgraph Ventures | Third-party brand font, no rights | **Not served** |
| PP Neue Montreal SemiBold | `public/fonts/PPNeueMontreal-SemiBold.woff2` | Hashgraph scene | **Commercial typeface (Pangram Pangram) — licence required** | **Not served** |
| Scene page data | `hashgraphvc-local\payload-original.json` | Hashgraph Ventures CMS | Third-party content | Never copied into the project |
| create-next-app template icons | `next.svg`, `vercel.svg`, `file.svg`, `globe.svg`, `window.svg` | Project template | — | Deleted (unused) |
| Code libraries | `package.json` dependencies (Next.js, React, zod) | npm | MIT-licensed open source | Bundled |

Verified by `tests/e2e/release.spec.ts` ("third-party scene files are not served"): every disputed path
answers 404 on the release build; the site's own font still answers 200.

**Needed from the owner:** who created the site images and the FXLYF logo, under what licence; confirm the
GeneralSans licence; decide whether to commission an FXLYF-owned replacement for the 3D logo (separate design task).
