import { chromium } from '@playwright/test';
const b=await chromium.launch({channel:'chrome'});
const ctx=await b.newContext({viewport:{width:360,height:800},deviceScaleFactor:2,isMobile:true,hasTouch:true});const p=await ctx.newPage();
await p.goto('http://127.0.0.1:4173/crypto');await p.waitForTimeout(3000);
console.log(await p.evaluate(()=>{
 const o={};
 o.table=document.querySelector('table').className+' | wrap: '+document.querySelector('table').parentElement.className+' | rows: '+document.querySelector('table tbody tr')?.outerHTML.slice(0,500);
 const lt=[...document.querySelectorAll('[class*=liveTag]')].map(e=>[e.className,e.parentElement.className,e.parentElement.parentElement.className,e.parentElement.parentElement.outerHTML.slice(0,600)]);o.lt=lt;
 o.ham=[document.querySelector('[class*=hamburgerBtn]').className, getComputedStyle(document.querySelector('[class*=hamburgerBtn]')).width];
 o.ov=document.querySelector('[class*=highlightText]')?.className;
 o.heroBtns=[...document.querySelectorAll('section button')].slice(0,3).map(e=>[e.className,e.parentElement.className,getComputedStyle(e).height,getComputedStyle(e).padding]);
 o.tabs=[...document.querySelectorAll('[class*=bestPlatforms__tab],[class*=stepBtn]')].slice(0,1).map(e=>[e.className,getComputedStyle(e).height,getComputedStyle(e).padding]);
 return JSON.stringify(o,null,1);}));
await p.click('[class*=hamburgerBtn]');await p.waitForTimeout(900);
console.log(await p.evaluate(()=>{const d=document.querySelector('[class*=mobileDrawer]');return [...d.querySelectorAll('*')].slice(0,4).map(e=>{const cs=getComputedStyle(e);return [e.className,cs.backgroundColor,cs.backgroundImage.slice(0,80),cs.backdropFilter,cs.opacity]}).concat([[d.className, getComputedStyle(d).opacity]]).map(x=>x.join(' | ')).join('\n')}));
await b.close();
