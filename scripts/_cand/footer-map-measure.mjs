import { chromium } from '@playwright/test';
const OUT='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/footer-map/';
const pages=['/','/forex/','/company/','/contact/','/blog/','/blog/algorithmic-execution-api-webhooks-retail-traders/','/privacy-policy/'];
const vps=[[1536,864],[1920,1080],[768,1024],[390,844],[360,780]];
const b=await chromium.launch();
for (const [w,h] of vps){
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});
  const p=await ctx.newPage();
  for (const path of (w===1536?pages:['/','/blog/algorithmic-execution-api-webhooks-retail-traders/'])){
    await p.goto('http://127.0.0.1:4173'+path,{waitUntil:'load'}).catch(e=>{});
    await p.waitForTimeout(1500);
    const r=await p.evaluate(()=>{
      const f=document.querySelectorAll('footer');
      const el=document.querySelector('footer[class*="BKh3Zq__footer"]');
      if(!el) return {count:f.length,none:true};
      const cs=getComputedStyle(el), bf=getComputedStyle(el,'::before'), af=getComputedStyle(el,'::after');
      const rc=el.getBoundingClientRect();
      const chain=[];let n=el.parentElement;while(n&&n!==document.documentElement){const c=getComputedStyle(n);chain.push(`${n.tagName.toLowerCase()}${n.id?'#'+n.id:''}.${[...n.classList].join('.').slice(0,60)} pos=${c.position} ov=${c.overflow} bg=${c.backgroundColor} bgi=${c.backgroundImage.slice(0,40)} z=${c.zIndex} iso=${c.isolation} tf=${c.transform}`);n=n.parentElement;}
      return {count:f.length, cls:el.className, w:Math.round(rc.width), h:Math.round(rc.height), top:Math.round(rc.top+scrollY), docH:document.documentElement.scrollHeight,
        bgImg:cs.backgroundImage, bgSize:cs.backgroundSize, bgPos:cs.backgroundPosition, bgColor:cs.backgroundColor, pos:cs.position, ov:cs.overflow, z:cs.zIndex, iso:cs.isolation, pad:cs.padding,
        before:bf.content+' '+bf.backgroundImage.slice(0,40), after:af.content+' '+af.backgroundImage.slice(0,40),
        children:[...el.children].map(c=>c.tagName+'.'+c.className), grand:[...el.firstElementChild.children].map(c=>c.className.replace(/footer-module-scss-module__BKh3Zq__/g,'')),
        chain, attrs:[...el.attributes].map(a=>a.name), anim:el.dataset};
    });
    console.log(w+'x'+h, path, JSON.stringify(r));
    if(path==='/'){ await p.evaluate(()=>document.querySelector('footer').scrollIntoView()); await p.waitForTimeout(800); await p.locator('footer').first().screenshot({path:OUT+`footer-${w}x${h}.png`}).catch(e=>console.log('shot err',e.message)); }
  }
  await ctx.close();
}
await b.close();
