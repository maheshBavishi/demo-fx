import sharp from 'sharp';
const D='C:/Users/Prince/Downloads/FX/hashgraphvc-local/fx-bg/blog/articles/';
const O='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/measure/';
const W=1536,H=1024;
const seeds={
 risk:[[[150,20],[215,130],[262,230],[290,330],[300,420],[296,520],[282,620],[255,720],[215,820],[170,890]],[[1372,850],[1372,700],[1372,550],[1376,400],[1394,346],[1460,285],[1529,229]]],
 automation:[[[104,300],[104,380],[104,450],[104,520],[104,600]],[[1242,526],[1330,552],[1416,577],[1520,611]],[[1340,705],[1300,730],[1268,760],[1264,800],[1264,864]]],
 institutional:[[[1528,96],[1490,122],[1456,150],[1420,182],[1376,224]]],
};
for(const t of Object.keys(seeds)){
  const {data}=await sharp(D+t+'-cinematic-v4-1536.webp').removeAlpha().raw().toBuffer({resolveWithObject:true});
  const L=new Float32Array(W*H);for(let i=0;i<W*H;i++)L[i]=0.2126*data[i*3]+0.7152*data[i*3+1]+0.0722*data[i*3+2];
  const R=2,tmp=new Float32Array(W*H),B=new Float32Array(W*H);
  for(let y=0;y<H;y++){let s=0;for(let x=-R;x<=R;x++)s+=L[y*W+Math.min(W-1,Math.max(0,x))];for(let x=0;x<W;x++){tmp[y*W+x]=s/(2*R+1);s+=L[y*W+Math.min(W-1,x+R+1)]-L[y*W+Math.max(0,x-R)]}}
  for(let x=0;x<W;x++){let s=0;for(let y=-R;y<=R;y++)s+=tmp[Math.min(H-1,Math.max(0,y))*W+x];for(let y=0;y<H;y++){B[y*W+x]=s/(2*R+1);s+=tmp[Math.min(H-1,y+R+1)*W+x]-tmp[Math.max(0,y-R)*W+x]}}
  const paths=seeds[t].map(p=>p.map(([x,y])=>{let best=-1e9,bx=x,by=y;for(let dy=-12;dy<=12;dy++)for(let dx=-12;dx<=12;dx++){const xx=Math.min(W-1,Math.max(0,x+dx)),yy=Math.min(H-1,Math.max(0,y+dy));const v=B[yy*W+xx]-0.03*(dx*dx+dy*dy);if(v>best){best=v;bx=xx;by=yy}}return [bx,by,Math.round(B[by*W+bx])]}));
  console.log(t,JSON.stringify(paths));
  let s='';for(const p of paths)s+=`<polyline points="${p.map(q=>q[0]+','+q[1]).join(' ')}" fill="none" stroke="#f00" stroke-width="3"/>`+p.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="5" fill="#0ff"/>`).join('');
  const buf=await sharp(D+t+'-cinematic-v4-1536.webp').composite([{input:Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${s}</svg>`)}]).png().toBuffer();
  await sharp(buf).resize(1152).jpeg({quality:78}).toFile(O+t+'-ov2.jpg');
}
