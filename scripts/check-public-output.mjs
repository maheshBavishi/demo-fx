// Release check for the Next.js rebuild's public output (2026-11-28 serving audit).
// Everything in public/ is served by URL, so this fails (exit 1) when public/ contains a file that must never be
// public: backups (*.bak-before-*, *.orig), temp copies, working sources (*.src.js, *.mjs, *.md, *.map ...), captured
// page data (_payload.json), tooling. Third-party F-scene files may stay in public/ only while next.config.ts
// rewrites every one of them to a 404 (scene off); this checks that every such file is covered.
// Optionally (--build) also checks the build output for source maps.
// Usage: node scripts/check-public-output.mjs [--build .next]      (npm run check:public)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// keep in sync with hashgraphvc-local/release-rules.mjs (the local site's release check)
const NEVER_PUBLIC = new RegExp([
  String.raw`\.bak(?:$|[-.])`, String.raw`\.(?:orig|old|rej|swp|swo)$`, String.raw`~$`, String.raw`\.before-`,
  String.raw`\.tmp(?:$|[-.])`, String.raw`\.nextjs-backup$`,
  String.raw`(?:^|/)(?:backup[^/]*|node_modules|output|tools|__pycache__|\.git|test-results|playwright-report)(?:/|$)`,
  String.raw`\.src\.(?:js|css)$`, String.raw`\.(?:mjs|cjs|ts|tsx|py|pyc|bat|cmd|ps1|sh|md|log|map|b64|upstream)$`,
  String.raw`(?:^|/)(?:package(?:-lock)?\.json|capture-manifest\.json|payload-original\.json|_payload\.json|logo-build\.json|vercel\.json|tsconfig\.json|next-env\.d\.ts)$`,
  String.raw`(?:^|/)\.(?!well-known/)`,
].join('|'), 'i');
// third-party F-logo scene files that must be rewritten to 404 while NEXT_PUBLIC_FX_SCENE is off (compliance A9)
const SCENE = /^(?:fx-scene|_nuxt|gl)\/|^(?:fx-landing\.(?:css|js)|fx-scene-agent\.js|fonts\/(?:Hashgraph-Title|PPNeueMontreal-SemiBold|Parabole-BoldText)\.woff2)$/;
// legacy unreferenced art / superseded masters that must live in backups/public/ rather than public/
const STALE_PUB = /^fx-bg\/stock\/stock-art-(?!reflect\.).+\.webp$|^fx-bg\/(?:commodities\/com-bg(?:-1x)?\.webp|forex\/forex-bg\.webp)$|^assets\/images\/(?:blog-img\.png(?:\.webp)?|blog-market-journal\.webp|(?:indices|stock)_3d_transparent\.png(?:\.webp)?)$/;
const KEEP_PNG_OR_JPG = new Set([
  'assets/images/Commodities.png', 'assets/images/Crypto.png', 'assets/images/Indices.png',
  'assets/images/Metals.png', 'assets/images/Stocks.png', 'assets/images/forex.png', 'assets/images/laptop.png',
  'assets/logo/social-card.png', 'fx-bg/contact/contact-grain.png', 'fx-bg/indices/indices-arrow-mask.png',
]);

const list = (dir) => { const out = []; for (const e of fs.readdirSync(dir, { withFileTypes: true, recursive: true })) if (e.isFile()) out.push(path.relative(dir, path.join(e.parentPath ?? e.path, e.name)).split(path.sep).join('/')); return out; };
const bad = [];
const pubDir = path.join(root, 'public');
const pub = list(pubDir);
const pubSet = new Set(pub);
for (const f of pub) {
  if (NEVER_PUBLIC.test(f)) bad.push(['never public', 'public/' + f]);
  if (STALE_PUB.test(f)) bad.push(['unreferenced asset in public', 'public/' + f]);
  if (/\.(?:png|jpe?g)$/i.test(f) && !KEEP_PNG_OR_JPG.has(f) && !SCENE.test(f) && (pubSet.has(f + '.webp') || pubSet.has(f + '.avif'))) {
    bad.push(['superseded master image in public (has .webp/.avif)', 'public/' + f]);
  }
}
// every scene file must be covered by a rewrite in next.config.ts
const cfg = fs.readFileSync(path.join(root, 'next.config.ts'), 'utf8');
for (const f of pub.filter((x) => SCENE.test(x))) {
  const covered = cfg.includes(`'/${f}'`) || ['fx-scene', '_nuxt', 'gl'].some((d) => f.startsWith(d + '/') && cfg.includes(`'/${d}/:path*'`));
  if (!covered) bad.push(['scene file not blocked by next.config.ts rewrites', 'public/' + f]);
}
const bi = process.argv.indexOf('--build');
if (bi > 0) {
  const dir = path.join(root, process.argv[bi + 1] || '.next', 'static');
  if (fs.existsSync(dir)) for (const f of list(dir)) {
    if (/\.map$/.test(f)) bad.push(['source map in build output', f]);
    if (NEVER_PUBLIC.test(f)) bad.push(['never public in build output', f]);
  }
}
console.log(`public/: ${pub.length} files checked`);
if (bad.length) { for (const [why, f] of bad.slice(0, 60)) console.log(`  FAIL ${why}: ${f}`); console.log(`public output check FAILED (${bad.length})`); process.exit(1); }
console.log('public output check passed');
