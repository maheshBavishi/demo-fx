// Client JavaScript part of the release gate (used by scripts/content-scan.mjs; tests/e2e/release.spec.ts has the
// same logic in TypeScript). A release build must not ship withheld content in its browser JavaScript either:
// a withheld text that is only hidden at runtime is still readable by anyone who opens the chunk.
//
// The chunks are scanned as raw text against the same block rules as the HTML, after removing what is not content:
//   - hashed CSS-module class names (e.g. whyYumePrime-module-scss-module__MV_Sga__grid) and the CSS-module file
//     names that code uses to build them (e.g. a("whyYumePrime","MV_Sga__box")); these are file names, not text
//   - A7 only: "1:84"-like matches that are minified code (case 1:84===..., x?1:100), not a leverage figure.
//     Leverage figures in content are inside strings, preceded by a space, quote or letter.

/** Every /_next/static/... .js file referenced by an HTML page, its inline page data or another chunk. */
export function chunkRefs(text) {
  const refs = new Set();
  for (const m of text.matchAll(/(?:\/_next\/)?static\/(?:chunks|media|[\w-]+)\/[\w\-./~%]*?\.js(?![\w.])/g)) {
    refs.add('/_next/' + m[0].replace(/^\/_next\//, ''));
  }
  return [...refs];
}

/** CSS-module file names that appear in hashed class names (whyYumePrime-module-scss-module__... -> whyYumePrime). */
export function cssModuleNames(text, into = new Set()) {
  for (const m of text.matchAll(/([A-Za-z][\w]*)-module-scss-module__/g)) into.add(m[1]);
  return into;
}

/** The chunk text to scan: class names and quoted CSS-module file names removed, \uXXXX escapes decoded. */
export function chunkContent(js, moduleNames) {
  let t = js.replace(/[\w-]*-module-scss-module__[\w-]+/g, '');
  if (moduleNames.size) {
    const names = [...moduleNames].map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    t = t.replace(new RegExp(`(["'\`])(?:${names})\\1`, 'g'), '""');
  }
  const decoded = t.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  return decoded === t ? t : `${t}\n${decoded}`;
}

/** True for a match that is minified code rather than content (see the header). */
export function isCodeMatch(ruleId, text, index) {
  if (ruleId !== 'A7') return false;
  return /(?:\bcase\s?|[?,(=&|!;{[}+\-*/<>])$/.test(text.slice(Math.max(0, index - 5), index));
}

/** Block-rule hits in one chunk. `rules` are compiled with the g flag ({ id, label, re }). */
export function scanChunk(js, rules, moduleNames) {
  const t = chunkContent(js, moduleNames);
  return rules.flatMap((r) => [...t.matchAll(r.re)].filter((m) => !isCodeMatch(r.id, t, m.index)).map((m) => ({
    id: r.id, label: r.label, match: m[0], context: t.slice(Math.max(0, m.index - 60), m.index + m[0].length + 60).replace(/\s+/g, ' '),
  })));
}
