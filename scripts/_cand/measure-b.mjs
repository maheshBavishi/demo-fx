import sharp from 'sharp';
import fs from 'fs';
const D='C:/Users/Prince/Downloads/FX/hashgraphvc-local/fx-bg/blog/articles/';
const O='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/measure/';
const W=1536,H=1024;
const floor={institutional:[770,1000],liquidity:[805,965],risk:[880,1024],platforms:[840,1000],metals:[775,1000],automation:[765,965],candlesticks:[765,990],macro:[820,1010]};
const seeds={
institutional:[[[0,96],[150,190],[300,283]],[[1313,353],[1387,273],[1460,235],[1536,207]],[[1180,620],[1227,573],[1333,533],[1430,515],[1536,504]]],
liquidity:[[[0,304],[80,347],[173,453],[207,587],[200,800]],[[1280,533],[1387,440],[1460,405],[1536,387]],[[1273,787],[1333,693],[1440,627],[1536,600]]],
risk:[[[200,13],[267,173],[300,400],[293,613],[253,800],[187,907]],[[1360,853],[1360,400],[1400,333],[1536,227]]],
platforms:[[[0,133],[187,260],[211,287],[211,500],[211,707],[187,727]],[[1536,207],[1360,287],[1333,320],[1280,500],[1227,673]],[[1233,683],[1380,690],[1536,696]]],
metals:[[[133,127],[187,160],[213,287]],[[260,513],[307,547],[327,653]],[[1373,160],[1333,280]],[[1333,333],[1300,387],[1287,487]]],
automation:[[[53,13],[53,253],[100,287],[107,327]],[[1253,527],[1400,575],[1536,620]],[[1180,813],[1180,773],[1240,727],[1280,707]]],
candlesticks:[[[137,296],[137,400]],[[180,400],[180,540],[180,680]],[[1520,73],[1520,200]],[[1471,200],[1471,400],[1471,607]],[[1373,360],[1373,520],[1373,693]]],
macro:[[[1493,100],[1387,173],[1313,267],[1273,373],[1253,533],[1267,667],[1313,787],[1387,867],[1467,920]],[[0,413],[80,453],[173,533],[240,613],[247,693]],[[0,253],[107,280],[200,347],[247,440],[253,533]]],
};
const out={};
for(const t of Object.keys(seeds)){
  const {data}=await sharp(D+t+'-cinematic-v4-1536.webp').removeAlpha().raw().toBuffer({resolveWithObject:true});
  const L=new Float32Array(W*H);for(let i=0;i<W*H;i++)L[i]=0.2126*data[i*3]+0.7152*data[i*3+1]+0.0722*data[i*3+2];
  const blur=(R)=>{const tmp=new Float32Array(W*H),B=new Float32Array(W*H);
    for(let y=0;y<H;y++){let s=0;for(let x=-R;x<=R;x++)s+=L[y*W+Math.min(W-1,Math.max(0,x))];for(let x=0;x<W;x++){tmp[y*W+x]=s/(2*R+1);s+=L[y*W+Math.min(W-1,x+R+1)]-L[y*W+Math.max(0,x-R)]}}
    for(let x=0;x<W;x++){let s=0;for(let y=-R;y<=R;y++)s+=tmp[Math.min(H-1,Math.max(0,y))*W+x];for(let y=0;y<H;y++){B[y*W+x]=s/(2*R+1);s+=tmp[Math.min(H-1,y+R+1)*W+x]-tmp[Math.max(0,y-R)*W+x]}}return B};
  const B6=blur(6),B2=blur(2);
  const [ft,fb]=floor[t];
  // highlights: object region only (y<ft-6), not centre
  const cand=[];for(let y=8;y<ft-6;y+=2)for(let x=4;x<W-4;x+=2){if(x>380&&x<1150)continue;cand.push([B6[y*W+x],x,y])}
  cand.sort((a,b)=>b[0]-a[0]);
  const pick=(side)=>{const r=[];for(const c of cand){if(r.length>=3)break;if((c[1]<768)!==(side==='L'))continue;if(r.every(h=>Math.hypot(h[1]-c[1],h[2]-c[2])>110))r.push(c)}return r};
  const hl=[...pick('L'),...pick('R')].map(([v,x,y])=>{let rs=[];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let r=0;while(r<70){const xx=x+dx*r,yy=y+dy*r;if(xx<0||yy<0||xx>=W||yy>=H)break;if(B6[yy*W+xx]<v*0.6)break;r++}rs.push(r)}return [x,y,Math.max(12,Math.min(60,Math.round(rs.reduce((a,b)=>a+b)/4)+6)),Math.round(v)]});
  // snap path vertices
  const paths=seeds[t].map(p=>p.map(([x,y])=>{let best=-1,bx=x,by=y;for(let dy=-16;dy<=16;dy++)for(let dx=-16;dx<=16;dx++){const xx=Math.min(W-1,Math.max(0,x+dx)),yy=Math.min(H-1,Math.max(0,y+dy));const v=B2[yy*W+xx]-0.02*(dx*dx+dy*dy)/4;if(v>best){best=v;bx=xx;by=yy}}return [bx,by,Math.round(B2[by*W+bx])]}));
  // hue histogram of saturated px on sides
  const bins={lime:0,gold:0,teal:0,blue:0,other:0};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(x>380&&x<1150)continue;const i=(y*W+x)*3,r=data[i]/255,g=data[i+1]/255,b=data[i+2]/255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx<0.3||(mx-mn)/mx<0.3)continue;let h;const d=mx-mn;if(mx===r)h=60*(((g-b)/d)%6);else if(mx===g)h=60*((b-r)/d+2);else h=60*((r-g)/d+4);if(h<0)h+=360;
    if(h>=25&&h<55)bins.gold++;else if(h>=55&&h<100)bins.lime++;else if(h>=100&&h<190)bins.teal++;else if(h>=190&&h<250)bins.blue++;else bins.other++;}
  out[t]={hl,paths,bins};
  console.log(t,JSON.stringify(out[t]));
  // render overlay
  let s='';
  s+=`<rect x="0" y="${ft}" width="${W}" height="${fb-ft}" fill="none" stroke="#f0f" stroke-width="3" stroke-dasharray="12 8"/>`;
  for(const [x,y,r] of hl)s+=`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#ff0" stroke-width="3"/>`;
  for(const p of paths)s+=`<polyline points="${p.map(q=>q[0]+','+q[1]).join(' ')}" fill="none" stroke="#f00" stroke-width="3"/>`+p.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="5" fill="#0ff"/>`).join('');
  const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${s}</svg>`);
  const buf=await sharp(D+t+'-cinematic-v4-1536.webp').composite([{input:svg}]).png().toBuffer();
  await sharp(buf).resize(1152).jpeg({quality:78}).toFile(O+t+'-ov.jpg');
}
fs.writeFileSync(O+'measure-b.json',JSON.stringify(out));
