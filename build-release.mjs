import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NEVER_PUBLIC } from './release-rules.mjs';

const sourceRoot = path.dirname(fileURLToPath(import.meta.url));
const outIndex = process.argv.indexOf('--out');
const outputRoot = path.resolve(sourceRoot, outIndex === -1 ? 'dist' : process.argv[outIndex + 1] || '');

if (outputRoot === sourceRoot || sourceRoot.startsWith(outputRoot + path.sep)) {
  throw new Error('Output directory must be separate from the project root.');
}

function copyPublicFiles(source, relative = '') {
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const rel = path.posix.join(relative.split(path.sep).join('/'), entry.name);
    const from = path.join(source, entry.name);
    if (NEVER_PUBLIC.test(rel) || rel.startsWith('styles/captured/') || path.resolve(from) === outputRoot || path.resolve(from).startsWith(outputRoot + path.sep)) continue;

    const to = path.join(outputRoot, rel);
    if (entry.isDirectory()) {
      fs.mkdirSync(to, { recursive: true });
      copyPublicFiles(from, path.join(relative, entry.name));
    } else if (entry.isFile()) {
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(from, to);
    }
  }
}

function copyCapturedStyles(directory, relative = '') {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const rel = path.posix.join(relative, entry.name);
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      copyCapturedStyles(file, rel);
    } else if (entry.isFile() && /\.css$/i.test(entry.name) && !NEVER_PUBLIC.test(rel)) {
      const target = path.join(outputRoot, '_fx_immutable', 'chunks', entry.name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(file, target);
    }
  }
}

fs.mkdirSync(outputRoot, { recursive: true });
copyPublicFiles(sourceRoot);
const capturedStyles = path.join(sourceRoot, 'styles', 'captured');
if (fs.existsSync(capturedStyles)) copyCapturedStyles(capturedStyles);

const homepage = path.join(outputRoot, 'fxlyf-home.html');
if (!fs.existsSync(homepage)) throw new Error('Homepage file fxlyf-home.html was not found in the build output.');
fs.copyFileSync(homepage, path.join(outputRoot, 'index.html'));

console.log('Static site built at ' + outputRoot);
