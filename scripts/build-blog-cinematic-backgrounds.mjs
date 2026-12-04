// Original animated SVG scenes: substantial metal/glass forms with a deliberately quiet reading area.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const folders = [path.join(root, 'public/fx-bg/blog/articles'), path.join(root, '../hashgraphvc-local/fx-bg/blog/articles')];
const palettes = {
  institutional: ['#c5ed51', '#90afa7'], liquidity: ['#bce973', '#79c8bc'], risk: ['#b7da83', '#cfb881'],
  platforms: ['#a8cbd9', '#c5ed51'], metals: ['#e1bb72', '#c2d5d7'], automation: ['#c5ed51', '#64b6a4'],
  candlesticks: ['#c5ed51', '#ab7d71'], macro: ['#c5ddac', '#82a3bf'],
};
const circle = (x,y,r,attrs='') => `<circle cx="${x}" cy="${y}" r="${r}" ${attrs}/>`;
const trace = d => `<path d="${d}" fill="none" stroke="url(#lit)" stroke-width="2" class="trace"/>`;

function ring(cx,cy,rx,ry,rotate=0) {
  return `<g transform="rotate(${rotate} ${cx} ${cy})"><ellipse cx="${cx}" cy="${cy+12}" rx="${rx}" ry="${ry}" fill="none" stroke="#000" stroke-width="43" opacity=".65"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="url(#metal)" stroke-width="35"/><ellipse cx="${cx}" cy="${cy-2}" rx="${rx+15}" ry="${ry+9}" fill="none" stroke="url(#rim)" stroke-width="1.6"/><ellipse cx="${cx}" cy="${cy-3}" rx="${rx-12}" ry="${ry-8}" fill="none" stroke="url(#lit)" stroke-width="2.2" opacity=".85"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#e6ffd4" stroke-width="2" class="trace" opacity=".6"/></g>`;
}

