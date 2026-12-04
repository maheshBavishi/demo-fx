// Merges runs.json files written by scroll.mjs (e.g. one per locked chunk of an alternating A/B series) and prints, per
// page / condition / label: n, median [min-max] of the main fields. Only compare labels that were interleaved in the
// same chunks (scroll.mjs alternates the labels run by run).
// Usage: node scripts/perf/scroll-summary.mjs <runs.json|dir> [...more]   (a dir = every runs.json below it)
import fs from 'node:fs';
import path from 'node:path';

// --ref=<label>: also print, per label, the median [min-max] of the PAIRED difference (label - ref) over the chunks
// (runs.json files) that contain both, for the fields in PAIRED.
const REF = (process.argv.find((a) => a.startsWith('--ref=')) || '').slice(6);
const PAIRED = ['rJank50', 'rMaxJank', 'droppedFrames', 'mainBusy', 'gpuBusy'];
const files = [];
const walk = (p) => { const s = fs.statSync(p); if (s.isDirectory()) for (const f of fs.readdirSync(p)) walk(path.join(p, f)); else if (path.basename(p) === 'runs.json') files.push(p); };
for (const a of process.argv.slice(2)) if (a.startsWith('--')) continue; else if (a.endsWith('.json')) files.push(a); else walk(a);
const all = files.flatMap((f, i) => JSON.parse(fs.readFileSync(f, 'utf8')).map((r) => ({ ...r, chunk: i, file: f })));
const runs = all.filter((r) => r.presentedFrames > 0);   // a run without frames lost its trace window (invalid)
for (const r of all) if (!(r.presentedFrames > 0)) console.log(`excluded (no frames in the trace window): ${r.label} ${r.cond} ${r.file}`);
const FIELDS = ['frameGapsOver50', 'droppedFrames', 'maxFrameGap', 'rGaps50', 'rJank50', 'rMaxJank', 'mainBusy', 'gpuBusy', 'vizBusy', 'implBusy', 'maxScrollY', 'inGaps50', 'mainScroll'];
const stat = (v) => { v = v.filter((x) => typeof x === 'number').sort((a, b) => a - b); if (!v.length) return '-'; const m = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2; return `${m} [${v[0]}-${v[v.length - 1]}]`; };
const keys = [...new Set(runs.map((r) => `${r.page}|${r.cond}`))];
console.log(`${files.length} file(s), ${runs.length} runs`);
for (const k of keys) {
  const [p, c] = k.split('|');
  console.log(`\n${p}  ${c}`);
  console.log('  ' + 'label'.padEnd(16) + 'n  ' + FIELDS.map((f) => f.padEnd(17)).join(''));
  for (const label of [...new Set(runs.filter((r) => r.page === p && r.cond === c).map((r) => r.label))]) {
    const rs = runs.filter((r) => r.page === p && r.cond === c && r.label === label);
    console.log('  ' + label.slice(0, 15).padEnd(16) + String(rs.length).padEnd(3) + FIELDS.map((f) => stat(rs.map((r) => r[f])).padEnd(17)).join(''));
  }
  if (REF) for (const label of [...new Set(runs.filter((r) => r.page === p && r.cond === c && r.label !== REF).map((r) => r.label))]) {
    const pairs = [];
    for (const ch of new Set(runs.map((r) => r.chunk))) {
      const a = runs.find((r) => r.chunk === ch && r.page === p && r.cond === c && r.label === label), b = runs.find((r) => r.chunk === ch && r.page === p && r.cond === c && r.label === REF);
      if (a && b) pairs.push([a, b]);
    }
    console.log(`  paired ${label} - ${REF} (n=${pairs.length}): ` + PAIRED.map((f) => `${f} ${stat(pairs.map(([a, b]) => a[f] - b[f]))}`).join('  '));
  }
}
