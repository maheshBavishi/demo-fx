import { chromium } from '@playwright/test';
const OUT='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-home/';
const browser=await chromium.launch({channel:'chrome'});
for(const [W,H] of [[390,844],[768,1024]]){
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const page=await ctx.newPage();
  await page.goto('http://127.0.0.1:4173/',{waitUntil:'load'});
  for(const t of [2000,4000,8000,14000]){
    await page.waitForTimeout(t===2000?2000:t-[2000,4000,8000,14000][[2000,4000,8000,14000].indexOf(t)-1]);
    const st=await page.evaluate(()=>{
      const fl=document.querySelector('.fx-flayer');const fs=document.querySelector('.fx-fstage');
      const ifr=document.querySelector('.fx-flayer iframe, .fx-fstage iframe');
      const r=e=>e?(()=>{const b=e.getBoundingClientRect();const cs=getComputedStyle(e);return {cls:e.className,x:Math.round(b.left),y:Math.round(b.top),w:Math.round(b.width),h:Math.round(b.height),op:cs.opacity,vis:cs.visibility,disp:cs.display,tr:cs.transform.slice(0,60)}})():null;
      const h1=document.querySelector('h1');
      let op=1,n=h1;while(n&&n.nodeType===1){op*=+getComputedStyle(n).opacity;n=n.parentElement;}
      return {html:document.documentElement.className.slice(0,200),body:document.body.className.slice(0,200),fl:r(fl),fs:r(fs),ifr:ifr?{...r(ifr),src:ifr.src.slice(-80)}:null,h1op:op,hdr:r(document.querySelector('header'))};
    });
    console.log(W,t,JSON.stringify(st));
  }
  await page.screenshot({path:OUT+`probe-${W}-14s.png`});
  await ctx.close();
}
await browser.close();
