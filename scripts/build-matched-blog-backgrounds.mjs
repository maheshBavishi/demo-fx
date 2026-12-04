// Use the website's existing owner artwork on article pages; do not create a competing art direction.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const configs={
  institutional:{reference:'/forex',desktop:'/fx-bg/forex/forex-bg',mobile:'/fx-bg/forex/forex-bg-portrait.avif',color:'174, 218, 94'},
  liquidity:{reference:'/indices',fixed:'/fx-bg/indices/indices-bg.avif',color:'93, 216, 146'},
  risk:{reference:'/account-type',desktop:'/fx-bg/account/account-8k',mobile:'/fx-bg/account/account-8k-m-2160.avif',color:'199, 181, 122'},
  platforms:{reference:'/stock',desktop:'/fx-bg/stock/stock-bg',mobile:'/fx-bg/stock/stock-bg-5120.avif',color:'86, 175, 226'},
  metals:{reference:'/metals',desktop:'/fx-bg/metals/metals-8k',mobile:'/fx-bg/metals/metals-8k-m-2160.avif',color:'211, 174, 101'},
  automation:{reference:'/company',desktop:'/fx-bg/company/company-bg',mobile:'/fx-bg/company/company-bg-portrait.avif',color:'111, 218, 155'},
  candlesticks:{reference:'/forex',desktop:'/fx-bg/forex/forex-bg',mobile:'/fx-bg/forex/forex-bg-portrait-narrow.avif',color:'182, 215, 103',position:'85% 100%'},
  macro:{reference:'/forex',desktop:'/fx-bg/forex/forex-bg',mobile:'/fx-bg/forex/forex-bg-portrait.avif',color:'137, 210, 165',position:'65% 50%'},
};
const set=prefix=>{const widths=prefix.includes('/stock/')?[2560,5120,7680]:[1920,3840,7680];return `image-set(${widths.map((w,i)=>`url('${prefix}-${w}.avif') type('image/avif') ${i+1}x`).join(', ')})`;};
let css=`/* Article backdrops reuse the established market/company artwork. Motion is composited behind the text. */
html main.fx-article-premium { --article-art:none; --article-metal:174,218,94; background:#05080e; isolation:isolate; }
`;
for(const [theme,c]of Object.entries(configs)){
  css+=`html main.fx-article-premium[data-fx-article-theme="${theme}"] { --article-art:${c.fixed?`url('${c.fixed}')`:set(c.desktop)}; --article-art-mobile:url('${c.mobile||c.fixed}'); --article-metal:${c.color}; --article-position:${c.position||'100% 50%'}; --article-duration:${22+Object.keys(configs).indexOf(theme)*2}s; }\n`;
}
css+=`
html main.fx-article-premium .blogDetails-module-scss-module__08ZTaW__detailsHero { isolation:isolate; background:#05080e!important; border-bottom:1px solid rgba(var(--article-metal),.14); }
html main.fx-article-premium .blogDetails-module-scss-module__08ZTaW__detailsHero::before {
  content:""; display:block!important; position:absolute; inset:-2%; z-index:-2; width:auto; height:auto;
  background:var(--article-art) var(--article-position) / cover no-repeat!important;
  opacity:.88; scale:1.025; pointer-events:none; will-change:transform;
  mask-image:linear-gradient(#000 72%,transparent); -webkit-mask-image:linear-gradient(#000 72%,transparent);
}
html main.fx-article-premium .blogDetails-module-scss-module__08ZTaW__detailsHero::after {
  content:""; display:block!important; position:absolute; inset:0; z-index:-1; width:auto; height:auto; pointer-events:none;
  background:radial-gradient(ellipse 50% 38% at 50% 27%,rgba(3,7,11,.88),rgba(3,7,11,.62) 65%,transparent),linear-gradient(180deg,rgba(3,7,11,.22),rgba(3,7,11,.2) 48%,rgba(5,8,14,.82))!important;
}
html main.fx-article-premium .blogDetails-module-scss-module__08ZTaW__detailsHero > .container-xl { position:relative; z-index:1; }
html main.fx-article-premium .fx-bg,
html main.fx-article-premium [class$="__glowAmbient"],
html main.fx-article-premium [class$="__ambientGlow"] { display:none!important; }
html main.fx-article-premium .blogDetails-module-scss-module__08ZTaW__detailsBody,
html main.fx-article-premium .blogDetails-module-scss-module__08ZTaW__insightsSection { background:radial-gradient(ellipse at 0 30%,rgba(var(--article-metal),.025),transparent 45%),#05080e!important; }
html main.fx-article-premium .blogDetails-module-scss-module__08ZTaW__imageOverlayContainer { border-color:rgba(var(--article-metal),.24); box-shadow:0 24px 64px #0005; }
@media (prefers-reduced-motion:no-preference) {
  html main.fx-article-premium .blogDetails-module-scss-module__08ZTaW__detailsHero::before { animation:fx-article-drift var(--article-duration) ease-in-out infinite alternate; }
}
@keyframes fx-article-drift { from { scale:1.025; translate:-.35% .15%; } to { scale:1.06; translate:.35% -.35%; } }
@media(max-width:767px) {
  html main.fx-article-premium .blogDetails-module-scss-module__08ZTaW__detailsHero::before { background-image:var(--article-art-mobile)!important; opacity:.78; }
  html main.fx-article-premium .blogDetails-module-scss-module__08ZTaW__detailsHero::after { background:radial-gradient(ellipse 80% 38% at 50% 26%,rgba(3,7,11,.88),rgba(3,7,11,.6) 70%,transparent),linear-gradient(180deg,rgba(3,7,11,.22),rgba(5,8,14,.82)); }
}
@media(prefers-reduced-motion:reduce) { html main.fx-article-premium .blogDetails-module-scss-module__08ZTaW__detailsHero::before { animation:none!important; transform:none; scale:1; translate:none; will-change:auto; } }
@media print { html main.fx-article-premium .blogDetails-module-scss-module__08ZTaW__detailsHero::before, html main.fx-article-premium .blogDetails-module-scss-module__08ZTaW__detailsHero::after { display:none!important; } }
`;
const dest=path.join(root,'styles/blog-article-backgrounds.css');
const backup=path.join(root,'../output/website-visual-quality-20261201/before/blog-article-backgrounds.css');
if(!fs.existsSync(backup))fs.copyFileSync(dest,backup);
fs.writeFileSync(dest,css);
fs.writeFileSync(path.join(root,'../output/website-visual-quality-20261201/background-references.json'),JSON.stringify(configs,null,2)+'\n');
console.log('Matched eight article backdrops to the inspected website artwork.');
