# FXLYF release boundary (2026-11-28)

Audit finding: the local server served backup and development files publicly. This document records the root cause,
the fix, the public output, the checks, and what still needs verifying on the host.

## Root cause

- **Local site (`hashgraphvc-local`)**: `server.mjs` serves its whole working folder. Its `isPrivate` rule only knew
  some **top-level** names (server.mjs, *.md, backup* folders ...). Nested files were public: 269 backups
  (`*.bak-before-*`, `*.bak-original-*`, 27.6 MB) next to pages, scripts and artwork, the inlined-script sources
  (`fxlyf-bg-ready.src.js`, `fxlyf-early-menu.src.js`, `fxlyf-inview.src.js`), and captured page data
  (`/_payload.json` → `payload-original.json`, `/payload-original.json`, `/privacy-policy/_payload.json`,
  `/assets/brand/logo-build.json`). 875 files / 111 MB were downloadable.
- **Staging copy** (`fxlyf-next-source/scripts/staging-exact-copy.mjs`): copied that folder with the same top-level-only
  rule, so the deployed staging copy carried the same files.
- **Next.js rebuild**: everything in `public/` is served by URL; 16 `*.bak-before-*` images, 3 `_nuxt/*.orig` and 1
  `_nuxt/*.upstream` bundle copies sat there (the latter 4 committed to git).

## Fix

| | Before | After |
|---|---|---|
| Local site release output | none (the working folder itself) | `FX/fxlyf-public/` built by `hashgraphvc-local/build-release.mjs` (481 files, 62.3 MB) |
| Local production preview | — | `npm run preview` in `hashgraphvc-local` → serves `../fxlyf-public` on 127.0.0.1:4174 with the same `server.mjs` (`FX_ROOT`) |
| Development server (4173) | nested backups/sources public | `isPrivate` also applies `release-rules.mjs` (`NEVER_PUBLIC`) to every nested path; `/_payload.json` stays for the local F only (dev) — **takes effect when the 4173 server is restarted** |
| Staging copy | own top-level-only copy | wrapper around `build-release.mjs --with-scene --private --site <origin>` + `release-check.mjs --allow-scene` |
| Rebuild `public/` | backups served | 20 files moved to `fxlyf-next-source/backups/public/` (gitignored); `next.config.ts` rewrites `*.bak*`, `*.orig`, `*.old`, `*.tmp`, `*.src.js/css`, `*.md`, `*.map`, `*.mjs`, `*.py`, `*.log`, `*.upstream` to a 404 in every mode; `/fonts/Parabole-BoldText.woff2` added to the scene files blocked while the scene is off |

**Release output contents** (`build-release.mjs`): every route's `index.html` (29 pages; `/` = `fxlyf-home.html`),
the run-time asset folders `_next`, `assets`, `fx-bg`, `favicons`, `_optimized` minus `NEVER_PUBLIC` files, top-level
scripts/styles/icons only when a page, stylesheet or script references them, and generated `404.html`, `robots.txt`
(private build: `Disallow: /`), `sitemap.xml` (only with `--site`), canonical links (with `--site`), `_rsc/*.txt`
(in-app navigation data) and `vercel.json` (routes: real 404 for anything unknown, no catch-all to Home; `_rsc/`,
`_fx_immutable/`, `vercel.json`, `404.html` are not addresses of their own). Vercel reserves
`/_next/static/immutable/`, so those files are stored in `_fx_immutable/` and answered at their original address
(also by the preview server).

**Checks** (repeatable): `npm run release` (build + `release-check.mjs`) and `npm run release:check` in
`hashgraphvc-local`; `npm run check:public` in `fxlyf-next-source` (scans `public/` and the build's static output).
Both fail on the file types found in the audit; both were shown to fail on a planted `*.bak-before-test` file.

## F logo iframe (Home, local site only)

The Home hero loads `/fx-scene/` — the captured Hashgraph Ventures page, trimmed to its F logo — in an iframe.
Recorded in Edge on all 29 routes (desktop + phone), the F needs only **48 files, 6.9 MB**: the scene page, 34
`_nuxt` files (of 18 MB), 3 fonts (Hashgraph-Title, the commercial PP Neue Montreal, Parabole), 4 `gl` files
(logo.glb, 3 textures), the captured page data (`/_payload.json`) and 4 helper scripts. Never requested: `sounds/`
(5.8 MB), `__cdn_sanity_io/` (1.6 MB), `draco/`, `basis/`, most of `_nuxt/`, `images/social-share.jpg`.

- **Public release (`npm run release`)**: the scene is NOT included (its loader `fxlyf-old-f-logo.js` is dropped from
  the pages), so Home shows the hero without the live F.
- **Private staging (`npm run release:scene`, `staging-exact-copy.mjs`)**: only those 48 files
  (`hashgraphvc-local/release-scene-files.json`).
- **Unresolved (compliance A9)**: no owned or licensed standalone FXLYF scene exists. The F is Hashgraph Ventures'
  scene code, model, fonts (PP Neue Montreal is a commercial font) and CMS payload. Before any public release with
  the F, the business must provide an FXLYF-owned scene or written rights; the rebuild keeps the scene off
  (`NEXT_PUBLIC_FX_SCENE` unset) and blocks its files.

## Verified (2026-11-28)

On the preview (`npm run preview`, 127.0.0.1:4174, from a freshly built `fxlyf-public`):
- 200: `/`, `/metals`, `/metals/`, `/forex`, `/privacy-policy`, `/kyc`, `/terms`, `/blog`, a blog article,
  `/introducing-broker`, `/account-type`, `/robots.txt`, `/favicon.svg`, `/fxlyf-site.js`, `/fxlyf-perf.css`,
  hero artwork (`/fx-bg/metals/metals-8k-1920.avif`, `/fx-bg/account/account-8k-3840.avif`), `/fx-bg/fx-bg.js`,
  `/_next/static/immutable/chunks/0nkfclgm3tqj7-rc2.js` (Cache-Control `public, max-age=31536000, immutable`),
  fonts (`/assets/font/GeneralSans-Medium.otf`, `public, max-age=86400`), in-app navigation data (RSC 200).
- 404: every previously exposed file (backups, `*.src.js`, `/_payload.json`, `/payload-original.json`,
  `/privacy-policy/_payload.json`, `/assets/brand/logo-build.json`), tooling and notes, the scene files,
  `/_rsc/...`, `/_fx_immutable/...`, `/vercel.json`, unknown pages and files.
- Page headers: `no-cache`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`,
  `Content-Security-Policy: frame-ancestors 'self'`, `Referrer-Policy`, `Permissions-Policy`.

## Hosting differences to verify on the host

- **Vercel** applies `vercel.json` routes; the preview applies `server.mjs`. Same answers by design, but routing
  order, header merging and the 204 for prefetches should be checked on a real (protected) deployment.
- **Compression and image negotiation**: `server.mjs` serves pre-made WebP twins (`_optimized/`) for PNG/JPEG requests
  when the browser accepts WebP and compresses with brotli itself; Vercel compresses on its own and does NOT do that
  WebP swap (the PNG is served). Pages work either way.
- **Cache headers**: on Vercel only `/_next/static/immutable/` gets the 1-year immutable header from `vercel.json`;
  images/fonts get Vercel's default (the preview sends `public, max-age=86400`). Add header routes if wanted.
- **Canonical links / sitemap / robots**: written at build time from `--site`; a public release needs the real
  address (`--site https://www.fxlyf.com`) and a decision to allow indexing (drop `--private`).
- The running 4173 development server still has the old code until it is restarted.
