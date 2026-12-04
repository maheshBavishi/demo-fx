// Synchronize motion assets without re-importing the capture or overwriting the approved artwork.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const source = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const capture = path.join(source, '..', 'hashgraphvc-local');
const hash = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 12);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() && !/backup|node_modules|_nuxt|fx-scene/.test(e.name) ? files(path.join(dir, e.name)) : e.isFile() ? [path.join(dir, e.name)] : []);
for (const [from, to] of [
  ['styles/premium-motion.css', 'premium-motion.css'], ['styles/alphine-chain-card.css', 'alphine-chain-card.css'],
  ['styles/home-motion.css', 'fx-bg/home/home-motion.css'], ['public/fxlyf-chain-motion.js', 'fxlyf-chain-motion.js'],
  ['public/fx-bg/home/home-motion.js', 'fx-bg/home/home-motion.js'],
  ['public/fxlyf-old-f-logo.js', 'fxlyf-old-f-logo.js'],
]) fs.copyFileSync(path.join(source, from), path.join(capture, to));
const jsFiles = files(path.join(capture, 'fx-bg')).filter((p) => p.endsWith('.js'));
for (const p of jsFiles) {
  const original = fs.readFileSync(p, 'utf8');
  const changed = original.replace(/(['"])(\.\/[\w-]+(?:canvas|scene)\.js)(?:\?v=[^'"]+)?\1/g, (all, q, rel) => {
    const target = path.resolve(path.dirname(p), rel);
    return fs.existsSync(target) ? `${q}${rel}?v=${hash(fs.readFileSync(target))}${q}` : all;
  });
  if (changed !== original) fs.writeFileSync(p, changed);
}
const versions = {};
for (const p of [...jsFiles, path.join(capture, 'premium-motion.css'), path.join(capture, 'alphine-chain-card.css'), path.join(capture, 'fxlyf-chain-motion.js'), path.join(capture, 'fxlyf-old-f-logo.js')]) {
  const url = '/' + path.relative(capture, p).replaceAll('\\', '/');
  versions[url] = hash(fs.readFileSync(p));
}
let count = 0;
for (const p of files(capture).filter((p) => p.endsWith('.html'))) {
  let h = fs.readFileSync(p, 'utf8');
  const old = h;
  for (const [url, v] of Object.entries(versions)) h = h.replace(new RegExp(escape(url) + '(?:\\?v=[^"\\s<>]+)?(?=["\\s<>])', 'g'), url + '?v=' + v);
  if (h !== old) { fs.writeFileSync(p, h); count++; }
}
console.log(`Synced motion assets and refreshed ${count} local HTML references`);
