import { chromium } from '@playwright/test';
const browser=await chromium.launch({channel:'chrome'});
for(const p of ['/terms','/refund-policy'])for(const [W,H] of [[360,780],[430,932]]){
const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const page=await ctx.newPage();
await page.goto('http://127.0.0.1:4173'+p,{waitUntil:'load'});await page.waitForTimeout(4000);
console.log(p,W,JSON.stringify(await page.evaluate(()=>{const q=s=>[...document.querySelectorAll(s)];const r=e=>{const b=e.getBoundingClientRect();return `${e.className.toString().replace(/-module-scss-module__\w+__/g,'__')} ${Math.round(b.left)},${Math.round(b.top+scrollY)} ${Math.round(b.width)}x${Math.round(b.height)}`};
return {cards:q('[class*=floatingCard],[class*=FloatingCard],[class*=heroCard],[class*=badgeCard],[class*=cardLabel]').map(e=>r(e.closest('[class*=Card],[class*=card]')||e)),imgs:q('section img').slice(0,4).map(r),hero:q('section').slice(0,1).map(r),labels:q('[class*=cardLabel]').map(e=>r(e.parentElement.parentElement))};})));
await ctx.close();}
await browser.close();
