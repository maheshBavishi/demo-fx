// Runs a command while holding the machine-wide "heavy work" lock, so production builds, test suites and timed browser
// runs of parallel workers never overlap (timings on this PC are only comparable on an otherwise idle machine).
// Usage: [ENV=...] node scripts/perf/with-lock.mjs <owner> <command...>     (the command runs through the shell)
// A lock older than 25 minutes is treated as abandoned.
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const LOCK = process.env.FX_LOCK || 'C:/Users/Prince/Downloads/FX/fxlyf-perf-baseline/locks/heavy';
const [owner = '?', ...cmd] = process.argv.slice(2);
const STALE_MS = 25 * 60e3, t0 = Date.now();
for (;;) {
  try { fs.mkdirSync(LOCK); fs.writeFileSync(`${LOCK}/owner`, `${owner} ${new Date().toISOString()} ${cmd.join(' ')}\n`); break; }
  catch (e) {
    if (e.code !== 'EEXIST') throw e;
    try { if (Date.now() - fs.statSync(LOCK).mtimeMs > STALE_MS) { fs.rmSync(LOCK, { recursive: true, force: true }); continue; } } catch { /* raced */ }
    await new Promise((r) => setTimeout(r, 3000));
  }
}
if (Date.now() - t0 > 3000) console.error(`[lock] ${owner} waited ${Math.round((Date.now() - t0) / 1000)} s`);
const release = () => fs.rmSync(LOCK, { recursive: true, force: true });
const child = spawn(cmd.join(' '), { shell: true, stdio: 'inherit' });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { child.kill(); release(); process.exit(130); });
child.on('exit', (code) => { release(); process.exit(code ?? 1); });
