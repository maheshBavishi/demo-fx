// Build (and optionally start) the site in another content mode, in its own directory, next to the
// release build in .next. Usage: node scripts/build-mode.mjs <original|review> [--start] [port=3001]
import { spawnSync } from 'node:child_process';

const [mode, flag, port = '3001'] = process.argv.slice(2);
if (!['original', 'review'].includes(mode)) { console.error('mode must be original or review'); process.exit(1); }
const env = { ...process.env, NEXT_PUBLIC_CONTENT_MODE: mode, NEXT_DIST_DIR: `.next-${mode}` };
const run = (args) => spawnSync('npx', args, { stdio: 'inherit', env, shell: true }).status ?? 1;
const built = run(['next', 'build']);
if (built !== 0 || flag !== '--start') process.exit(built);
process.exit(run(['next', 'start', '-p', port]));
