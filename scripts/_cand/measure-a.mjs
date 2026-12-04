import sharp from 'sharp';
const D='C:/Users/Prince/Downloads/FX/hashgraphvc-local/fx-bg/blog/articles/';
const T=['institutional','liquidity','risk','platforms','metals','automation','candlesticks','macro'];
const W=1536,H=1024;
const res={};
for(const t of T){
  const {data}=await sharp(D+t+'-cinematic-v4-1536.webp').removeAlpha().raw().toBuffer({resolveWithObject:true});
  const L=new Float32Array(W*H);
  for(let i=0;i<W*H;i++)L[i]=0.2126*data[i*3]+0.7152*data[i*3+1]+0.0722*data[i*3+2];
  // row profile side means, in 32px bands
  const rows=[];
  for(let y=0;y<H;y+=32){let l=0,r=0,c=0;for(let yy=y;yy<y+32;yy++)for(let x=0;x<380;x++){l+=L[yy*W+x];r+=L[yy*W+W-1-x]}rows.push([y,(l/32/380).toFixed(1),(r/32/380).toFixed(1)])}
  // object box: pixels L>40 above row 900 ... compute per side extents (use 99th pct robust)
  const box=(x0,x1)=>{let minx=1e9,maxx=-1,miny=1e9,maxy=-1;
    // column fraction bright
    for(let y=0;y<H;y++)for(let x=x0;x<x1;x++){if(L[y*W+x]>45){ if(x<minx)minx=x;if(x>maxx)maxx=x;if(y<miny)miny=y;if(y>maxy)maxy=y;}}
    return [minx,miny,maxx,maxy];};
  // column extents: for each column, count bright px (>45); object extends while count>8
  const colc=new Int32Array(W);for(let x=0;x<W;x++){let c=0;for(let y=0;y<H*0.82;y++)if(L[y*W+x]>45)c++;colc[x]=c}
  let lx=0;for(let x=0;x<768;x++)if(colc[x]>6)lx=x;
  let rx=W;for(let x=W-1;x>=768;x--)if(colc[x]>6)rx=x;
  const rowc=(x0,x1)=>{let a=-1,b=-1;for(let y=0;y<H;y++){let c=0;for(let x=x0;x<=x1;x++)if(L[y*W+x]>45)c++;if(c>4){if(a<0)a=y;b=y}}return[a,b]};
  const [ly0,ly1]=rowc(0,lx),[ry0,ry1]=rowc(rx,W-1);
  // accent: mean RGB of saturated bright px on sides
  let ar=0,ag=0,ab=0,an=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(x>380&&x<1150)continue;const i=(y*W+x)*3,r=data[i],g=data[i+1],b=data[i+2];const mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx>90&&(mx-mn)/mx>0.35){ar+=r;ag+=g;ab+=b;an++}}
  // highlights: blur luminance (box 9) then peaks with NMS radius 60
  const B=new Float32Array(W*H);const R=6;
  // separable box
  const tmp=new Float32Array(W*H);
  for(let y=0;y<H;y++){let s=0;for(let x=-R;x<=R;x++)s+=L[y*W+Math.min(W-1,Math.max(0,x))];for(let x=0;x<W;x++){tmp[y*W+x]=s/(2*R+1);s+=L[y*W+Math.min(W-1,x+R+1)]-L[y*W+Math.max(0,x-R)]}}
  for(let x=0;x<W;x++){let s=0;for(let y=-R;y<=R;y++)s+=tmp[Math.min(H-1,Math.max(0,y))*W+x];for(let y=0;y<H;y++){B[y*W+x]=s/(2*R+1);s+=tmp[Math.min(H-1,y+R+1)*W+x]-tmp[Math.max(0,y-R)*W+x]}}
  const cand=[];
  for(let y=8;y<H-8;y+=2)for(let x=8;x<W-8;x+=2){if(x>380&&x<1150)continue;cand.push([B[y*W+x],x,y])}
  cand.sort((a,b)=>b[0]-a[0]);
  const hl=[];
  for(const c of cand){if(hl.length>=10)break;if(hl.every(h=>Math.hypot(h[1]-c[1],h[2]-c[2])>90))hl.push(c)}
  // radius: distance where blurred lum falls to half peak (avg over 4 dirs)
  const hls=hl.map(([v,x,y])=>{let rs=[];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let r=0;while(r<80){const xx=x+dx*r,yy=y+dy*r;if(xx<0||yy<0||xx>=W||yy>=H)break;if(B[yy*W+xx]<v*0.5)break;r++}rs.push(r)}return [x,y,Math.round(rs.reduce((a,b)=>a+b)/4),Math.round(v)]});
  res[t]={rows,left:[0,ly0,lx,ly1],right:[rx,ry0,W-1,ry1],accent:[ar/an|0,ag/an|0,ab/an|0,an],hls};
  console.log(t,JSON.stringify({left:res[t].left,right:res[t].right,accent:res[t].accent,hls}));
  console.log(' rows',rows.map(r=>r.join(':')).join(' '));
}
