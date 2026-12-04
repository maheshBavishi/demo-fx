// Content release scanner. Fetches every route from a running build and checks its full HTML (including
// the inline page data) against content/release-rules.json, and every client JavaScript file the pages
// reference (/_next/static/...js, followed recursively): withheld content must not ship in the browser
// JavaScript either (scripts/client-chunks.mjs).
// Usage: node scripts/content-scan.mjs [baseUrl=http://127.0.0.1:3000] [out.json]
// Exit code 1 if any 'block' rule matches (the build must not be published); 'review' hits are reported.
import fs from 'node:fs';
import { ROUTES } from './routes.mjs';
import { chunkRefs, cssModuleNames, scanChunk } from './client-chunks.mjs';

const rules = JSON.parse(fs.readFileSync(new URL('../content/release-rules.json', import.meta.url), 'utf8'));
const [base = 'http://127.0.0.1:3000', out] = process.argv.slice(2);
const compile = (r) => ({ ...r, re: new RegExp(r.pattern, (r.flags || '') + 'g') });
const block = rules.block.map(compile), review = rules.review.map(compile);

function scan(raw) {
  // hashed CSS-module class names (e.g. whyYumePrime-module-scss-module__MV_Sga__grid) are not content
  // + the visible text with tags removed and entities decoded: "&lt; 20<span>ms</span>" must read "< 20 ms"
  const cleaned = raw.replace(/https?:\/\/(?:127\.0\.0\.1|localhost):\d+(?=\/|[\s\x22\x27\\<]|$)/gi, 'http://localhost').replace(/[\w-]*-module-scss-module__[\w-]+/g, '');
  const visible = cleaned.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#x27;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ');
  const html = `${cleaned}\n${visible}`;
  const find = (list) => list.flatMap((r) => [...html.matchAll(r.re)].map((m) => ({ id: r.id, label: r.label, match: m[0] })));
  return { block: find(block), review: find(review) };
}

const report = { base, scannedAt: new Date().toISOString(), routes: {}, chunks: {} };
let blocked = 0;
const chunkRoutes = new Map();   // chunk path -> routes that reference it
const moduleNames = new Set();   // CSS-module file names (not content, see client-chunks.mjs)
for (const route of ROUTES) {
  const res = await fetch(base + route);
  const html = await res.text();
  cssModuleNames(html, moduleNames);
  for (const c of chunkRefs(html)) chunkRoutes.set(c, [...(chunkRoutes.get(c) || []), route]);
  const r = scan(html);
  blocked += r.block.length;
  const count = (hits) => Object.entries(hits.reduce((a, h) => ((a[`${h.id} ${h.label}`] = (a[`${h.id} ${h.label}`] || 0) + 1), a), {}));
  report.routes[route] = { status: res.status, block: r.block, review: count(r.review).map(([k, n]) => ({ rule: k, count: n })) };
  const rev = report.routes[route].review.map((x) => `${x.rule.split(' ')[0]}×${x.count}`).join(' ');
  console.log(`${String(res.status).padEnd(4)}${route.padEnd(62)} block ${String(r.block.length).padEnd(3)} review ${rev}`);
  for (const h of r.block) console.log(`      BLOCK ${h.id} ${h.label}: "${h.match}"`);
}
// client JavaScript: every chunk referenced by a page, and the chunks those reference
const queue = [...chunkRoutes.keys()], seen = new Set(queue), texts = new Map();
while (queue.length) {
  const c = queue.shift();
  const res = await fetch(base + c);
  const js = res.ok ? await res.text() : '';
  texts.set(c, { status: res.status, js });
  cssModuleNames(js, moduleNames);
  for (const ref of chunkRefs(js)) if (!seen.has(ref)) { seen.add(ref); queue.push(ref); chunkRoutes.set(ref, [`(via ${c})`]); }
}
let chunkBlocked = 0, chunkErrors = 0;
for (const [c, { status, js }] of texts) {
  if (status !== 200) { chunkErrors++; console.log(`${String(status).padEnd(4)}${c}  (not fetched)`); continue; }
  const hits = scanChunk(js, block, moduleNames);
  if (!hits.length) continue;
  chunkBlocked += hits.length;
  report.chunks[c] = { routes: chunkRoutes.get(c), block: hits };
  console.log(`JS  ${c.padEnd(62)} block ${hits.length}  (used by ${chunkRoutes.get(c).slice(0, 3).join(' ')}${chunkRoutes.get(c).length > 3 ? ' ...' : ''})`);
  for (const h of hits) console.log(`      BLOCK ${h.id} ${h.label}: "${h.match}"  ...${h.context}...`);
}
console.log(`\nClient JavaScript: ${texts.size} file(s) scanned, ${chunkBlocked} blocked item(s)${chunkErrors ? `, ${chunkErrors} not fetched` : ''}.`);
blocked += chunkBlocked + chunkErrors;
report.chunksScanned = texts.size;
report.totalBlock = blocked;
if (out) fs.writeFileSync(out, JSON.stringify(report, null, 1));
console.log(blocked ? `\nRELEASE GATE FAILED: ${blocked} blocked item(s).` : '\nRelease gate passed: no blocked content. Review items above still need approval.');
process.exit(blocked ? 1 : 0);
