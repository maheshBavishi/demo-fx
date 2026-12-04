import { chromium } from '@playwright/test';
const OUT='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-legal/';
const [p,W,H]=['/'+process.argv[2],+process.argv[3],+process.argv[4]];
const sliceH=+(process.argv[5]||2400);
const browser=await chromium.launch({channel:'chrome'});
const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const page=await ctx.newPage();
await page.goto('http://127.0.0.1:4173'+p,{waitUntil:'load'});await page.waitForTimeout(4000);
const total=await page.evaluate(()=>document.documentElement.scrollHeight);
for(let y=0;y<total;y+=Math.round(H*0.5)){await page.evaluate(y=>window.scrollTo(0,y),y);await page.waitForTimeout(200);}
await page.waitForTimeout(600);
const info=await page.evaluate(()=>{const o=[];document.querySelectorAll('[class*=visionSection] h2,[class*=visionSection] p').forEach(e=>{const r=e.getBoundingClientRect();o.push({t:e.textContent.slice(0,50),top:r.top+scrollY,op:getComputedStyle(e).opacity,cls:e.className})});
 const secs=[...document.querySelectorAll('main > *, main section, footer')].slice(0,40).map(e=>{const r=e.getBoundingClientRect();return (e.className||e.tagName).toString().slice(0,60)+' @'+Math.round(r.top+scrollY)+' h'+Math.round(r.height)});return {o,secs};});
console.log(JSON.stringify(info,null,1));
const name=p.slice(1);
for(let y=0,i=0;y<total;y+=sliceH,i++){
  await page.screenshot({path:`${OUT}sl-${name}-${W}-${i}.png`,fullPage:true,scale:'css',clip:{x:0,y,width:W,height:Math.min(sliceH,total-y)}});
}
console.log('total',total,'slices',Math.ceil(total/sliceH));
await browser.close();
