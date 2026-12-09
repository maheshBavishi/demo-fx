// What may never be in the PUBLIC output of the FXLYF site (used by build-release.mjs, release-check.mjs and
// server.mjs). Paths are relative, with "/" separators. Found in the 2026-11-28 audit of the served folder:
// 269 backups (*.bak-before-*, *.bak-original-*), dev sources (*.src.js, build scripts), captured page data
// (payload-original.json, _payload.json), tooling (*.py, *.bat, node_modules), notes (*.md) and temp files.
export const NEVER_PUBLIC = new RegExp([
  String.raw`\.bak(?:$|[-.])`,                    // name.ext.bak-before-x, name.bak, name.bak.1
  String.raw`\.(?:orig|old|rej|swp|swo)$`, String.raw`~$`, String.raw`\.before-`,
  String.raw`\.tmp(?:$|[-.])`, String.raw`\.nextjs-backup$`,
  String.raw`(?:^|/)(?:backup[^/]*|_removed-old-sites|_to_delete|node_modules|output|tools|__pycache__|\.git|\.vscode|test-results|playwright-report)(?:/|$)`,
  String.raw`\.src\.(?:js|css)$`,                 // sources of the inlined page scripts
  String.raw`\.(?:mjs|cjs|ts|tsx|py|pyc|bat|cmd|ps1|sh|md|log|map|b64|upstream)$`,
  String.raw`(?:^|/)(?:package(?:-lock)?\.json|capture-manifest\.json|release-scene-files\.json|payload-original\.json|_payload\.json|logo-build\.json|server\.mjs|vercel\.json)$`,
  String.raw`(?:^|/)\.(?!well-known/)`,           // dotfiles / dot-folders
  String.raw`\.drawer\.html$`,                    // template inlined by build-early-menu.mjs
].join('|'), 'i');

// The F logo scene (captured third-party page; compliance item A9): its folders and top-level files.
// fonts/ (Hashgraph-Title, the commercial PP Neue Montreal, Parabole) and images/ (social-share.jpg) come with the
// captured scene as well: no FXLYF page uses them.
export const SCENE_DIRS = ['fx-scene', '_nuxt', 'gl', 'draco', 'basis', 'sounds', 'textures', '__cdn_sanity_io', 'fonts', 'images'];
export const SCENE_ROOT_FILES = ['fx-scene-agent.js', 'fx-landing.js', 'fx-landing.css', 'three.min.js', 'fxlyf-old-f-logo.js', 'fxlyf-f-logo.css'];
