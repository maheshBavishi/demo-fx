// Lifts the data arrays that the captured site keeps only inside its compiled JavaScript (step-selector
// steps, FAQ entries) and writes them as JSON. Each array literal is cut out by bracket matching and
// evaluated as pure data in an empty vm context (no require, no process, no network); JSX icon calls
// inside the data are replaced by null.
import fs from 'node:fs';
import vm from 'node:vm';

const CHUNKS = 'C:/Users/Prince/Downloads/FX/hashgraphvc-local/_next/static/immutable/chunks/';
function cutArray(src, startToken) {
  const start = src.indexOf(startToken);
  if (start < 0) return null;
  let depth = 0, i = start, inStr = null;
  for (; i < src.length; i++) {
    const c = src[i];
    if (inStr) { if (c === '\\') { i++; continue; } if (c === inStr) inStr = null; continue; }
    if (c === '"' || c === "'" || c === '`') { inStr = c; continue; }
    if (c === '[' || c === '{' || c === '(') depth++;
    else if (c === ']' || c === '}' || c === ')') { depth--; if (depth === 0) return src.slice(start, i + 1); }
  }
  return null;
}
function evalData(literal) {
  const code = '(' + literal.replace(/\(0,[a-z]\.jsxs?\)/g, '__h') + ')';
  return vm.runInNewContext(code, Object.freeze({ __h: () => null }), { timeout: 1000 });
}
const out = {};
const sources = {
  'steps:account-type': ['3rl3kx18b215b.js', '[{step:1,'],
  'steps:forex': ['0eavbrv-mi2-x.js', '[{step:1,'],
  'steps:markets': ['3xvr14eep6tu5.js', '[{step:1,'],
  'faq:home': ['3nfl-wb9fpslk.js', '[{id:"faq-1"'],
  'blog:posts': ['3xvmc690eb6kw.js', '[{id:"1",slug:'],
  'comparison:matrix': ['3rl3kx18b215b.js', '[{label:"Minimum Deposit"'],
  'blog:categories': ['3xvmc690eb6kw.js', '["All","Market Analysis"'],
};
for (const [key, [file, token]] of Object.entries(sources)) {
  const src = fs.readFileSync(CHUNKS + file, 'utf8');
  const lit = cutArray(src, token);
  if (!lit) { console.log(key, 'NOT FOUND'); continue; }
  try {
    out[key] = evalData(lit);
    console.log(key.padEnd(20), out[key].length, 'entries; keys:', Object.keys(out[key][0]).join(','));
  } catch (e) {
    console.log(key, 'EVAL FAILED:', e.message.slice(0, 120), '| literal starts:', lit.slice(0, 160));
  }
}
fs.mkdirSync('scripts/data', { recursive: true });
fs.writeFileSync('scripts/data/extracted.json', JSON.stringify(out, null, 1));
// editable content files used by the components
fs.mkdirSync('content', { recursive: true });
const write = (name, data) => fs.writeFileSync('content/' + name, JSON.stringify(data, null, 2) + String.fromCharCode(10));
write('how-to-start.json', { 'account-type': out['steps:account-type'], forex: out['steps:forex'], markets: out['steps:markets'] });
write('faq.json', out['faq:home']);
write('blog-posts.json', { categories: out['blog:categories'], posts: out['blog:posts'] });
write('comparison-matrix.json', out['comparison:matrix']);
