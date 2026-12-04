import { chromium } from '@playwright/test';
const OUT='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-company/';
const b=await chromium.launch({channel:'chrome'});
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p=await ctx.newPage();
await p.goto('http://127.0.0.1:4173/company',{waitUntil:'load'});await p.waitForTimeout(3000);
const btn=p.locator('button[aria-label="Toggle navigation menu"]');
await btn.tap();await p.waitForTimeout(900);
const info=await p.evaluate(()=>{const out=[];for(const e of document.querySelectorAll('header *, nav, [class*="mobile"], [class*="drawer"], [class*="Menu"]')){const cs=getComputedStyle(e);const r=e.getBoundingClientRect();if(r.width>250&&r.height>250&&cs.display!=='none'&&cs.visibility!=='hidden')out.push([e.tagName,e.className.toString().slice(0,80),Math.round(r.top),Math.round(r.height),cs.backgroundColor,cs.backdropFilter,cs.opacity,cs.position]);}
 return {out:out.slice(0,10),bodyOv:getComputedStyle(document.body).overflow,htmlOv:getComputedStyle(document.documentElement).overflow,expanded:document.querySelector('button[aria-label="Toggle navigation menu"]').getAttribute('aria-expanded')};});
console.log(JSON.stringify(info,null,1));
// scroll page while open
await p.mouse.wheel(0,400);await p.waitForTimeout(500);console.log('scrollY while open',await p.evaluate(()=>scrollY));
await btn.tap();await p.waitForTimeout(900);
await p.screenshot({path:OUT+'company-390-menu-closed-tap.png'});
console.log('after close expanded',await btn.getAttribute('aria-expanded'));
// open and tap Markets accordion
await p.evaluate(()=>scrollTo(0,0));await btn.tap();await p.waitForTimeout(800);
await p.getByText('MARKETS',{exact:false}).first().tap().catch(e=>console.log('mk',e.message.slice(0,80)));await p.waitForTimeout(800);
await p.screenshot({path:OUT+'company-390-menu-markets.png'});
await b.close();
