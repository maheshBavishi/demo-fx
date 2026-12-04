// Editorial backdrops: original vector financial architecture with a quiet central reading column.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const capture = path.resolve(root, '../hashgraphvc-local');
const themes = JSON.parse(fs.readFileSync(path.join(root, 'content/blog-background-themes.json'), 'utf8'));
const palettes = {
  institutional: ['#bbd989', '#8bada2'], liquidity: ['#8bd0b2', '#a4bac1'],
  risk: ['#c3b78b', '#9fb7a7'], platforms: ['#a0bfd2', '#b3ca8e'],
  metals: ['#d2b478', '#b8c4c6'], automation: ['#afd48a', '#80bdb2'],
  candlesticks: ['#b5d789', '#a99282'], macro: ['#a3c3b8', '#c3bc8d'],
};
const destinations = [path.join(root, 'public/fx-bg/blog/articles'), path.join(capture, 'fx-bg/blog/articles')];
const output = path.resolve(root, '../output/blog-redesign-20261202');
fs.mkdirSync(output, { recursive: true });

function motif(theme) {
  let s = '';
  const line = (d, extra = '') => `<path d="${d}" fill="none" stroke="url(#signal)" ${extra}/>`;
  if (theme === 'institutional') {
    // Order-book layers intersect a measured execution path, rather than simulated live prices.
    for (let i = 0; i < 12; i++) {
      const y = 95 + i * 39, w = 65 + ((i * 47) % 180);
      s += `<rect x="52" y="${y}" width="${w}" height="18" rx="2" fill="url(#alloy)" opacity="${i % 3 ? '.5' : '.8'}"/>`;
      s += line(`M52 ${y + 27}H342`, 'opacity=".2"');
    }
    s += line('M69 554V444H121V361H191V282H258V177H333V79', 'stroke-width="2"');
  } else if (theme === 'liquidity') {
    for (let i = 0; i < 8; i++) {
      s += line(`M-70 ${80 + i * 58}C120 ${38 + i * 42} 73 ${447 - i * 24} 233 305S351 ${128 + i * 33} 459 ${220 + i * 36}`, `stroke-width="${i % 3 === 0 ? 4 : 1}" opacity="${.9 - i * .07}"`);
    }
    for (const [x, y] of [[95, 189], [233, 305], [318, 265]]) s += `<circle cx="${x}" cy="${y}" r="12" fill="#0c1515" stroke="url(#edge)"/><circle cx="${x}" cy="${y}" r="3" fill="var(--accent)"/>`;
  } else if (theme === 'risk') {
    for (let i = 0; i < 8; i++) s += line(`M-30 ${160 + i * 26}C72 ${83 + i * 22} 117 ${399 + i * 13} 209 ${326 + i * 18}S323 ${231 + i * 15} 443 ${278 + i * 18}`, `stroke-width="${i === 3 ? 3 : 1}" opacity="${i === 3 ? '.9' : '.28'}"`);
    s += '<rect x="65" y="105" width="275" height="408" rx="12" stroke="url(#edge)" fill="url(#pane)"/>';
    s += line('M90 151H315M90 466H315', 'stroke-dasharray="3 8" opacity=".55"');
    s += line('M195 121V496', 'opacity=".2"');
  } else if (theme === 'platforms') {
    for (const [x, y] of [[15, 100], [104, 285]]) {
      s += `<rect x="${x}" y="${y}" width="267" height="198" rx="11" fill="url(#pane)" stroke="url(#edge)"/>`;
      s += line(`M${x + 1} ${y + 31}H${x + 266}`, 'opacity=".4"');
      for (let i = 0; i < 3; i++) s += `<circle cx="${x + 17 + i * 11}" cy="${y + 16}" r="2" fill="var(--accent)" opacity=".5"/>`;
      s += line(`M${x + 20} ${y + 156}l40-21 30 9 48-54 35 18 70-46`, 'stroke-width="2"');
      for (let i = 0; i < 3; i++) s += line(`M${x + 20} ${y + 64 + i * 37}H${x + 247}`, 'opacity=".12"');
    }
  } else if (theme === 'metals') {
    for (let i = 0; i < 5; i++) {
      const x = i % 2 * 32, y = 102 + i * 91;
      s += `<path d="M${x} ${y + 37}l109-49 227 48-110 51Z" fill="url(#bullion)" stroke="url(#edge)"/>
        <path d="M${x} ${y + 37}v24l226 51V${y + 87}Z" fill="url(#alloy)"/>
        <path d="M${x + 226} ${y + 87}l110-51v24l-110 52Z" fill="#171c1c" stroke="url(#edge)" stroke-opacity=".4"/>`;
    }
  } else if (theme === 'automation') {
    const paths = ['M-50 126H107V242H200', 'M200 242V87H369', 'M200 242H310V408H435', 'M200 242V479H73V590', 'M-50 417H107V314H200'];
    for (const d of paths) s += `<path d="${d}" stroke="#1e2c2b" stroke-width="10" fill="none" stroke-linejoin="round"/>` + line(d, 'stroke-width="1.4"');
    s += '<rect x="155" y="198" width="90" height="90" rx="14" fill="url(#alloy)" stroke="url(#edge)"/><rect x="170" y="213" width="60" height="60" rx="7" fill="url(#pane)" stroke="url(#signal)"/>';
    for (const [x, y] of [[107, 126], [310, 408], [73, 479], [369, 87]]) s += `<circle cx="${x}" cy="${y}" r="7" fill="#0c1515" stroke="url(#edge)"/><circle cx="${x}" cy="${y}" r="2" fill="var(--accent)"/>`;
  } else if (theme === 'candlesticks') {
    for (let i = 0; i < 8; i++) {
      const x = 15 + i * 45, y = 345 - i * 27, h = 60 + (i * 23) % 95;
      s += line(`M${x + 10} ${y - 34}V${y + h + 36}`, 'opacity=".7"');
      s += `<rect x="${x}" y="${y}" width="20" height="${h}" rx="2" fill="url(#alloy)" stroke="url(#signal)" stroke-opacity=".6"/>`;
      s += line(`M${x + 3} ${y + 2}V${y + h - 2}`, 'opacity=".55"');
    }
    s += line('M-40 489C87 473 66 403 169 407S291 335 429 287', 'stroke-dasharray="3 7" opacity=".55"');
  } else {
    s += '<circle cx="203" cy="282" r="174" fill="url(#pane)" stroke="url(#edge)"/>';
    for (const rx of [55, 110]) s += `<ellipse cx="203" cy="282" rx="${rx}" ry="174" stroke="url(#signal)" opacity=".45"/>`;
    for (const ry of [55, 112]) s += `<ellipse cx="203" cy="282" rx="174" ry="${ry}" stroke="url(#signal)" opacity=".35"/>`;
    s += '<ellipse cx="203" cy="282" rx="230" ry="67" transform="rotate(-32 203 282)" stroke="url(#edge)"/>';
    s += line('M29 282H377M203 108V456', 'opacity=".3"');
    s += '<circle cx="38" cy="385" r="4" fill="var(--accent)"/><circle cx="367" cy="180" r="3" fill="var(--accent)"/>';
  }
  return s;
}

