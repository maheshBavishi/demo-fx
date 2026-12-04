// Restore delivery from the highest existing masters; preserve originals and never upscale raster sources.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const workspace=path.dirname(root),capture=path.join(workspace,'hashgraphvc-local');
const out=path.join(workspace,'output/website-visual-quality-20261201');
sharp.concurrency(2);
const report=[];
const write=(relative,data)=>{for(const folder of [path.join(root,'public'),capture]){const file=path.join(folder,relative);fs.mkdirSync(path.dirname(file),{recursive:true});const backup=path.join(out,'asset-backups',path.relative(workspace,file));if(fs.existsSync(file)&&!fs.existsSync(backup)){fs.mkdirSync(path.dirname(backup),{recursive:true});fs.copyFileSync(file,backup);}fs.writeFileSync(file,data);}};
for(const [name,master]of [['referred','exec-e10d608d-14a6-49e7-a54c-f520367df73e.png'],['Dedicated','exec-c6d94fa6-59c4-48c8-bc8a-294f12668546.png']]){
  const input=path.join(out,'masters',name+'.png');
  if(!fs.existsSync(input)){
    fs.mkdirSync(path.dirname(input),{recursive:true});
    fs.copyFileSync(path.join('C:/Users/Prince/.codex/generated_images/01a2306a-6d16-78c1-a647-bdf001056631',master),input);
  }
  const meta=await sharp(input).metadata();
  const data=await sharp(input).webp({quality:96,alphaQuality:100,effort:5,smartSubsample:true}).toBuffer();
  write(`assets/images/quality/${name}-hq-v1.webp`,data);
  report.push({name,provenance:'ImageGen restoration from the existing illustration',width:meta.width,height:meta.height,bytes:data.length});
}
const dashboard=await sharp(path.join(root,'public/assets/images/laptop.png')).webp({lossless:true,effort:6}).toBuffer();
write('assets/images/quality/trading-dashboard-original.webp',dashboard);
report.push({name:'dashboard',provenance:'Original 1240x735 source, lossless encoding; no invented UI details',bytes:dashboard.length});

for(const [dir,prefix,aspect,name]of [
  ['forex','forex-bg',.5,'forex-bg-portrait-narrow.avif'],
  ['forex','forex-bg',.62,'forex-bg-portrait.avif'],
  ['company','company-bg',.62,'company-bg-portrait.avif'],
  ['crypto','crypto-bg',.62,'crypto-bg-portrait.avif'],
]){
  const master=path.join(capture,'fx-bg',dir,prefix+'-7680.avif');
  const meta=await sharp(master).metadata();
  const h=Math.min(3400,meta.height),w=Math.round(h*aspect),scaledW=Math.round(meta.width*h/meta.height);
  const data=await sharp(master).resize(scaledW,h).extract({left:scaledW-w,top:0,width:w,height:h}).avif({quality:72,effort:3,chromaSubsampling:'4:4:4'}).toBuffer();
  write(`fx-bg/${dir}/${name}`,data);
  report.push({name,width:w,height:h,provenance:'Crop from the existing 7680-wide site remaster; downsampled, not upscaled',bytes:data.length});
  console.log(name,w,h,data.length);
}
// Preserve the mobile emblem's exact composite at the full available 1024px detail.
for(const format of ['avif','webp']){
  const input=path.join(capture,`fx-bg/stock/stock-emblem.${format}`);
  write(`fx-bg/stock/stock-emblem-mobile.${format}`,fs.readFileSync(input));
}
fs.writeFileSync(path.join(out,'asset-quality.json'),JSON.stringify(report,null,2)+'\n');
console.log(report);
