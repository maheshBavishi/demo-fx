// New photographic backgrounds replace the rejected schematic treatment; masters stay at native resolution.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const capture = path.resolve(root, '../hashgraphvc-local');
const output = path.resolve(root, '../output/blog-cinematic-20261202');
const themes = JSON.parse(fs.readFileSync(path.join(root, 'content/blog-background-themes.json'), 'utf8'));
const palettes = { institutional:'187,210,150', liquidity:'150,207,187', risk:'199,184,145', platforms:'157,188,207', metals:'211,182,123', automation:'169,208,145', candlesticks:'179,211,145', macro:'166,194,184' };
const destinations = [path.join(root, 'public/fx-bg/blog/articles'), path.join(capture, 'fx-bg/blog/articles')];
for (const dir of destinations) fs.mkdirSync(dir, { recursive:true });
const manifest = [];
let css = `/* Cinematic editorial backgrounds: original photographic materials with a clear reading column. */
html main.fx-article-premium { --article-metal:187,210,150; background:#030505; isolation:isolate; }
`;
for (const [theme, color] of Object.entries(palettes)) {
  const master = path.join(output, 'masters', `${theme}.png`);
  const meta = await sharp(master).metadata();
  if (!meta.width || !meta.height) throw new Error(`Invalid background master: ${theme}`);
  const widths = [...new Set([768, meta.width].filter(w => w <= meta.width))];
  const variants = [];
  for (const width of widths) {
    const file = `${theme}-cinematic-v4-${width}.webp`;
    const bytes = await sharp(master).resize({ width, withoutEnlargement:true }).webp({ quality:92, effort:6, smartSubsample:true }).toBuffer();
    for (const dir of destinations) fs.writeFileSync(path.join(dir, file), bytes);
    variants.push({width, file:`/fx-bg/blog/articles/${file}`, bytes:bytes.length});
  }
  const full = variants.at(-1).file;
  const small = variants[0].file;
  manifest.push({theme, nativeWidth:meta.width, nativeHeight:meta.height, provenance:'Built-in imagegen original artwork; WebP delivery without enlargement', variants});
  const index = Object.keys(palettes).indexOf(theme);
  css += `html main.fx-article-premium[data-fx-article-theme="${theme}"] { --article-art:url('${full}'); --article-art-mobile:image-set(url('${small}') 1x,url('${full}') 2x); --article-metal:${color}; --article-depth-cycle:${24 + index * 2}s; --article-light-cycle:${15 + index * 1.3}s; --article-phase:${-4 - index * 1.7}s; }\n`;
}
css += `
html main.fx-article-premium [class$="__detailsHero"] { position:relative; isolation:isolate; background:#030505!important; border-bottom:1px solid rgba(var(--article-metal),.12); }
html main.fx-article-premium [class$="__detailsHero"]::before {
 content:""; display:block!important; position:absolute; inset:0; z-index:-2; width:auto; height:auto; pointer-events:none;
 background:var(--article-art) center top / 100% auto no-repeat!important; opacity:.82; animation:none!important;
 transform:none; filter:none!important; scale:none; translate:none; mask-image:linear-gradient(#000 50%,transparent 100%); -webkit-mask-image:linear-gradient(#000 50%,transparent 100%); will-change:auto;
}
html main.fx-article-premium [class$="__detailsHero"]::after {
 content:""; display:block!important; position:absolute; inset:0; z-index:-1; width:auto; height:auto; pointer-events:none;
 background:radial-gradient(ellipse 39% 28% at 50% 29%,#030505e8,transparent 100%),linear-gradient(180deg,#03050514,#03050500 52%,#030505 100%)!important;
}
html main.fx-article-premium [class$="__detailsHero"] > .container-xl { position:relative; z-index:1; }
html main.fx-article-premium .fx-bg,
html main.fx-article-premium [class$="__glowAmbient"],
html main.fx-article-premium [class$="__ambientGlow"] { display:none!important; }
html main.fx-article-premium :is([class$="__detailsBody"],[class$="__insightsSection"]) { background:#030505!important; }
html main.fx-article-premium [class$="__imageOverlayContainer"] { border:1px solid rgba(var(--article-metal),.2); box-shadow:0 28px 85px #0009,0 1px 0 #ffffff08 inset; }
html main.fx-article-premium [class$="__title"] { text-shadow:0 3px 30px #000; }
html main.fx-article-premium [class$="__backLink"] { background:#080b0ef0; border-color:#ffffff29; }
/* Individual scale/translate avoid the legacy transform reset; only decorative layers animate. */
@media(prefers-reduced-motion:no-preference) {
 html main.fx-article-premium [class$="__detailsHero"]::before {
  --article-depth-near:1.014; --article-depth-far:1.034; --article-shift-x:.3%; --article-shift-y:-.18%;
  transform-origin:50% 40%;
  animation:fx-article-depth var(--article-depth-cycle) cubic-bezier(.45,0,.55,1) var(--article-phase) infinite!important;
 }
 html main.fx-article-premium [class$="__detailsHero"]::after {
  --article-light-low:.7; --article-light-high:1;
  animation:fx-article-light var(--article-light-cycle) ease-in-out var(--article-phase) infinite!important;
 }
}
@keyframes fx-article-depth {
 0%,100% { translate:0 0; scale:var(--article-depth-near); }
 50% { translate:var(--article-shift-x) var(--article-shift-y); scale:var(--article-depth-far); }
}
@keyframes fx-article-light {
 0%,100% { opacity:var(--article-light-low); }
 50% { opacity:var(--article-light-high); }
}
@media(max-width:767px) {
 html main.fx-article-premium [class$="__detailsHero"]::before { background-image:var(--article-art-mobile)!important; background-size:100% auto!important; background-position:center 70px!important; opacity:.74; mask-image:linear-gradient(#000 35%,transparent 95%); -webkit-mask-image:linear-gradient(#000 35%,transparent 95%); }
 html main.fx-article-premium [class$="__detailsHero"]::after { background:radial-gradient(ellipse 75% 32% at 50% 44%,#030505ef,#03050533 100%),linear-gradient(180deg,#03050555,transparent 35%,#030505 100%)!important; }
}
@media(max-width:767px) and (prefers-reduced-motion:no-preference) {
 html main.fx-article-premium [class$="__detailsHero"]::before { --article-depth-near:1.008; --article-depth-far:1.022; --article-shift-x:.18%; --article-shift-y:-.1%; }
 html main.fx-article-premium [class$="__detailsHero"]::after { --article-light-low:.82; }
}
@media(prefers-reduced-motion:reduce) {
 html main.fx-article-premium [class$="__detailsHero"]::before,html main.fx-article-premium [class$="__detailsHero"]::after { animation:none!important; }
 html main.fx-article-premium [class$="__detailsHero"]::before { transform:none!important; scale:none!important; translate:none!important; }
}
@media print {
 html main.fx-article-premium [class$="__detailsHero"]::before,html main.fx-article-premium [class$="__detailsHero"]::after { display:none!important; }
}
`;
fs.writeFileSync(path.join(root, 'styles/blog-article-backgrounds.css'), css);

