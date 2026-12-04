// Original code-native vector artwork: sharp at every density, with separately composed mobile layouts.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const folders = [path.join(root, 'public/fx-bg/blog/articles'), path.join(root, '../hashgraphvc-local/fx-bg/blog/articles')];
const themes = JSON.parse(fs.readFileSync(path.join(root, 'content/blog-background-themes.json'), 'utf8'));
const palette = { institutional: ['#bed888', '#8fada8'], liquidity: ['#9cceb1', '#a3bdc9'], risk: ['#aac899', '#b9a573'], platforms: ['#a0b5c9', '#bfd58e'], metals: ['#c0a16c', '#bec7c9'], automation: ['#a8d390', '#8cbab8'], candlesticks: ['#b3ce8c', '#ac877c'], macro: ['#b7c2b8', '#a4b87d'] };
const line = (x1, y1, x2, y2, extra = '') => `<path d="M${x1} ${y1}L${x2} ${y2}" ${extra}/>`;
const circle = (x, y, r, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" ${extra}/>`;

function motif(theme) {
  let s = '';
  if (theme === 'institutional') {
    for (let i = 0; i < 13; i++) {
      const y = 24 + i * 35, w = 80 + ((i * 61) % 190);
      s += `<rect x="18" y="${y}" width="${w}" height="15" rx="2" fill="currentColor" fill-opacity="${i % 3 === 0 ? '.13' : '.05'}"/>`;
      s += line(18, y + 20, 330, y + 20, 'opacity=".32"');
    }
    s += `<path d="M30 480V376H98V310H174V224H251V104H315V28" stroke-width="2"/>`;
    s += [98,174,251,315].map((x,i)=>circle(x,310-i*80,4,'fill="currentColor" stroke="none"')).join('');
  } else if (theme === 'liquidity') {
    for (let i = 0; i < 5; i++) s += `<ellipse cx="170" cy="230" rx="${85+i*29}" ry="${48+i*27}" transform="rotate(-28 170 230)" opacity="${.8-i*.12}"/>`;
    s += `<path d="M-35 108C105 107 34 315 170 230S315 90 380 175M-15 380C123 430 176 177 352 318" stroke-width="1.5"/>`;
    for (const [x,y] of [[44,137],[170,230],[292,179],[319,313]]) s += circle(x,y,5,'fill="currentColor"') + circle(x,y,13,'opacity=".4"');
  } else if (theme === 'risk') {
    for (let i=0;i<6;i++) { const k=i*16; s += `<path d="M170 ${20+k}L${317-k} ${81+k}V${234-k*.2}Q${310-k} ${355-k} 170 ${458-k}Q${30+k} ${355-k} ${23+k} ${234-k*.2}V${81+k}Z" opacity="${.9-i*.12}"/>`; }
    s += `<path d="M78 245L134 298L251 171" stroke-width="2" opacity=".8"/>`;
    for (let i=0;i<4;i++) s += line(-25,490+i*22,350,490+i*22,'opacity=".25"');
  } else if (theme === 'platforms') {
    for (const [x,y,w,h] of [[-20,20,250,180],[85,250,290,188]]) {
      s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9"/><path d="M${x} ${y+29}h${w}" opacity=".5"/>`;
      for(let i=0;i<3;i++) s+=circle(x+17+i*11,y+14,2,'fill="currentColor" stroke="none"');
      for(let i=0;i<4;i++) s+=line(x+25,y+58+i*24,x+75+((i*53)%135),y+58+i*24,'opacity=".45"');
    }
    s += `<path d="M230 110H290V215H25V339H85M175 438V488H337" stroke-dasharray="4 8"/>`;
  } else if (theme === 'metals') {
    for (let i=0;i<5;i++) {
      const y=50+i*88, x=(i%2)*45-30;
      s += `<path d="M${x} ${y+48}L${x+110} ${y}L${x+320} ${y+46}L${x+211} ${y+97}ZM${x} ${y+48}v37l211 49v-37M${x+211} ${y+97}l109-51v37l-109 51"/>`;
      s += `<path d="M${x+25} ${y+47}l85-36 178 36-77 37Z" fill="currentColor" fill-opacity=".035" stroke-opacity=".25"/>`;
    }
  } else if (theme === 'automation') {
    const nodes=[[35,45],[235,45],[110,145],[310,145],[35,270],[235,270],[110,390],[310,475]];
    s += `<path d="M35 45H235V145H110V270H35V390H110V475H310M235 45V-30M110 145H310V270H235V390H110M235 270V475H310" stroke-width="1.5"/>`;
    for (const [x,y] of nodes) s += `<rect x="${x-11}" y="${y-11}" width="22" height="22" rx="4" fill="#0b1215"/>`+circle(x,y,3,'fill="currentColor" stroke="none"');
    for(let i=0;i<6;i++)s+=line(40+i*43,520,55+i*43,520,'opacity=".4"');
  } else if (theme === 'candlesticks') {
    const bars=[[15,330,74,38],[57,280,65,42],[99,303,88,51],[141,222,107,62],[183,249,66,36],[225,162,98,64],[267,180,72,39],[309,98,110,58]];
    for(let i=0;i<bars.length;i++){const[x,y,h,b]=bars[i];s+=line(x+7,y-31,x+7,y+h+28);s+=`<rect x="${x}" y="${y}" width="14" height="${b}" rx="1" fill="currentColor" fill-opacity="${i%3===1?'.18':'.07'}"/>`;}
    s+=`<path d="M-20 434C55 394 78 456 140 354S245 370 355 267" stroke-width="1.5" stroke-dasharray="3 7"/>`;
    for(let i=0;i<5;i++)s+=line(-30,110+i*98,350,110+i*98,'opacity=".16"');
  } else if (theme === 'macro') {
    s+=circle(175,235,187);
    for(const rx of [64,126])s+=`<ellipse cx="175" cy="235" rx="${rx}" ry="187"/>`;
    for(const ry of [55,120])s+=`<ellipse cx="175" cy="235" rx="187" ry="${ry}"/>`;
    s+=`<ellipse cx="175" cy="235" rx="242" ry="80" transform="rotate(-32 175 235)" stroke-dasharray="4 8"/>`;
    s+=line(-30,235,380,235,'opacity=".5"')+line(175,20,175,450,'opacity=".5"');
    s+=circle(343,110,6,'fill="currentColor"')+circle(16,357,4,'fill="currentColor"');
  }
  return s;
}

function svg(theme, mobile) {
  const [accent, secondary] = palette[theme];
  const w = mobile ? 600 : 1920, h = mobile ? 1100 : 1500;
  const a = mobile ? 'translate(-205 190) scale(.88)' : 'translate(-125 215) scale(1.15)';
  const b = mobile ? 'translate(505 20) scale(.8)' : 'translate(1650 105) scale(1.12)';
  const grid = mobile ? 100 : 120;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">
<defs>
<radialGradient id="wash"><stop stop-color="${accent}" stop-opacity=".105"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
<linearGradient id="edge" x2="0" y2="1"><stop stop-color="${accent}" stop-opacity=".6"/><stop offset=".8" stop-color="${secondary}" stop-opacity=".1"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></linearGradient>
<radialGradient id="quiet"><stop stop-color="#070b11" stop-opacity=".92"/><stop offset=".62" stop-color="#070b11" stop-opacity=".75"/><stop offset="1" stop-color="#070b11" stop-opacity="0"/></radialGradient>
<linearGradient id="fade" x2="0" y2="1"><stop offset=".42" stop-color="#070b11" stop-opacity="0"/><stop offset="1" stop-color="#070b11"/></linearGradient>
<pattern id="grid" width="${grid}" height="${grid}" patternUnits="userSpaceOnUse"><path d="M${grid} 0H0V${grid}" stroke="#c6d4d5" stroke-opacity=".023" stroke-width="1"/></pattern>
</defs>
<path fill="#070b11" d="M0 0h${w}v${h}H0z"/>
<ellipse cx="${w*.04}" cy="${h*.22}" rx="${w*.4}" ry="${h*.4}" fill="url(#wash)"/>
<ellipse cx="${w*.97}" cy="${h*.16}" rx="${w*.33}" ry="${h*.32}" fill="url(#wash)"/>
<path fill="url(#grid)" d="M0 0h${w}v${h}H0z"/>
<g color="${accent}" stroke="currentColor" stroke-width="1" transform="${a}" opacity="${mobile?'.36':'.42'}">${motif(theme)}</g>
<g color="${secondary}" stroke="currentColor" stroke-width="1" transform="${b}" opacity="${mobile?'.35':'.46'}">${motif(theme)}</g>
<ellipse cx="${w*.5}" cy="${mobile?310:425}" rx="${w*.36}" ry="${mobile?380:480}" fill="url(#quiet)"/>
<g stroke="url(#edge)" opacity=".3"><path d="M${mobile?20:58} 120V${h-120}M${w-(mobile?20:58)} 80V${h-120}"/></g>
<path fill="url(#fade)" d="M0 0h${w}v${h}H0z"/>
</svg>`;
}

for (const dir of folders) fs.mkdirSync(dir, { recursive: true });
for (const theme of Object.values(themes)) for (const mobile of [false, true]) {
  const name = `${theme}-v1${mobile?'-mobile':''}.svg`;
  const data = svg(theme, mobile);
  for (const dir of folders) fs.writeFileSync(path.join(dir, name), data);
  console.log(`${name}: ${Buffer.byteLength(data)} bytes`);
}
