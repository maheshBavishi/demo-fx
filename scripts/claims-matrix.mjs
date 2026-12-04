// Generates docs/FXLYF-CLAIMS-EVIDENCE-MATRIX.md: every claim the ORIGINAL content states, per rule and
// route, with what the release build does with it. Run against an original-mode build and a release build:
//   node scripts/claims-matrix.mjs <originalBase> <releaseBase>
import fs from 'node:fs';
import { ROUTES } from './routes.mjs';

const rules = JSON.parse(fs.readFileSync(new URL('../content/release-rules.json', import.meta.url), 'utf8'));
const [orig = 'http://127.0.0.1:3301', rel = 'http://127.0.0.1:3300'] = process.argv.slice(2);
const all = [...rules.block.map((r) => ({ ...r, gate: 'block' })), ...rules.review.map((r) => ({ ...r, gate: 'review' }))];

// visible text only: drop scripts/styles/tags and CSS-module class names, decode a few entities
const text = (html) => html
  .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/[\w-]*-module-scss-module__[\w-]+/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#x27;|&apos;/g, "'").replace(/&quot;/g, '"')
  .replace(/\s+/g, ' ');

const claims = new Map();   // key rule+phrase -> {rule, phrase, core, routes:Set, released:Set}
const releaseText = {};
for (const route of ROUTES) releaseText[route] = text(await (await fetch(rel + route)).text()).toLowerCase();
for (const route of ROUTES) {
  const t = text(await (await fetch(orig + route)).text());
  for (const r of all) {
    for (const m of t.matchAll(new RegExp(`[^.!?]{0,70}(?:${r.pattern})[^.!?]{0,50}`, (r.flags || '') + 'g'))) {
      const phrase = m[0].trim().replace(/\s+/g, ' ').slice(0, 140);
      const core = (phrase.match(new RegExp(r.pattern, r.flags || '')) || [phrase])[0];
      const key = `${r.id}|${r.label}|${phrase.toLowerCase()}`;
      if (!claims.has(key)) claims.set(key, { r, phrase, core, routes: new Set(), released: new Set() });
      const c = claims.get(key);
      c.routes.add(route);
      // shown in release when the claim's own words (not the whole sentence window) are still on that page
      if (releaseText[route].includes(core.toLowerCase())) c.released.add(route);
    }
  }
}

const rows = [...claims.values()].filter((c) => c.routes.size)
  .sort((a, b) => a.r.id.localeCompare(b.r.id) || b.routes.size - a.routes.size);
const fmt = (s) => [...s].slice(0, 4).join(', ') + (s.size > 4 ? ` +${s.size - 4}` : '');
let md = `# FXLYF — Claims and evidence matrix\n\nGenerated ${new Date().toISOString().slice(0, 10)} by \`scripts/claims-matrix.mjs\` from the original content\n(${orig}) and the release build (${rel}). Every phrase the rules in \`content/release-rules.json\` find in the visible text\nof the 29 routes. **Evidence: none received for any row; approval: none.** "Release build" says whether the phrase still\nappears there (only review-level items may).\n\n| ID | Claim (as shown) | Routes (original) | Release build | Evidence | Approval |\n| --- | --- | --- | --- | --- | --- |\n`;
for (const c of rows) {
  const shown = c.released.size ? `shown (${c.r.gate === 'block' ? 'GATE FAILURE' : 'review item'})` : 'withheld';
  md += `| ${c.r.id} | ${c.phrase.replace(/\|/g, '/')} | ${fmt(c.routes)} | ${shown} | — | pending |\n`;
}
md += `\n${rows.length} distinct claim phrases; ${rows.filter((c) => !c.released.size).length} withheld from release, ${rows.filter((c) => c.released.size).length} still shown.\n`;
fs.writeFileSync(new URL('../docs/FXLYF-CLAIMS-EVIDENCE-MATRIX.md', import.meta.url), md);
console.log(rows.length, 'rows;', rows.filter((c) => c.released.size && c.r.gate === 'block').length, 'block-level phrases still in release');