// The captured preview uses both CSS resources and a client-installed style: keep direct loads and RSC navigation aligned.
const baseUrl = '/_next/static/immutable/chunks/3vu35tr-zivn_.css';
const captureCss = fs.readFileSync(path.join(capture, baseUrl), 'utf8') + '\n' + css;
const hash = data => crypto.createHash('sha256').update(data).digest('hex').slice(0, 12);
const relative = `/_next/static/immutable/chunks/article-editorial-${hash(captureCss)}.css`;
fs.writeFileSync(path.join(capture, relative), captureCss);
const clientUpdates = new Map();
for (const slug of Object.keys(themes)) {
  const file = path.join(capture, 'blog', slug, 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  html = html.replace(/<link[^>]*href="[^\"]*(?:article-editorial-[^\"]+|3vu35tr-zivn_)\.css"[^>]*>/g, '');
  html = html.replaceAll(baseUrl, relative).replace(/\/_next\/static\/immutable\/chunks\/article-editorial-[a-f0-9]+\.css/g, relative);
  html = html.replace(/<style id="fx-premium-article-style">[\s\S]*?<\/style>/g, `<style id="fx-premium-article-style">${css}</style>`);
  for (const old of new Set(html.match(/\/_next\/static\/immutable\/chunks\/(?:article-)?quality-[a-f0-9]+\.js/g) || [])) {
    if (!clientUpdates.has(old)) {
      let client = fs.readFileSync(path.join(capture, old), 'utf8');
      const marker = client.indexOf('getElementById("fx-premium-article-style")');
      if (marker < 0) throw new Error(`Missing article CSS installer in ${old}`);
      const start = client.indexOf('s.textContent=', marker) + 's.textContent='.length;
      const literal = client.slice(start).match(/^"(?:\\.|[^"\\])*"/);
      if (!literal) throw new Error(`Invalid article CSS literal in ${old}`);
      client = client.slice(0, start) + JSON.stringify(css) + client.slice(start + literal[0].length);
      const next = `/_next/static/immutable/chunks/article-quality-${hash(client)}.js`;
      fs.writeFileSync(path.join(capture, next), client);
      clientUpdates.set(old, next);
    }
    html = html.replaceAll(old, clientUpdates.get(old));
  }
  html = html.replace('</head>', `<link rel="stylesheet" href="${relative}"/></head>`);
  fs.writeFileSync(file, html);
}
fs.writeFileSync(path.join(output, 'background-manifest.json'), JSON.stringify({stylesheet:relative,clients:Object.fromEntries(clientUpdates),assets:manifest}, null, 2));
console.log(`Installed ${manifest.length} original cinematic backgrounds in source and captured preview.`);
