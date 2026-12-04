// Builds the local reference site's copy of the animated backgrounds (hashgraphvc-local/fx-bg/fx-bg.js) from
// lib/fx-bg/engine.ts and the rules table in components/backgrounds/FxBackgrounds.tsx, so both sites stay in step.
// The bundle also carries the animation saver for pages that start without the standalone loader.
// Usage (from fxlyf-next-source):  node scripts/build-fx-bg-local.mjs [path/to/fx-bg.js]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(process.argv[2] || path.join(root, '..', 'hashgraphvc-local', 'fx-bg', 'fx-bg.js'));

const engine = fs.readFileSync(path.join(root, 'lib', 'fx-bg', 'engine.ts'), 'utf8');
const js = ts.transpileModule(engine, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, removeComments: false } })
  .outputText.replace(/^export \{\};?\s*$/m, '').replace(/^export (function|const) /gm, '$1 ');

const toJs = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, removeComments: false } })
  .outputText.replace(/^export \{\};?\s*$/m, '').replace(/^export (function|const) /gm, '$1 ');
const saver = toJs(fs.readFileSync(path.join(root, 'lib', 'motion', 'animation-saver.ts'), 'utf8'));

const rulesSrc = fs.readFileSync(path.join(root, 'components', 'backgrounds', 'FxBackgrounds.tsx'), 'utf8');
const field = (obj, key) => (obj.match(new RegExp(key + ":\\s*('([^']*)'|[\\d.]+|true|false)")) || [])[1];
const rules = [...rulesSrc.matchAll(/\{\s*block:\s*'[^{}]*\}/g)].map(([obj]) => ({
  block: field(obj, 'block').slice(1, -1), scene: field(obj, 'scene').slice(1, -1),
  intensity: field(obj, 'intensity') ? Number(field(obj, 'intensity')) : null,
  overlay: field(obj, 'overlay').slice(1, -1), quiet: field(obj, 'quiet') === 'true',
}));
if (!rules.length) throw new Error('no rules found in FxBackgrounds.tsx');

// Same readiness rule as FxBackgrounds.tsx: only touch a section once React has hydrated all of it (the section and
// its last element carry React's __reactFiber$ mark), otherwise React reports a hydration mismatch and re-renders it.
// the scheduler that mounts the backgrounds on the local site (readable source in its own file)
const DIRECTOR = fs.readFileSync(path.join(root, 'scripts', 'fx-bg-local-director.js'), 'utf8');
const text = '// FXLYF animated 3D backgrounds (original work; source: fxlyf-next-source/lib/fx-bg/engine.ts)\n' + js +
  '\n// ---- FXLYF background director (same rules as fxlyf-next-source/components/backgrounds/FxBackgrounds.tsx) ----\n' +
  'const RULES = ' + JSON.stringify(rules, null, 1) + ';\n' + DIRECTOR +
  '\n// ---- looping animations (fxlyf-next-source/lib/motion/animation-saver.ts) ----\n' +
  saver + 'if (!window.__fxAnimSaverStarted) { window.__fxAnimSaverStarted = true; startAnimationSaver(); }\n';
fs.writeFileSync(out, text);
console.log('wrote', out, (text.length / 1024).toFixed(1) + ' KB,', rules.length, 'rules');
