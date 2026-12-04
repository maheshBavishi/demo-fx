import { chromium } from '@playwright/test';
const OUT='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-home/';
const browser=await chromium.launch({channel:'chrome'});
const ctx=await browser.newContext({viewport:{width:360,height:780},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const page=await ctx.newPage();
await page.goto('http://127.0.0.1:4173/',{waitUntil:'load'});await page.waitForTimeout(3000);
await page.tap('button[aria-label="Toggle navigation menu"]');await page.waitForTimeout(3000);
await page.screenshot({path:OUT+'menu-360-open-3s.png'});
const s=await page.evaluate(()=>{const d=document.querySelector('[class*=mobileDrawer]');const out=[];for(const p of ['::before','::after']){const cs=getComputedStyle(d,p);out.push(p+' '+cs.content+' '+cs.background.slice(0,120)+' op'+cs.opacity+' z'+cs.zIndex+' mix'+cs.mixBlendMode);}
 const all=[...d.querySelectorAll('*')].map(e=>getComputedStyle(e)).filter(c=>c.backdropFilter!=='none'||c.mixBlendMode!=='normal').length;
 const an=d.getAnimations({subtree:true}).map(a=>a.animationName||a.transitionProperty);return {out,all,an,dop:getComputedStyle(d).opacity};});
console.log(JSON.stringify(s));
await browser.close();