function scene(theme) {
  let s = '';
  if (theme === 'institutional') {
    for (let i=0;i<4;i++) {
      const y=95+i*103;
      s+=`<g class="ribbon" style="animation-delay:${-i*2}s"><path d="M-140 ${y+110}C-30 ${y-95} 90 ${y-70} 202 ${y+40}S376 ${y+132} 465 ${y-38}L496 ${y-5}C377 ${y+187} 277 ${y+190} 174 ${y+89}S-8 ${y-30}-102 ${y+143}Z" fill="url(#metal)" stroke="#779386" stroke-opacity=".16"/><path d="M-140 ${y+110}C-30 ${y-95} 90 ${y-70} 202 ${y+40}S376 ${y+132} 465 ${y-38}" stroke="url(#lit)" stroke-width="2.8" fill="none"/>${trace(`M-140 ${y+110}C-30 ${y-95} 90 ${y-70} 202 ${y+40}S376 ${y+132} 465 ${y-38}`)}</g>`;
    }
  } else if (theme === 'liquidity') {
    s+=`<g class="sway">${ring(165,285,245,110,-38)}${ring(165,285,183,82,38)}</g>`;
    s+=`<g class="float-b">${ring(165,285,104,48,-38)}${circle(165,285,48,'fill="url(#glass)" stroke="url(#rim)" stroke-width="2"')}${circle(165,285,18,'fill="url(#lit)" opacity=".65" class="energy"')}</g>`;
    s+=trace('M-110 460C70 90 292 536 473 107');
  } else if (theme === 'risk') {
    s+=`<g class="sway">${ring(170,290,231,105,-52)}</g><g class="float-a">`;
    for(let i=0;i<4;i++){const k=i*20;s+=`<path d="M170 ${72+k}L${309-k} ${124+k}V281Q${306-k} ${389-k} 170 ${478-k}Q${34+k} ${389-k} ${31+k} 281V${124+k}Z" fill="${i===0?'url(#metal)':'url(#glass)'}" stroke="${i===0?'url(#rim)':'#758e77'}" stroke-opacity=".45" stroke-width="${i===0?3:1}"/>`;}
    s+=`<path d="M109 271L154 314L237 218" fill="none" stroke="url(#lit)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" class="energy"/></g>`;
  } else if (theme === 'platforms') {
    for(let j=0;j<2;j++){const x=j*117-70,y=60+j*228;s+=`<g class="${j?'float-b':'float-a'}"><path d="M${x} ${y}l285-38v213l-285 38Z" fill="url(#glass)" stroke="url(#rim)" stroke-width="2"/><path d="M${x} ${y+213}l285-38 18 13-286 40Z" fill="url(#metal)"/><path d="M${x+285} ${y-38}l18 13v213l-18-13Z" fill="url(#metal)"/><path d="M${x+18} ${y+42}l244-32" stroke="url(#lit)" stroke-width="2"/>`;
      for(let i=0;i<4;i++)s+=`<path d="M${x+25} ${y+76+i*29}l${90+(i*37)%130} -15" stroke="#c8e2d1" stroke-opacity="${.18-i*.025}" stroke-width="5"/>`;
      s+=trace(`M${x+18} ${y+42}l244-32`)+`</g>`;}
  } else if (theme === 'metals') {
    for(let i=0;i<5;i++){const x=i%2*34-38,y=80+i*104;s+=`<g class="ribbon" style="animation-delay:${-i*2.1}s"><path d="M${x} ${y+50}l129-58 230 48-130 61Z" fill="${i%2?'url(#metal)':'url(#gold)'}" stroke="url(#rim)" stroke-width="1.4"/><path d="M${x} ${y+50}v39l229 51v-39Z" fill="url(#metal)"/><path d="M${x+229} ${y+101}l130-61v39l-130 61Z" fill="url(#glass)"/><path d="M${x} ${y+50}l229 51 130-61" fill="none" stroke="url(#lit)" stroke-width="2"/>${trace(`M${x} ${y+50}l229 51 130-61`)}</g>`;}
  } else if (theme === 'automation') {
    s+=`<g class="float-a"><path d="M22 239l140-83 166 88-143 84Z" fill="url(#metal)" stroke="url(#rim)" stroke-width="2"/><path d="M22 239v53l163 89v-53Z" fill="url(#glass)"/><path d="M185 328l143-84v53l-143 84Z" fill="url(#glass)"/><path d="M72 241l93-48 105 53-88 53Z" fill="url(#glass)" stroke="url(#lit)" stroke-width="2"/>${circle(173,245,12,'fill="url(#lit)" class="energy"')}</g>`;
    const paths=['M116 183V84H-26V-40','M212 186V113H379V21','M39 287H-41V457H73V575','M285 284H389V470H251V600'];
    for(const d of paths)s+=`<path d="${d}" fill="none" stroke="#39574b" stroke-width="11" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="url(#rim)" stroke-width="1.2"/>${trace(d)}`;
    for(const[x,y]of[[116,84],[379,113],[73,457],[251,470]])s+=circle(x,y,8,'fill="url(#metal)" stroke="url(#lit)" stroke-width="1.5"');
  } else if (theme === 'candlesticks') {
    for(let i=0;i<7;i++){const x=-25+i*62,y=355-i*32,h=62+(i*37)%120;s+=`<g class="candle" style="animation-delay:${-i*1.7}s;transform-origin:${x+14}px 510px"><path d="M${x+14} ${y-59}V${y+h+65}" stroke="url(#rim)" stroke-width="2"/><path d="M${x} ${y}l28-9v${h}l-28 9Z" fill="${i%3===1?'url(#metal)':'url(#glass)'}" stroke="url(#lit)" stroke-opacity=".6"/><path d="M${x+28} ${y-9}l13 9v${h}l-13-9Z" fill="url(#metal)"/><path d="M${x} ${y}l28-9 13 9-28 8Z" fill="url(#rim)"/></g>`;}
    s+=trace('M-50 519C60 390 121 563 221 400S353 420 461 205');
  } else if (theme === 'macro') {
    s+=`<g class="float-a">${circle(165,295,178,'fill="url(#globe)" stroke="url(#rim)" stroke-width="1.5"')}<g clip-path="url(#planet)">`;
    for(let r=50;r<180;r+=40)s+=`<ellipse cx="165" cy="295" rx="${r}" ry="178" fill="none" stroke="#c5ddc7" stroke-opacity=".17"/>`;
    for(let r=40;r<170;r+=43)s+=`<ellipse cx="165" cy="295" rx="178" ry="${r}" fill="none" stroke="#c5ddc7" stroke-opacity=".17"/>`;
    for(let i=0;i<40;i++){const a=i*2.4,r=35+((i*47)%130);s+=circle(165+Math.cos(a)*r,295+Math.sin(a)*r*.8,1.3,'fill="#d5edbb" opacity=".5"');}
    s+=`</g></g><g class="sway">${ring(165,295,244,73,-32)}</g>`;
    s+=`<ellipse cx="165" cy="295" rx="244" ry="73" transform="rotate(-32 165 295)" fill="none" stroke="url(#lit)" stroke-width="3" class="trace"/>`;
  }
  return s;
}

