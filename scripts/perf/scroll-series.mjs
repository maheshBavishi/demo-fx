// Runs an alternating A/B(/C...) scroll series as short locked chunks: one round (every label once, order rotated each
// round so no label is always first in a fresh browser) of one condition per chunk, each chunk under the machine-wide
// lock (scripts/perf/with-lock.mjs), so other workers can get the lock between chunks. Results: <outDir>/<cond>-r<k>/runs.json;
// summarise with scripts/perf/scroll-summary.mjs <outDir>.
// Usage: node scripts/perf/scroll-series.mjs <owner> <label=url,label=url,...> <outDir> <rounds> <page> <cond[,cond]>
// Env is passed through (SCROLL_INPUT, SCROLL_FCP, SCROLL_VARIANTS, SCROLL_TRACES, ...).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [owner, bases, outDir, roundsArg = '5', page = '/forex', condArg = 'mobile-touch-early,mobile-touch-settled'] = process.argv.slice(2);
const labels = bases.split(',');
// Git Bash rewrites a bare "/forex" into "C:/Program Files/Git/forex" unless MSYS_NO_PATHCONV=1 is set
if (!/^\/[^:]*$/.test(page)) { console.error(`page must be a URL path such as /forex (got "${page}"; from Git Bash set MSYS_NO_PATHCONV=1)`); process.exit(2); }
const here = path.dirname(fileURLToPath(import.meta.url));
const q = (s) => `"${s}"`;   // with-lock.mjs runs the command through the shell
fs.mkdirSync(outDir, { recursive: true });
// SERIES_JOIN=1: one chunk per round with all conditions (fewer lock hand-overs; keep chunks under ~8 min)
const groups = process.env.SERIES_JOIN === '1' ? [condArg] : condArg.split(',');
for (let k = 1; k <= +roundsArg; k++) {
  for (const cond of groups) {
    const order = labels.map((_, i) => labels[(i + k - 1) % labels.length]).join(',');
    const dir = path.join(outDir, `${cond.replace(/,/g, "+")}-r${k}`);
    console.log(`[series] round ${k} ${cond}: ${order.replace(/=[^,]+/g, '')}`);
    const r = spawnSync(process.execPath, [path.join(here, 'with-lock.mjs'), owner, q(process.execPath), q(path.join(here, 'scroll.mjs')), q(order), q(dir), '1', page, cond], { stdio: 'inherit', env: process.env, shell: false });
    if (r.status !== 0) console.log(`[series] chunk exit ${r.status}`);
  }
}
