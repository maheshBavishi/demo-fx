import { chromium } from '@playwright/test';
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=d3d11']});
for(const [w,h] of [[1920,1080],[1440,900],[1280,800],[390,844]]){
  const p=await b.newPage({viewport:{width:w,height:h}});
  await p.goto('http://127.0.0.1:4173/blog/institutional-trading-strategies-volatile-forex-markets',{waitUntil:'networkidle'});
  const r=await p.evaluate(()=>{const e=document.querySelector('main.fx-article-premium [class$="__detailsHero"]');if(!e)return null;const r=e.getBoundingClientRect();const cs=getComputedStyle(e,'::before');const ca=getComputedStyle(e,'::after');const t=e.querySelector('[class$="__title"]').getBoundingClientRect();
   return {w:r.width,h:r.height,top:r.top+scrollY,overflow:getComputedStyle(e).overflow,pad:getComputedStyle(e).padding,bgSize:cs.backgroundSize,bgPos:cs.backgroundPosition,op:cs.opacity,mask:cs.maskImage||cs.webkitMaskImage,anim:cs.animationName+' '+cs.animationDuration,origin:cs.transformOrigin,z:cs.zIndex,za:ca.zIndex,aanim:ca.animationName,title:[t.left,t.top-r.top,t.width,t.height],theme:document.querySelector('main').dataset.fxArticleTheme}});
  console.log(w,h,JSON.stringify(r));
  await p.close();
}
await b.close();
