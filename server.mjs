// Local preview entry point. Page discovery and response compression live in their own modules.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NEVER_PUBLIC } from './release-rules.mjs';
import { withSocialTags } from './site-meta.mjs';
import { createPreviewPages, LEGAL_ALIASES } from './preview-pages.mjs';
import { createBufferSender, isCompressible } from './preview-response.mjs';

// FX_ROOT: serve another folder, e.g. the public release output (npm run preview = FX_ROOT=../fxlyf-public, port 4174).
// Unset: this working folder (development; backups and sources in it are refused by isPrivate below).
const root = process.env.FX_ROOT ? path.resolve(process.env.FX_ROOT) : path.dirname(fileURLToPath(import.meta.url));
const IS_RELEASE = !!process.env.FX_ROOT;
const realRoot = fs.realpathSync.native(root);
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 4173);
const DEV_LOG = process.env.DEV_LOG === '1';

function startDevelopmentLogging() {
  if (!DEV_LOG) return;

  try {
    fs.watch(realRoot, { recursive: true }, (_eventType, filename) => {
      const relative = String(filename || '').replaceAll('\\', '/');
      if (!relative || NEVER_PUBLIC.test(relative)) return;
      console.log(`[watch] changed ${relative}`);
    });
  } catch (error) {
    console.warn(`[watch] unavailable: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// ---- production-readiness additions (21 Nov 2026; previous version: backup-before-production-readiness/server.mjs)
// SITE_URL: the public address in production (e.g. https://www.fxlyf.com) for canonical links, robots.txt
// and sitemap.xml. Unset (local preview): the address the browser used.
const SITE_URL = (process.env.SITE_URL || '').replace(/\/+$/, '');
// FX_FRAME_ANCESTORS: extra sites allowed to embed the F scene (only needed when the scene is served
// from its own subdomain, e.g. "https://www.fxlyf.com").
const SCENE_FRAME_ANCESTORS = ("'self' http://localhost:* http://127.0.0.1:* " + (process.env.FX_FRAME_ANCESTORS || '')).trim();
const SECURITY = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' };
const docHeaders = (isScene) => isScene
  ? { 'Content-Security-Policy': 'frame-ancestors ' + SCENE_FRAME_ANCESTORS }                 // the F scene is embedded by the home page
  : { 'X-Frame-Options': 'SAMEORIGIN', 'Content-Security-Policy': "frame-ancestors 'self'" }; // pages: no embedding by other sites
// Project files that are NOT the website (server, notes, backups, capture scripts, test output): never served,
// whatever the spelling - checked on the file's real path (Windows ignores case, trailing dots and 8.3 names).
const PRIVATE_TOP = new Set(['server.mjs', 'package.json', 'package-lock.json', 'readme.md', 'fxlyf-performance-notes.md', 'start-fxlyf.bat', 'verify-local.mjs', 'mirror.py', 'merge_fxlyf.py', 'localize_assets.py', 'capture-manifest.json', 'payload-original.json.upstream', 'index.html.nextjs-backup', 'bubbles.b64', '__pycache__', '_removed-old-sites', '_to_delete', 'node_modules', 'output', 'tools']);
function isPrivate(realFile) {
  const rel = path.relative(realRoot, realFile);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return true;
  const top = rel.split(path.sep)[0].toLowerCase();
  // 2026-11-28: nested files too (backups next to pages and scripts, *.src.js, payloads ...): release-rules.mjs
  return PRIVATE_TOP.has(top) || top.startsWith('.') || top.startsWith('backup') || /\.(md|py|bat|mjs)$/.test(top) || NEVER_PUBLIC.test(rel.split(path.sep).join('/'));
}
// addresses that are never a page or file of their own (helpers of the release output, hosting config)
const NOT_AN_ADDRESS = /^\/(?:_rsc|_fx_immutable)(?:\/|$)|^\/(?:vercel\.json|404\.html)$/i;
function siteOrigin(req) {
  if (SITE_URL) return SITE_URL;
  const h = String(req.headers.host || '');
  return 'http://' + (/^[a-z0-9.-]+(:\d+)?$/i.test(h) ? h : host + ':' + port);
}
// BASELINE=1 reproduces the site as it was before the performance work (for fair before/after
// measurements on the same machine at the same time). Never needed for normal use.
const BASELINE = process.env.BASELINE === '1';
const BASELINE_FILES = { '/fxlyf-perf.css': 'backup-before-sitewide/fxlyf-perf.css', '/fxlyf-old-f-logo.js': 'backup-before-sitewide/fxlyf-old-f-logo.js', '/fx-scene-agent.js': 'backup-before-sitewide/fx-scene-agent.js' };
function baselineHtml(html, isHome) {
  html = html.replace(/<script type="speculationrules">.*?<\/script>/s, '<script type="speculationrules">{"prerender":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/fx-scene/*"}},{"not":{"href_matches":"/*.*"}}]},"eagerness":"moderate"}]}</script>');
  if (!isHome) html = html.replace('<script src="/fxlyf-old-f-logo.js" defer=""></script>', '');
  else html = html.replace('</head>', '<link rel="stylesheet" href="/fxlyf-f-logo.css"/></head>');
  return html;
}
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp',
  '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff': 'font/woff',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.mp3': 'audio/mpeg', '.webm': 'audio/webm', '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4', '.wav': 'audio/wav', '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream',
};
const pages = createPreviewPages({ root, realRoot, release: IS_RELEASE, isPrivate });
const sendBuffer = createBufferSender({ compressionEnabled: !BASELINE });
const DEV_ONLY_OK = IS_RELEASE ? new Set() : new Set(['payload-original.json']);

const NOT_FOUND_PAGE = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | Fxlyf</title><link rel="icon" href="/favicon.svg"><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#05080e;color:#fff;font:16px/1.6 system-ui,sans-serif;text-align:center}h1{font-size:72px;margin:0;color:#c5ed51}a{display:inline-block;margin-top:24px;padding:12px 28px;border-radius:999px;background:#c5ed51;color:#05080e;text-decoration:none;font-weight:600}</style></head><body><main><h1>404</h1><p>This page could not be found.</p><a href="/">Back to home</a></main></body></html>';

const server = http.createServer((req, res) => {
  const requestStartedAt = Date.now();
  if (DEV_LOG) {
    res.once('finish', () => {
      console.log(`[request] ${req.method} ${req.url || '/'} -> ${res.statusCode} ${Date.now() - requestStartedAt}ms`);
    });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  let pathname, query;
  try { const u = new URL(req.url || '/', 'http://localhost'); pathname = decodeURIComponent(u.pathname); query = u.searchParams; }
  catch { res.writeHead(400); return res.end('Invalid URL'); }
  if (pathname.includes('\0') || pathname.includes(':')) { res.writeHead(400); return res.end(); }   // ':' = Windows alternate data streams

  // robots.txt and sitemap.xml (canonical page addresses only; the F scene is not a page)
  // (release output: its own generated robots.txt / sitemap.xml files are served as they are, as on the host)
  if ((pathname === '/robots.txt' || pathname === '/sitemap.xml') && !IS_RELEASE) {
    const origin = siteOrigin(req);
    let body, type;
    if (pathname === '/robots.txt') {
      type = 'text/plain; charset=utf-8';
      body = 'User-agent: *\nAllow: /\nDisallow: /fx-scene/\n\nSitemap: ' + origin + '/sitemap.xml\n';
    } else {
      type = 'application/xml; charset=utf-8';
      body = pages.sitemap(origin);
    }
    res.writeHead(200, Object.assign({ 'Content-Type': type, 'Cache-Control': 'no-cache' }, SECURITY));
    return res.end(req.method === 'HEAD' ? undefined : body);
  }

  // 2026-11-28: the three short legal addresses are permanent redirects to the canonical page (same as vercel.json)
  const alias = LEGAL_ALIASES[pathname.replace(/\/+$/, '').toLowerCase()];
  if (alias) {
    const qs = query.toString();
    res.writeHead(308, { Location: alias + (qs ? '?' + qs : ''), 'Cache-Control': 'public, max-age=3600', ...SECURITY });
    return res.end();
  }

  // In-app navigation (Next.js RSC request): send the page's data so the app switches pages itself.
  // Prefetch requests get "no content" - the page data is fetched (locally, in a few ms) on click.
  if (req.headers['rsc'] || req.headers['next-router-prefetch'] || query.has('_rsc')) {
    const isPrefetch = req.headers['next-router-prefetch'] || req.headers['next-router-segment-prefetch'];
    const vary = 'RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch';
    const data = isPrefetch || BASELINE ? null : pages.navigationData(pathname);
    if (data) return sendBuffer(req, res, 200, { 'Content-Type': 'text/x-component', 'Cache-Control': BASELINE ? 'private, no-cache' : 'public, max-age=86400', 'Vary': vary }, data.file, data.mtime, data.buf);
    res.writeHead(204, { 'Cache-Control': 'private, no-cache', 'Vary': vary }); return res.end();
  }
  // Next.js image optimizer URLs -> the image file itself (WebP version when available)
  if (pathname === '/_next/image' && query.get('url')) {
    try { pathname = decodeURIComponent(new URL(query.get('url'), 'http://localhost').pathname); }
    catch { res.writeHead(400); return res.end(); }
  }

  let file = path.resolve(root, (BASELINE && BASELINE_FILES[pathname]) || pages.mappedFile(pathname) || pathname.replace(/^\/+/, ''));
  // release output: hashed Next.js files live in _fx_immutable/ (Vercel reserves /_next/static/immutable/)
  if (IS_RELEASE && pathname.startsWith('/_next/static/immutable/') && !fs.existsSync(file)) file = path.resolve(root, '_fx_immutable', pathname.slice('/_next/static/immutable/'.length));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  try {
    let stat = fs.statSync(file);
    if (stat.isDirectory()) { file = path.join(file, 'index.html'); stat = fs.statSync(file); }
    if (!stat.isFile()) throw new Error('Not file');
    // not part of the website -> answered exactly like a missing file
    // (review 2026-11-29) NOT_AN_ADDRESS is checked on the file's real path too (other spellings: case, %2F, trailing
    // dots); a --with-scene release folder serves its own _payload.json (the scene needs it, as on the host)
    const realRel = '/' + path.relative(realRoot, fs.realpathSync.native(file)).split(path.sep).join('/');
    const sceneRelease = IS_RELEASE && realRel.toLowerCase() === '/_payload.json' && fs.existsSync(path.join(root, 'fx-scene'));
    // (the release answers /_next/static/immutable/* from _fx_immutable/ on purpose: that internal rewrite is allowed)
    const viaImmutable = IS_RELEASE && /^\/_next\/static\/immutable\//.test(pathname) && /^\/_fx_immutable\//i.test(realRel);
    if (NOT_AN_ADDRESS.test(pathname) || (NOT_AN_ADDRESS.test(realRel) && !viaImmutable) || (isPrivate(fs.realpathSync.native(file)) && !sceneRelease && !(pathname === '/_payload.json' && DEV_ONLY_OK.has(path.relative(root, file))))) throw new Error('Not public');
    const isScene = /^\/fx-scene(\/|$)/.test(pathname);
    // Same picture, much smaller file: the pre-made WebP (_optimized/...) for browsers that accept it.
    let type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    if (/\.(png|jpe?g)$/i.test(file) && (req.headers.accept || '').includes('image/webp')) {
      const webp = path.join(root, '_optimized', path.relative(root, file) + '.webp');
      // (some twins are the owner's sharper AI copies, larger than the PNG on purpose: served whatever their size)
      try { const ws = fs.statSync(webp); if (ws.isFile()) { file = webp; stat = ws; type = 'image/webp'; } } catch {}
      // phones (Client Hint Sec-CH-Viewport-Width <= 480, sent by Chromium browsers after the page's Accept-CH): the phone
      // copy of a hero picture when one exists (build-image-fixes.mjs step 4: same picture at 1100 px). No hint: normal file.
      // (a direct load's preload scanner asks before the viewport meta applies, so the width hint reads 980 then: phones
      // are also recognised by Sec-CH-UA-Mobile ?1, which Chromium phones send on every request without opt-in)
      const vw = Number(req.headers['sec-ch-viewport-width'] || 0), mobile = req.headers['sec-ch-ua-mobile'] === '?1';
      if (type === 'image/webp' && ((vw > 0 && vw <= 480) || mobile)) { try { const m = file.replace(/\.webp$/, '.m.webp'); const ms = fs.statSync(m); if (ms.isFile()) { file = m; stat = ms; } } catch {} }
    }
    const immutable = pathname.startsWith('/_next/static/');
    const media = /\.(png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|otf|mp4|webm)$/i.test(pathname);
    const cacheableAsset = !BASELINE && /\.(css|js|mjs)$/i.test(pathname) && (pathname.startsWith('/fx-bg/') || pathname.startsWith('/fxlyf-'));
    const lastModified = stat.mtime.toUTCString();
    const headers = {
      'Content-Type': type,
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : (media || cacheableAsset) ? (BASELINE ? 'public, max-age=3600' : 'public, max-age=86400') : (BASELINE && type.includes('text/html') ? 'no-store, no-cache, must-revalidate, max-age=0' : 'no-cache'),
      'Vary': /\.(png|jpe?g)$/i.test(pathname) ? 'Accept, Sec-CH-Viewport-Width, Sec-CH-UA-Mobile' : 'Accept', 'Last-Modified': lastModified,
      ...(type.startsWith('text/html') ? { 'Accept-CH': 'Sec-CH-Viewport-Width' } : {}), ...SECURITY, ...(type.startsWith('text/html') ? docHeaders(isScene) : {}),
    };
    const ims = req.headers['if-modified-since'];
    if (!(BASELINE && type.includes('text/html')) && !req.headers.range && ims && Math.floor(stat.mtimeMs / 1000) <= Math.floor(Date.parse(ims) / 1000)) {
      res.writeHead(304, { 'Cache-Control': headers['Cache-Control'], 'Last-Modified': lastModified, 'Vary': 'Accept, Accept-Encoding' });
      return res.end();
    }
    // Byte ranges (video/audio) are sent uncompressed, straight from disk.
    const range = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
    if (range && stat.size) {
      let start = 0, end = stat.size - 1;
      if (range[1]) start = Number(range[1]);
      if (range[2]) end = Number(range[2]);
      if (!range[1] && range[2]) { start = Math.max(0, stat.size - Number(range[2])); end = stat.size - 1; }
      if (start > end || end >= stat.size) { res.writeHead(416, { 'Content-Range': 'bytes */' + stat.size }); return res.end(); }
      headers['Accept-Ranges'] = 'bytes'; headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + stat.size;
      headers['Content-Length'] = String(end - start + 1);
      res.writeHead(206, headers);
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
    }
    if (BASELINE && type.includes('text/html')) {
      const body = Buffer.from(baselineHtml(fs.readFileSync(file, 'utf8'), /fxlyf-home\.html$/.test(file)));
      headers['Content-Length'] = String(body.length); res.writeHead(200, headers); return res.end(req.method === 'HEAD' ? undefined : body);
    }
    // Pages: a canonical link in the <head> as the page is sent (the three duplicate legal pages point
    // to the address the site links to). The page files on disk are not changed.
    if (type.startsWith('text/html') && !isScene) {
      // the page's address from the FILE that is sent, never from the request text (review 2026-11-29: a path such as
      // /forex/"><script>.../.. resolved to forex/index.html and was reflected into the canonical / og:url tags)
      const relFile = path.relative(root, file).split(path.sep).join('/');
      const route = /^(fxlyf-home|index)\.html$/i.test(relFile) ? '/' : '/' + relFile.replace(/\/index\.html$/i, '');
      const href = siteOrigin(req) + (LEGAL_ALIASES[route] || route);
      let html = fs.readFileSync(file, 'utf8');
      if (!/<link[^>]+rel="canonical"/i.test(html)) html = html.replace('</head>', '<link rel="canonical" href="' + href + '"/></head>');
      html = withSocialTags(html, href, siteOrigin(req));   // only the tags the page lacks
      return sendBuffer(req, res, 200, headers, file + '|' + href, stat.mtimeMs, Buffer.from(html));
    }
    if (isCompressible(type) && stat.size < 16 * 1024 * 1024) {
      return sendBuffer(req, res, 200, headers, file, stat.mtimeMs, fs.readFileSync(file));
    }
    headers['Accept-Ranges'] = 'bytes'; headers['Content-Length'] = String(stat.size);
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
  } catch {
    if (!path.extname(pathname) && req.headers.accept?.includes('text/html')) {
      // unknown page: real 404 status, with a simple FXLYF page linking home
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', ...SECURITY, ...docHeaders(false) });
      return res.end(NOT_FOUND_PAGE);
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY }); res.end('Not found');
  }
});
server.listen(port, host, () => {
  console.log('FXLYF local site: http://' + host + ':' + port);
  if (DEV_LOG) {
    console.log('[dev] request logging enabled');
    console.log('[dev] file watching enabled; refresh the browser after saving a page');
    startDevelopmentLogging();
  }
});
