// Preserve interactive footer content; synchronize the reference artwork and scoped styling only.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const capture=path.resolve(root,'../hashgraphvc-local');
const output=path.resolve(root,'../output/footer-reference-20261202');
const master=path.join(output,'footer-clean-master.png');
const destinations=[path.join(root,'public/fx-bg/footer'),path.join(capture,'fx-bg/footer')];
const meta=await sharp(master).metadata();
for(const dir of destinations)fs.mkdirSync(dir,{recursive:true});
const fontSource=path.join(root,'public/fonts/footer-reference');
const fontTarget=path.join(capture,'fonts/footer-reference');
fs.mkdirSync(fontTarget,{recursive:true});
for(const name of ['InterTight-Latin.woff2','OFL.txt'])fs.copyFileSync(path.join(fontSource,name),path.join(fontTarget,name));
const variants=[['footer-reference-v2-1643.webp',sharp(master)],['footer-reference-v2-top.webp',sharp(master).extract({left:0,top:0,width:meta.width,height:560}).resize({width:1024,withoutEnlargement:true})],['footer-reference-v2-bottom.webp',sharp(master).extract({left:0,top:600,width:meta.width,height:meta.height-600}).resize({width:1024,withoutEnlargement:true})]];
for(const [name,pipeline]of variants){const bytes=await pipeline.webp({quality:95,effort:6,smartSubsample:true}).toBuffer();for(const dir of destinations)fs.writeFileSync(path.join(dir,name),bytes);}
const base='/_next/static/immutable/chunks/09c671tochn35.css';
const css=fs.readFileSync(path.join(capture,base),'utf8')+'\n'+fs.readFileSync(path.join(root,'styles/footer-reference.css'),'utf8');
const hash=crypto.createHash('sha256').update(css).digest('hex').slice(0,12);
const next=`/_next/static/immutable/chunks/footer-shared-${hash}.css`;
fs.writeFileSync(path.join(capture,next),css);
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()&&!/backup|node_modules|_nuxt|_next|fx-scene/.test(e.name)?files(path.join(dir,e.name)):e.isFile()&&e.name.endsWith('.html')?[path.join(dir,e.name)]:[]);}
let updated=0;
for(const file of files(capture)){
  let html=fs.readFileSync(file,'utf8');
  const before=html;
  html=html
    .replaceAll(base,next)
    .replace(/\/_next\/static\/immutable\/chunks\/footer-shared-[a-f0-9]+\.css/g,next)
    // The reference footer is deliberately static; these legacy assets inject
    // a canvas, particles and moving light sweeps over the supplied artwork.
    .replace(/<link\b[^>]*href=["']\/fx-bg\/footer\/footer-bg\.css[^"']*["'][^>]*>/gi,'')
    .replace(/<script\b[^>]*src=["']\/fx-bg\/footer\/footer-fx\.js[^"']*["'][^>]*>\s*<\/script>/gi,'');
  if(html!==before){fs.writeFileSync(file,html);updated++;}
}
fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify({stylesheet:next,nativeSize:[meta.width,meta.height],assets:variants.map(([name])=>`/fx-bg/footer/${name}`),footerMotion:'removed',updatedPages:updated},null,2));
console.log(`Synchronized footer reference styles and artwork; updated ${updated} captured pages.`);
