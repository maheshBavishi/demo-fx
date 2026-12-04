import { CANONICAL_ALIAS } from './lib/seo';
import type { NextConfig } from 'next';
import { assertDeployable } from './lib/deploy-guard';

// refuses to build review/original content, the third-party scene, test settings or plain-HTTP receivers
// for anything that could become public (lib/deploy-guard.ts)
assertDeployable(process.env);
const releaseMode = (process.env.NEXT_PUBLIC_CONTENT_MODE || 'release') === 'release';

const isDev = process.env.NODE_ENV !== 'production';
const sceneOrigin = (process.env.NEXT_PUBLIC_FX_SCENE_ORIGIN || '').replace(/\/+$/, '');
// extra sites allowed to embed the F-logo scene (space separated origins), e.g. a scene subdomain setup
const extraAncestors = (process.env.FX_FRAME_ANCESTORS || '').trim();
const LOCAL = 'http://localhost:* http://127.0.0.1:*';

// Content Security Policy for the pages. Static pages (prerendered at build time) cannot carry a per-request
// nonce, so inline scripts are allowed with 'unsafe-inline' (Next.js streams its page data in inline
// scripts); everything else is restricted to this site. See docs/FXLYF-SECURITY-REPORT.md.
// Vercel preview deployments (login-protected staging) inject Vercel's comment toolbar; allow it there only.
const toolbar = process.env.VERCEL_ENV === 'preview';
const tb = (sources: string) => (toolbar ? ' ' + sources : '');
const pageCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}${tb('https://vercel.live')}`,
  `style-src 'self' 'unsafe-inline'${tb('https://vercel.live')}`,
  `img-src 'self' data: blob:${tb('https://vercel.live https://vercel.com')}`,
  `font-src 'self' data:${tb('https://vercel.live https://assets.vercel.com')}`,
  `connect-src 'self'${isDev ? ' ws: wss:' : ''}${tb('https://vercel.live wss://ws-us3.pusher.com')}`,
  `frame-src 'self' ${LOCAL}${sceneOrigin ? ' ' + sceneOrigin : ''}${tb('https://vercel.live')}`,
  "media-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const common = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
];

const nextConfig: NextConfig = {
  // always inlined (also when unset), so the minifier can drop code that only other content modes / the scene use
  env: { NEXT_PUBLIC_CONTENT_MODE: process.env.NEXT_PUBLIC_CONTENT_MODE || 'release', NEXT_PUBLIC_FX_SCENE: process.env.NEXT_PUBLIC_FX_SCENE || 'off' },
  // one build directory per content mode (lib/content-mode.ts): .next = release (default), e.g. .next-original
  distDir: process.env.NEXT_DIST_DIR || '.next',
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // the F-logo scene is opened from the other local address during development (see components/interactive/FLogo)
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  // A9: the F-logo scene and its files (Hashgraph Ventures site bundle, its fonts incl. the commercial PP Neue
  // Montreal, 3D model) stay unreachable while the scene is off — files in public/ would otherwise be
  // downloadable by URL even though nothing loads them. beforeFiles runs before public files are served.
  async redirects() {
    return Object.entries(CANONICAL_ALIAS).map(([source,destination]) => ({ source, destination, permanent: true }));
  },
  async rewrites() {
    const gone = '/__asset-not-published';
    // Never public, in any mode (2026-11-28 serving audit): backups, temp copies and working sources left next to
    // public files (*.bak-before-*, *.orig, *.tmp, *.src.js ...) would otherwise be downloadable by URL.
    // scripts/check-public-output.mjs fails the release check when such a file is in public/ at all.
    const neverPublic = ['/:p((?:.*/)?[^/]*\\.(?:bak|orig|old|tmp|rej|swp)(?:[-.][^/]*)?)', '/:p((?:.*/)?[^/]*\\.src\\.(?:js|css))',
      '/:p((?:.*/)?[^/]*\\.(?:md|map|mjs|py|log|upstream))'].map((source) => ({ source, destination: gone }));
    if (process.env.NEXT_PUBLIC_FX_SCENE === 'on') return { beforeFiles: neverPublic, afterFiles: [], fallback: [] };
    return {
      beforeFiles: [...neverPublic, ...['/fx-scene/:path*', '/_nuxt/:path*', '/gl/:path*', '/fx-landing.css', '/fx-landing.js', '/fx-scene-agent.js',
        '/fonts/Hashgraph-Title.woff2', '/fonts/PPNeueMontreal-SemiBold.woff2', '/fonts/Parabole-BoldText.woff2', '/_payload.json'].map((source) => ({ source, destination: gone }))],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [
      { source: '/:path*', headers: common },
      // pages and API: strict CSP, no framing by other sites
      {
        source: '/((?!fx-scene/|_nuxt/|gl/|fx-landing|fx-scene-agent|_payload).*)',
        headers: [{ key: 'Content-Security-Policy', value: pageCsp }, { key: 'X-Frame-Options', value: 'SAMEORIGIN' }],
      },
      // the F-logo scene: may be framed by this site (and the local preview addresses / configured origins)
      // connect-src: the prebuilt scene falls back to querying its original site's CMS (sanity.io) when its page
      // data (/_payload.json) is missing; never let visitors' browsers contact that third party.
      { source: '/fx-scene/:path*', headers: [{ key: 'Content-Security-Policy', value: `connect-src 'self'; frame-ancestors 'self' ${LOCAL}${extraAncestors ? ' ' + extraAncestors : ''}` }] },
      { source: '/_nuxt/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      // Smoother page switches (2026-11-25): public files were sent with max-age=0, so every page change re-checked the
      // four brand fonts and the favicon with the server (each page's stylesheet registers the fonts again) and text could
      // flash while waiting. These files are not content-hashed, so the cache is long but not "immutable": a changed
      // file reaches visitors within the max-age, and stale-while-revalidate refreshes it in the background.
      { source: '/assets/font/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=604800' }] },
      { source: '/fonts/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=604800' }] },
      { source: '/assets/:dir(images|logo)/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
      { source: '/fx-bg/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
      { source: '/:icon(favicon.svg|favicon.ico)', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
      // only an approved, indexable RELEASE build may be crawled; review/original builds never
      ...(process.env.SITE_INDEXABLE === 'true' && releaseMode ? [] : [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]),
    ];
  },
};

export default nextConfig;
