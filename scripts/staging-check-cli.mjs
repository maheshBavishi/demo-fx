// Staging check through Vercel Deployment Protection using the logged-in Vercel CLI (`vercel curl` adds the
// bypass itself, so no secret is handled here). Read-only GET requests.
// Usage: node scripts/staging-check-cli.mjs https://<staging-url>
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { ROUTES } from './routes.mjs';

const base = (process.argv[2] || '').replace(/\/+$/, '');
if (!/^https:\/\//.test(base)) { console.error('Give the staging URL (https://…)'); process.exit(2); }
const rules = JSON.parse(fs.readFileSync(new URL('../content/release-rules.json', import.meta.url), 'utf8'));
const block = rules.block.map((r) => ({ ...r, re: new RegExp(r.pattern, (r.flags || '') + 'g') }));
const noClasses = (h) => h.replace(/[\w-]*-module-scss-module__[\w-]+/g, '');   // CSS-module class names are not content
const visible = (h) => h.replace(/[\w-]*-module-scss-module__[\w-]+/g, '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

/** GET through protection; returns { status, headers, body } */
function get(path) {
  const r = spawnSync('vercel', ['curl', path, '--deployment', base, '--', '-s', '-i'], { encoding: 'utf8', shell: true, env: { ...process.env, MSYS_NO_PATHCONV: '1' }, maxBuffer: 50 * 1024 * 1024 });
  const out = r.stdout || '';
  const blocks = out.split(/\r?\n\r?\n/);
  let i = 0; while (i < blocks.length - 1 && /^HTTP\/\S+ (100|30\d)/.test(blocks[i]) && /^HTTP\//.test(blocks[i + 1] || '')) i++;   // skip interim/redirect heads
  const head = blocks[i] || ''; const body = blocks.slice(i + 1).join('\n\n');
  const status = Number((head.match(/^HTTP\/\S+ (\d{3})/) || [])[1] || 0);
  const headers = Object.fromEntries(head.split(/\r?\n/).slice(1).map((l) => [l.slice(0, l.indexOf(':')).trim().toLowerCase(), l.slice(l.indexOf(':') + 1).trim()]));
  return { status, headers, body };
}

const fails = []; let passes = 0;
const check = (ok, msg) => { if (ok) passes++; else fails.push(msg); console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); };

const anon = await fetch(base + '/', { redirect: 'manual' });
check([302, 401, 403].includes(anon.status), `protection: anonymous GET / → ${anon.status}`);
const home = get('/');
check(home.status === 200, `GET / through protection → ${home.status}`);
check((home.headers['x-robots-tag'] || '').includes('noindex'), `X-Robots-Tag: ${home.headers['x-robots-tag']}`);
check((home.headers['content-security-policy'] || '').includes("frame-ancestors 'self'"), 'Content-Security-Policy present');
check(home.headers['x-content-type-options'] === 'nosniff', 'X-Content-Type-Options: nosniff');
check(!home.headers['x-powered-by'], 'no X-Powered-By');
check(/Disallow: \//.test(get('/robots.txt').body), 'robots.txt disallows all');
for (const route of ROUTES) {
  const r = route === '/' ? home : get(route);
  const t = `${noClasses(r.body)}\n${visible(r.body)}`;
  const hits = block.flatMap((x) => [...t.matchAll(x.re)].map((m) => `${x.id} "${m[0]}"`));
  check(r.status === 200 && !hits.length, `${route} → ${r.status}${hits.length ? '  BLOCKED: ' + hits.slice(0, 3).join(', ') : ''}`);
}
for (const p of ['/fx-scene/index.html', '/_nuxt/CEHeSSSx.js', '/fonts/PPNeueMontreal-SemiBold.woff2']) {
  const s = get(p).status; check(s === 404, `${p} → ${s} (must be 404)`);
}
console.log(fails.length ? `\nSTAGING CHECK FAILED: ${fails.length} of ${passes + fails.length}` : `\nStaging check passed: ${passes} checks.`);
process.exit(fails.length ? 1 : 0);
