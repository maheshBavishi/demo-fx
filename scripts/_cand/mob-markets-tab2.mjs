import { chromium } from '@playwright/test';
const D='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-markets/';
const b=await chromium.launch({channel:'chrome'});
for (const pg of process.argv.slice(2)) {
const ctx=await b.newContext({viewport:{width:768,height:1024},deviceScaleFactor:1,isMobile:true,hasTouch:true});const p=await ctx.newPage();
await p.goto('http://127.0.0.1:4173/'+pg);await p.waitForTimeout(4000);
const H=await p.evaluate(()=>document.documentElement.scrollHeight);let i=0;
for(let y=0;y<H;y+=1000){await p.evaluate(y=>scrollTo(0,y),y);await p.waitForTimeout(1100);await p.screenshot({path:`${D}${pg}-768-t${String(i++).padStart(2,'0')}.png`});}
await ctx.close();}
await b.close();
