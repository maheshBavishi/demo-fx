// Builds the private staging copy of the captured site (hashgraphvc-local) for Vercel (see docs/FXLYF-STAGING-READY.md).
// Since 2026-11-28 this only calls the site's own release builder, so staging gets exactly the release boundary:
// pages + run-time assets only, never backups, sources, notes, tooling or the raw capture (hashgraphvc-local/
// build-release.mjs, checked by release-check.mjs). The old version copied everything except a few top-level names,
// which shipped 269 backup files, the *.src.js sources and the captured page data of every page.
// Staging keeps the F logo scene (--with-scene: only the 48 files it requests) and is never indexed (--private).
// Usage: node scripts/staging-exact-copy.mjs ../hashgraphvc-local <out-dir-outside-both-repos> https://fxlyf-staging.vercel.app
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const [root, out, origin] = process.argv.slice(2);
if (!root || !out || !/^https:\/\//.test(origin || '')) { console.error('usage: <capture> <out> <https-origin>'); process.exit(2); }
const run = (file, args) => execFileSync(process.execPath, [path.join(root, file), ...args], { stdio: 'inherit', cwd: root });
run('build-release.mjs', ['--out', path.resolve(out), '--with-scene', '--private', '--site', origin]);
run('release-check.mjs', [path.resolve(out), '--allow-scene']);
