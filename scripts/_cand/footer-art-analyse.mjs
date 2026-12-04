import sharp from 'sharp';
import fs from 'fs';
const OUT = process.argv[3];
function parse(d){ // M x y C ... (abs only) H Z
  const t=d.match(/[MCHZ]|-?\d*\.?\d+/g); let i=0,cmd,cur=[0,0],start,segs=[];
  while(i<t.length){ if(/[MCHZ]/.test(t[i])) cmd=t[i++];
    if(cmd==='M'){cur=[+t[i],+t[i+1]];start=cur;i+=2;}
    else if(cmd==='C'){const p=[cur,[+t[i],+t[i+1]],[+t[i+2],+t[i+3]],[+t[i+4],+t[i+5]]];segs.push(p);cur=p[3];i+=6;}
    else if(cmd==='H'){const n=[+t[i],cur[1]];segs.push([cur,cur,n,n]);cur=n;i++;}
    else if(cmd==='Z'){segs.push([cur,cur,start,start]);cur=start;}
  } return segs;}
const bz=(p,s)=>{const u=1-s;return [0,1].map(k=>u*u*u*p[0][k]+3*u*u*s*p[1][k]+3*u*s*s*p[2][k]+s*s*s*p[3][k]);};
function dense(d,n=400){const out=[];for(const sg of parse(d))for(let j=0;j<=n;j++)out.push(bz(sg,j/n));return out;}
function poly(d,N){const P=dense(d);const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  const tot=L.at(-1);const res=[];let k=0;for(let j=0;j<N;j++){const s=tot*j/(N-1);while(k<L.length-2&&L[k+1]<s)k++;const f=(s-L[k])/((L[k+1]-L[k])||1);res.push([+(P[k][0]+f*(P[k+1][0]-P[k][0])).toFixed(1),+(P[k][1]+f*(P[k+1][1]-P[k][1])).toFixed(1)]);}
  return {len:Math.round(tot),pts:res};}
const bbox=d=>{const P=dense(d);const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]);return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)].map(v=>Math.round(v));};
const neon={
 'tl-outer-edge':'M0 134C65 49 182 10 282 0',
 'right-ribbon-outer-edge':'M1643 0C1640 106 1606 168 1589 283C1577 377 1552 460 1497 526',
 'right-ribbon-inner-edge':'M1643 300C1611 385 1551 474 1497 526',
 'right-lower-ribbon-edge':'M1643 595C1606 647 1553 702 1496 753',
 'left-lower-ribbon-edge':'M0 646C17 727 54 793 158 845',
 'bottom-left-ribbon-top-edge':'M0 790C113 881 291 916 574 957',
 'bottom-left-inner-line':'M0 850C139 894 348 933 574 957',
 'bottom-right-ribbon-top-edge':'M1643 800C1543 860 1412 884 1222 901'};
const silver={
 'tl-inner-ribbon-edge (op .26)':'M0 102C35 54 84 21 143 0',
 'bottom-right-ribbon-lower-edge (op .28)':'M824 957C944 935 1069 913 1222 901',
 'bottom-right-inner-edge (op .19)':'M1194 957C1340 930 1492 902 1643 879'};
const shapes={top:'M0 0H282C182 10 65 49 0 134Z',innerTL:'M0 0H143C84 21 35 54 0 102Z',rightUpper:'M1643 0C1640 106 1606 168 1589 283C1577 377 1552 460 1497 526C1551 474 1611 385 1643 300Z',rightLower:'M1643 595C1606 647 1553 702 1496 753C1546 710 1600 674 1643 656Z',leftLower:'M0 646C17 727 54 793 158 845C94 833 38 813 0 789Z',bottomLeft:'M0 790C113 881 291 916 574 957H0Z',bottomRight:'M1643 800C1543 860 1412 884 1222 901C1069 913 944 935 824 957H1643Z',bottomRightInner:'M1643 879C1492 902 1340 930 1194 957H1643Z'};
const res={neon:{},silverStrokes:{},shapes:{}};
for(const[k,d]of Object.entries(neon)){const p=poly(d,16);res.neon[k]={d,length:p.len,points:p.pts};}
for(const[k,d]of Object.entries(silver)){const p=poly(d,10);res.silverStrokes[k]={length:p.len,points:p.pts};}
for(const[k,d]of Object.entries(shapes))res.shapes[k]={bbox:bbox(d)};
// render and find brightest pixels per shape at 1643 wide
const svg=fs.readFileSync(process.argv[2]);
const {data,info}=await sharp(svg,{density:72*1643/7680*1}).resize(1643,957).removeAlpha().raw().toBuffer({resolveWithObject:true});
await sharp(svg,{density:72*1643/7680}).resize(1643,957).png().toFile(OUT+'/render-1643.png');
const lum=(x,y)=>{const i=(y*info.width+x)*3;return (data[i]+data[i+1]+data[i+2])/3;};
// polygon test
const inPoly=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[e,f]=P[j];if((b>y)!=(f>y)&&x<(e-a)*(y-b)/(f-b)+a)c=!c;}return c;};
for(const[k,d]of Object.entries(shapes)){const P=dense(d,60);const[x0,y0,x1,y1]=res.shapes[k].bbox;let max=0,pts=[];
 for(let y=y0;y<Math.min(y1,956);y+=2)for(let x=x0;x<Math.min(x1,1642);x+=2)if(inPoly(P,x,y)){const l=lum(x,y);pts.push([x,y,l]);if(l>max)max=l;}
 pts.sort((a,b)=>b[2]-a[2]);const top=pts.filter(p=>p[2]>=max*0.85);
 // centroid of hot zone + spread
 const cx=top.reduce((s,p)=>s+p[0],0)/top.length,cy=top.reduce((s,p)=>s+p[1],0)/top.length;
 const xs=top.map(p=>p[0]),ys=top.map(p=>p[1]);
 res.shapes[k].maxLum=Math.round(max);res.shapes[k].hotZone={centroid:[Math.round(cx),Math.round(cy)],bbox:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],n:top.length};}
// dark centre: largest region with lum < 14
let dk=[1e9,1e9,0,0];for(let y=0;y<957;y+=3)for(let x=0;x<1643;x+=3){}
console.log(JSON.stringify(res,null,1));
// lum profile along top streak line
const line=[];for(let x=0;x<=226;x+=226/9){const y=134*(0.64-0.8*x/282);line.push([Math.round(x),Math.round(y),Math.round(lum(Math.round(x),Math.min(956,Math.round(y))))]);}
console.log('topStreak',JSON.stringify(line));
