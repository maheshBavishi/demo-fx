import sharp from 'sharp';
const D='C:/Users/Prince/Downloads/FX/hashgraphvc-local/fx-bg/blog/articles/';
const W=1536,H=1024,C=16;
for(const t of process.argv.slice(2)){
  const {data}=await sharp(D+t+'-cinematic-v4-1536.webp').removeAlpha().raw().toBuffer({resolveWithObject:true});
  const cnt=new Int32Array((W/C)*(H/C));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*3,r=data[i],g=data[i+1],b=data[i+2];const mx=Math.max(r,g,b),mn=Math.min(r,g,b);
   if(mx>110&&g>=r*0.95&&g>b*1.5&&(mx-mn)/mx>0.4)cnt[(y/C|0)*(W/C)+(x/C|0)]++}
  console.log(t);
  for(let cy=0;cy<H/C;cy++){let s=String(cy*C).padStart(4)+' ';for(let cx=0;cx<W/C;cx++){if(cx>=24&&cx<72){if(cx==24)s+='|';continue}const v=cnt[cy*(W/C)+cx];s+=v>40?'#':v>12?'+':v>2?'.':' '}console.log(s)}
}