function artwork(theme, mobile) {
  const [accent, secondary] = palettes[theme];
  const w = mobile ? 600 : 2400, h = mobile ? 1100 : 1500;
  const left = mobile ? 'translate(-240 70) scale(.85)' : 'translate(-28 120) scale(1.16)';
  const right = mobile ? 'translate(405 5) scale(.78)' : 'translate(1990 20) scale(1.2)';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" style="--accent:${accent}">
<defs>
 <linearGradient id="alloy" x2="1" y2=".6"><stop stop-color="#0b1011"/><stop offset=".32" stop-color="#263030"/><stop offset=".49" stop-color="#78837b"/><stop offset=".53" stop-color="#303e39"/><stop offset="1" stop-color="#0a1012"/></linearGradient>
 <linearGradient id="bullion" x2="1" y2=".7"><stop stop-color="#191a14"/><stop offset=".42" stop-color="#63583d"/><stop offset=".51" stop-color="#b4a275"/><stop offset=".59" stop-color="#594f36"/><stop offset="1" stop-color="#1e2420"/></linearGradient>
 <linearGradient id="edge" x2=".8" y2="1"><stop stop-color="${secondary}" stop-opacity=".08"/><stop offset=".38" stop-color="${secondary}" stop-opacity=".6"/><stop offset=".62" stop-color="${accent}" stop-opacity=".3"/><stop offset="1" stop-color="${accent}" stop-opacity=".02"/></linearGradient>
 <linearGradient id="signal" x2=".9" y2="1"><stop stop-color="${accent}" stop-opacity=".08"/><stop offset=".45" stop-color="${accent}" stop-opacity=".74"/><stop offset="1" stop-color="${secondary}" stop-opacity=".1"/></linearGradient>
 <linearGradient id="pane" x2=".8" y2="1"><stop stop-color="#24302e" stop-opacity=".55"/><stop offset=".5" stop-color="#080d10" stop-opacity=".85"/><stop offset="1" stop-color="#172322" stop-opacity=".65"/></linearGradient>
 <radialGradient id="wash"><stop stop-color="${accent}" stop-opacity=".12"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
 <radialGradient id="reading"><stop stop-color="#080b0e"/><stop offset=".7" stop-color="#080b0e" stop-opacity=".97"/><stop offset="1" stop-color="#080b0e" stop-opacity="0"/></radialGradient>
 <linearGradient id="fade" x2="0" y2="1"><stop offset=".24" stop-color="#080b0e" stop-opacity="0"/><stop offset=".88" stop-color="#080b0e"/></linearGradient>
 <pattern id="ribs" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="skewX(-24)"><path d="M0 0V22" stroke="#b9cbc1" stroke-opacity=".025"/></pattern>
</defs>
<path fill="#080b0e" d="M0 0H${w}V${h}H0Z"/>
<ellipse cx="${w * .01}" cy="230" rx="${mobile ? 280 : 660}" ry="580" fill="url(#wash)"/>
<ellipse cx="${w * .99}" cy="140" rx="${mobile ? 260 : 590}" ry="590" fill="url(#wash)"/>
<path fill="url(#ribs)" d="M0 0H${w}V${h}H0Z"/>
<g transform="${left}" opacity="${mobile ? '.48' : '.66'}">${motif(theme)}</g>
<g transform="${right}" opacity="${mobile ? '.6' : '.8'}">${motif(theme)}</g>
<ellipse cx="${w * .5}" cy="${mobile ? 270 : 340}" rx="${w * (mobile ? .48 : .32)}" ry="${mobile ? 380 : 530}" fill="url(#reading)"/>
<path fill="url(#fade)" d="M0 0H${w}V${h}H0Z"/>
</svg>`;
}

for (const dir of destinations) fs.mkdirSync(dir, { recursive: true });
let css = `/* Original financial architecture; responsive vectors keep details crisp at every pixel density. */
html main.fx-article-premium { --article-metal:181,210,148; background:#080b0e; isolation:isolate; }
`;
const manifest = [];
for (const [theme, colors] of Object.entries(palettes)) {
  const rgb = colors[0].match(/[a-f0-9]{2}/g).map(v => parseInt(v, 16)).join(',');
  for (const mobile of [false, true]) {
    const name = `${theme}-editorial-v3${mobile ? '-mobile' : ''}.svg`;
    const data = artwork(theme, mobile);
    for (const dir of destinations) fs.writeFileSync(path.join(dir, name), data);
    manifest.push({ theme, mobile, file: `/fx-bg/blog/articles/${name}`, bytes: Buffer.byteLength(data) });
  }
  css += `html main.fx-article-premium[data-fx-article-theme="${theme}"] { --article-art:url('/fx-bg/blog/articles/${theme}-editorial-v3.svg'); --article-art-mobile:url('/fx-bg/blog/articles/${theme}-editorial-v3-mobile.svg'); --article-metal:${rgb}; }\n`;
}
css += `
html main.fx-article-premium [class$="__detailsHero"] { position:relative; isolation:isolate; background:#080b0e!important; border-bottom:1px solid rgba(var(--article-metal),.1); }
html main.fx-article-premium [class$="__detailsHero"]::before {
 content:""; display:block!important; position:absolute; inset:0; z-index:-1; width:auto; height:auto; pointer-events:none;
 background:var(--article-art) center top / 100% auto no-repeat!important; opacity:1; animation:none!important;
 transform:none!important; filter:none!important; scale:none; translate:none; mask-image:none; -webkit-mask-image:none; will-change:auto;
}
html main.fx-article-premium [class$="__detailsHero"]::after { content:none!important; }
html main.fx-article-premium [class$="__detailsHero"] > .container-xl { position:relative; z-index:1; }
html main.fx-article-premium .fx-bg,
html main.fx-article-premium [class$="__glowAmbient"],
html main.fx-article-premium [class$="__ambientGlow"] { display:none!important; }
html main.fx-article-premium :is([class$="__detailsBody"],[class$="__insightsSection"]) { background:#080b0e!important; }
html main.fx-article-premium [class$="__imageOverlayContainer"] { border:1px solid rgba(var(--article-metal),.22); box-shadow:0 24px 70px #0005,0 1px 0 #ffffff06 inset; }
html main.fx-article-premium [class$="__title"] { text-shadow:0 3px 24px #080b0e; }
@media(max-width:767px) {
 html main.fx-article-premium [class$="__detailsHero"]::before { background-image:var(--article-art-mobile)!important; background-size:100% auto!important; }
}
@media print {
 html main.fx-article-premium [class$="__detailsHero"]::before { display:none!important; }
}
`;
fs.writeFileSync(path.join(root, 'styles/blog-article-backgrounds.css'), css);
const baseUrl = '/_next/static/immutable/chunks/3vu35tr-zivn_.css';
const captureCss = fs.readFileSync(path.join(capture, baseUrl), 'utf8') + '\n' + css;
const version = crypto.createHash('sha256').update(captureCss).digest('hex').slice(0, 12);
// Replace the article dependency in HTML and embedded RSC so cold client navigation loads the new design.
const relative = `/_next/static/immutable/chunks/article-editorial-${version}.css`;
fs.writeFileSync(path.join(capture, relative), captureCss);
const clientUpdates = new Map();
for (const slug of Object.keys(themes)) {
  const file = path.join(capture, 'blog', slug, 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  html = html.replace(/<link[^>]*href="[^\"]*(?:article-editorial-[^\"]+|3vu35tr-zivn_)\.css"[^>]*>/g, '');
  html = html.replaceAll(baseUrl, relative).replace(/\/_next\/static\/immutable\/chunks\/article-editorial-[a-f0-9]+\.css/g, relative);
  html = html.replace(/<style id="fx-premium-article-style">[\s\S]*?<\/style>/g, `<style id="fx-premium-article-style">${css}</style>`);
  // The reconstructed client also installs the article CSS. Version that module instead of editing immutable bytes.
  for (const old of new Set(html.match(/\/_next\/static\/immutable\/chunks\/(?:article-)?quality-[a-f0-9]+\.js/g) || [])) {
    if (!clientUpdates.has(old)) {
      let client = fs.readFileSync(path.join(capture, old), 'utf8');
      const marker = client.indexOf('getElementById("fx-premium-article-style")');
      if (marker < 0) throw new Error(`Missing article CSS installer in ${old}`);
      const start = client.indexOf('s.textContent=', marker) + 's.textContent='.length;
      const literal = client.slice(start).match(/^"(?:\\.|[^"\\])*"/);
      if (!literal) throw new Error(`Invalid article CSS literal in ${old}`);
      client = client.slice(0, start) + JSON.stringify(css) + client.slice(start + literal[0].length);
      const clientHash = crypto.createHash('sha256').update(client).digest('hex').slice(0, 12);
      const next = `/_next/static/immutable/chunks/article-quality-${clientHash}.js`;
      fs.writeFileSync(path.join(capture, next), client);
      clientUpdates.set(old, next);
    }
    html = html.replaceAll(old, clientUpdates.get(old));
  }
  html = html.replace('</head>', `<link rel="stylesheet" href="${relative}"/></head>`);
  fs.writeFileSync(file, html);
}
fs.writeFileSync(path.join(output, 'background-manifest.json'), JSON.stringify({ stylesheet: relative, clients: Object.fromEntries(clientUpdates), assets: manifest }, null, 2));
console.log(`Created ${manifest.length} responsive vector backgrounds; updated all ${Object.keys(themes).length} article pages.`);
