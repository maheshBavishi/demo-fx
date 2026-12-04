// Local front for a `next start` server, so the same build can be measured over HTTP/1.1 and HTTP/2.
//   h2 (default): HTTPS + HTTP/2 (Chrome negotiates h2 through ALPN; check `nextHopProtocol` of the navigation entry).
//                 Self-signed certificate: open with Playwright `ignoreHTTPSErrors: true`.
//   PROXY_PROTO=http1: plain HTTP/1.1 (same hop as the h2 mode, so both protocols are compared through the same proxy).
// PROXY_PUBLIC=<dir>: serve /fx-bg/* and /assets/images/* from this frozen copy of public/ (with next.config.ts's
//   Cache-Control) instead of the live public/ folder, so another process rewriting artwork in public/ during a long
//   A/B series cannot change what either side serves.
// Usage: [PROXY_PROTO=http1] [PROXY_PUBLIC=dir] node scripts/perf/h2-proxy.mjs <listenPort> <targetPort> <certDir>
import http2 from 'node:http2';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const [listen = '3443', target = '3500', dir = '../fxlyf-perf-baseline/cert'] = process.argv.slice(2);
const PUB = process.env.PROXY_PUBLIC, H1 = process.env.PROXY_PROTO === 'http1';
const HOP = new Set(['connection', 'keep-alive', 'proxy-connection', 'transfer-encoding', 'upgrade', 'http2-settings', 'te', 'host']);
const TYPES = { '.avif': 'image/avif', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.gif': 'image/gif' };
const agent = new http.Agent({ keepAlive: true, maxSockets: 64 });

function frozen(req, res) {
  if (!PUB || (req.method !== 'GET' && req.method !== 'HEAD')) return false;
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!/^\/(fx-bg|assets\/images)\//.test(p) || p.includes('..')) return false;
  const file = path.join(PUB, p);
  let st; try { st = fs.statSync(file); } catch { st = null; }
  if (!st || !st.isFile()) { res.writeHead(404); res.end(); return true; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'content-length': st.size, 'cache-control': 'public, max-age=86400, stale-while-revalidate=604800' });
  if (req.method === 'HEAD') res.end(); else fs.createReadStream(file).pipe(res);
  return true;
}

const onRequest = (req, res) => {
  if (frozen(req, res)) return;
  const headers = {};
  for (const [k, v] of Object.entries(req.headers)) if (!k.startsWith(':') && !HOP.has(k)) headers[k] = v;
  headers.host = req.headers[':authority'] || req.headers.host || `127.0.0.1:${listen}`;
  headers['x-forwarded-proto'] = H1 ? 'http' : 'https';
  const up = http.request({ host: '127.0.0.1', port: +target, method: req.method, path: req.url, headers, agent }, (r) => {
    const out = {};
    for (const [k, v] of Object.entries(r.headers)) if (!HOP.has(k)) out[k] = v;
    res.writeHead(r.statusCode || 502, out);
    r.pipe(res);
  });
  up.on('error', (e) => { if (!res.headersSent) res.writeHead(502); res.end(String(e)); });
  req.pipe(up);
};
const server = H1 ? http.createServer({ keepAlive: true }, onRequest)
  : http2.createSecureServer({ key: fs.readFileSync(path.join(dir, 'key.pem')), cert: fs.readFileSync(path.join(dir, 'cert.pem')), allowHTTP1: true }, onRequest);
server.listen(+listen, '127.0.0.1', () => console.log(`${H1 ? 'http/1.1' : 'h2'} proxy ${H1 ? 'http' : 'https'}://127.0.0.1:${listen} -> http://127.0.0.1:${target}${PUB ? ` (frozen ${PUB})` : ''}`));
