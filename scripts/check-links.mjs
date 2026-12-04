// Broken-link / missing-asset check: every internal link, image, script, stylesheet, font and preload
// referenced by the 29 routes of a running build must answer 2xx/3xx. Third-party scene paths are expected
// to answer 404 (withheld) and are reported separately if anything still references them.
// Usage: node scripts/check-links.mjs [base=http://127.0.0.1:3000] [extra header "name: value"]
import { ROUTES } from './routes.mjs';

const [base = 'http://127.0.0.1:3000', header] = process.argv.slice(2);
const headers = header ? { [header.split(':')[0].trim()]: header.slice(header.indexOf(':') + 1).trim() } : {};
const WITHHELD = /^\/(fx-scene|_nuxt|gl)\/|^\/fx-landing\.|^\/fx-scene-agent\.js|^\/fonts\/(Hashgraph|PPNeueMontreal)/;
const refs = new Map();   // url path -> Set(routes)
const add = (u, route) => {
  let p; try { const url = new URL(u, base); if (url.origin !== new URL(base).origin) return; p = url.pathname; } catch { return; }
  if (p.startsWith('/api/')) return;
  if (!refs.has(p)) refs.set(p, new Set()); refs.get(p).add(route);
};
for (const route of ROUTES) {
  const html = await (await fetch(base + route, { headers })).text();
  for (const m of html.matchAll(/(?:href|src)="([^"#]+)"/g)) add(m[1].replace(/&amp;/g, '&'), route);
  for (const m of html.matchAll(/srcSet="([^"]+)"/gi)) for (const part of m[1].split(',')) add(part.trim().split(' ')[0], route);
  for (const m of html.matchAll(/url\((\/[^)'"]+)\)/g)) add(m[1], route);
}
const broken = [], withheldRefs = [];
for (const [p, routes] of refs) {
  const res = await fetch(base + p, { headers, redirect: 'manual' });
  const ok = res.status < 400;
  if (WITHHELD.test(p)) { if (ok) broken.push(`${p} → ${res.status} (should be withheld)`); else withheldRefs.push(`${p} referenced by ${[...routes].slice(0, 3).join(', ')}`); continue; }
  if (!ok) broken.push(`${p} → ${res.status} (on ${[...routes].slice(0, 3).join(', ')})`);
}
console.log(`${refs.size} distinct internal URLs checked on ${ROUTES.length} routes`);
for (const w of withheldRefs) console.log('  withheld asset still referenced:', w);
for (const b of broken) console.log('  BROKEN', b);
console.log(broken.length ? `FAILED: ${broken.length} broken` : 'OK: no broken internal links or assets');
process.exit(broken.length ? 1 : 0);
