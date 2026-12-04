// Checks a deployed (protected) staging URL. Read-only: GET requests only.
// Usage (PowerShell):  $env:VERCEL_AUTOMATION_BYPASS_SECRET='<secret>'; node scripts/staging-check.mjs https://<staging-url>
// The secret is read from the environment, never from the command line, and is never printed.
import fs from 'node:fs';
import { ROUTES } from './routes.mjs';

const base = (process.argv[2] || '').replace(/\/+$/, '');
if (!/^https:\/\//.test(base)) { console.error('Give the staging URL (https://…)'); process.exit(2); }
const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
const headers = secret ? { 'x-vercel-protection-bypass': secret } : {};
const rules = JSON.parse(fs.readFileSync(new URL('../content/release-rules.json', import.meta.url), 'utf8'));
const block = rules.block.map((r) => ({ ...r, re: new RegExp(r.pattern, (r.flags || '') + 'g') }));
const noClasses = (h) => h.replace(/[\w-]*-module-scss-module__[\w-]+/g, '');   // CSS-module class names are not content
const visible = (h) => h.replace(/[\w-]*-module-scss-module__[\w-]+/g, '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const fails = [], notes = [];
const check = (ok, msg) => { (ok ? notes : fails).push(msg); console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); };

// 1. protection: without the secret the site must not be readable
const anon = await fetch(base + '/', { redirect: 'manual' });
check(anon.status === 401 || anon.status === 403 || (anon.status >= 300 && anon.status < 400), `deployment protection active (anonymous GET / → ${anon.status})`);
if (!secret) { console.log('No VERCEL_AUTOMATION_BYPASS_SECRET set: content checks skipped.'); process.exit(fails.length ? 1 : 0); }

// 2. headers on a page
const home = await fetch(base + '/', { headers });
const h = home.headers;
check(home.status === 200, `GET / with bypass → ${home.status}`);
check((h.get('x-robots-tag') || '').includes('noindex'), `X-Robots-Tag noindex (${h.get('x-robots-tag')})`);
check((h.get('content-security-policy') || '').includes("frame-ancestors 'self'"), 'Content-Security-Policy present');
check(h.get('x-content-type-options') === 'nosniff', 'X-Content-Type-Options nosniff');
check(!h.get('x-powered-by'), 'no X-Powered-By');
const robots = await (await fetch(base + '/robots.txt', { headers })).text();
check(/Disallow: \//.test(robots), 'robots.txt disallows everything');

// 3. every route: 200, no blocked content
for (const route of ROUTES) {
  const res = await fetch(base + route, { headers });
  const html = await res.text();
  const t = `${noClasses(html)}\n${visible(html)}`;
  const hits = block.flatMap((r) => [...t.matchAll(r.re)].map((m) => `${r.id} "${m[0]}"`));
  check(res.status === 200 && hits.length === 0, `${route} → ${res.status}${hits.length ? ' BLOCKED: ' + hits.slice(0, 3).join(', ') : ''}`);
}

// 4. third-party scene assets withheld
for (const p of ['/fx-scene/index.html', '/_nuxt/CEHeSSSx.js', '/fonts/PPNeueMontreal-SemiBold.woff2']) {
  const s = (await fetch(base + p, { headers })).status;
  check(s === 404, `${p} → ${s} (must be 404)`);
}
console.log(fails.length ? `\nSTAGING CHECK FAILED: ${fails.length}` : `\nStaging check passed (${notes.length} checks).`);
process.exit(fails.length ? 1 : 0);