function artwork(theme, mobile) {
  const [accent, secondary] = palettes[theme];
  const w=mobile?600:1920,h=mobile?1100:1450;
  // Mobile staging moves the sculpture to the corners instead of cropping the desktop composition.
  const left=mobile?'translate(-240 145) scale(.85)':'translate(-135 92) scale(1.22)';
  const right=mobile?'translate(495 -64) scale(.85)':'translate(1575 -20) scale(1.25)';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">
<defs>
<linearGradient id="metal" x1="0" y1="0" x2="1" y2=".7"><stop stop-color="#03080a"/><stop offset=".24" stop-color="#293634"/><stop offset=".43" stop-color="#9ba79a"/><stop offset=".49" stop-color="#d0d6c2"/><stop offset=".54" stop-color="#3e4c42"/><stop offset=".7" stop-color="#101d1a"/><stop offset="1" stop-color="#020708"/></linearGradient>
<linearGradient id="gold" x2=".85" y2="1"><stop stop-color="#362911"/><stop offset=".33" stop-color="#a28a51"/><stop offset=".48" stop-color="#e2cf90"/><stop offset=".53" stop-color="#897443"/><stop offset="1" stop-color="#171408"/></linearGradient>
<linearGradient id="glass" x2=".75" y2="1"><stop stop-color="#53695b" stop-opacity=".65"/><stop offset=".38" stop-color="#152321" stop-opacity=".9"/><stop offset=".6" stop-color="#0a1214"/><stop offset="1" stop-color="#2a3a30" stop-opacity=".65"/></linearGradient>
<linearGradient id="rim" x2=".8" y2="1"><stop stop-color="#d1e6cf" stop-opacity=".68"/><stop offset=".35" stop-color="#4f685a"/><stop offset=".7" stop-color="#172522"/><stop offset="1" stop-color="#b0cba5" stop-opacity=".45"/></linearGradient>
<linearGradient id="lit" x2=".8" y2="1"><stop stop-color="${accent}" stop-opacity=".12"/><stop offset=".4" stop-color="${accent}"/><stop offset=".65" stop-color="${secondary}"/><stop offset="1" stop-color="${accent}" stop-opacity=".12"/></linearGradient>
<radialGradient id="globe" cx=".25" cy=".25"><stop stop-color="#788d74"/><stop offset=".24" stop-color="#253d32"/><stop offset=".68" stop-color="#0c1c19"/><stop offset="1" stop-color="#020808"/></radialGradient>
<radialGradient id="ambient"><stop stop-color="${accent}" stop-opacity=".17"/><stop offset=".48" stop-color="${secondary}" stop-opacity=".055"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
<radialGradient id="quiet"><stop stop-color="#060b10"/><stop offset=".56" stop-color="#060b10" stop-opacity=".97"/><stop offset="1" stop-color="#060b10" stop-opacity="0"/></radialGradient>
<linearGradient id="fade" x2="0" y2="1"><stop offset=".38" stop-color="#060b10" stop-opacity="0"/><stop offset="1" stop-color="#060b10"/></linearGradient>
<clipPath id="planet">${circle(165,295,178)}</clipPath>
</defs>
<style>
@keyframes floatA{0%,100%{transform:translate(0,0) rotate(-2deg)}50%{transform:translate(10px,-23px) rotate(2deg)}}
@keyframes floatB{0%,100%{transform:translate(0,0) rotate(2deg)}50%{transform:translate(-9px,18px) rotate(-2deg)}}
@keyframes sway{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
@keyframes ribbon{0%,100%{transform:translate(-8px,7px)}50%{transform:translate(12px,-13px)}}
@keyframes trace{to{stroke-dashoffset:-1100}}
@keyframes energy{0%,100%{opacity:.4}50%{opacity:1}}
@keyframes candle{0%,100%{transform:scaleY(.73)}50%{transform:scaleY(1)}}
.float-a{animation:floatA 13s ease-in-out infinite;transform-origin:170px 290px}.float-b{animation:floatB 16s ease-in-out infinite;transform-origin:170px 290px}.sway{animation:sway 21s ease-in-out infinite;transform-origin:165px 290px}.ribbon{animation:ribbon 12s ease-in-out infinite}.trace{stroke-dasharray:80 1020;animation:trace 8s linear infinite}.energy{animation:energy 5s ease-in-out infinite}.candle{animation:candle 9s ease-in-out infinite}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<path fill="#060b10" d="M0 0h${w}v${h}H0z"/>
<ellipse cx="${w*.02}" cy="260" rx="${mobile?360:700}" ry="560" fill="url(#ambient)"/>
<ellipse cx="${w*.99}" cy="180" rx="${mobile?310:600}" ry="500" fill="url(#ambient)"/>
<g transform="${left}" opacity="${mobile?'.72':'.78'}">${scene(theme)}</g>
<g transform="${right}" opacity="${mobile?'.65':'.72'}"><g class="float-b" style="animation-delay:-6s">${scene(theme)}</g></g>
<ellipse cx="${w*.5}" cy="${mobile?250:350}" rx="${w*(mobile?.43:.365)}" ry="${mobile?310:430}" fill="url(#quiet)"/>
<path fill="url(#fade)" d="M0 0h${w}v${h}H0z"/>
</svg>`;
}

for(const folder of folders) fs.mkdirSync(folder,{recursive:true});
for(const theme of Object.keys(palettes))for(const mobile of [false,true])for(const still of [false,true]){
  // Browser image documents may not inherit reduced-motion; explicit still assets guarantee it.
  const data=still ? artwork(theme,mobile).replace(/<style>[\s\S]*?<\/style>/, '<style>*{animation:none!important}</style>') : artwork(theme,mobile);
  const file=`${theme}-v2${mobile?'-mobile':''}${still?'-still':''}.svg`;
  for(const folder of folders)fs.writeFileSync(path.join(folder,file),data);
  console.log(`${file}: ${Buffer.byteLength(data)} bytes`);
}
