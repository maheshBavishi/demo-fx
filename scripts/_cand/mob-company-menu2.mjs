import { chromium } from '@playwright/test';
const OUT='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-company/';
const b=await chromium.launch({channel:'chrome'});
for (const path of ['/company','/contact']){
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p=await ctx.newPage();
await p.goto('http://127.0.0.1:4173'+path,{waitUntil:'load'});await p.waitForTimeout(3000);
const btn=p.locator('button[aria-label="Toggle navigation menu"]');
const st=async l=>console.log(path,l,await btn.getAttribute('aria-expanded'),await p.evaluate(()=>{const d=document.querySelector('[class*="mobileDrawer"]');if(!d)return ["none",scrollY];const r=d.getBoundingClientRect();const cs=getComputedStyle(d);return [Math.round(r.top),Math.round(r.height),cs.opacity,cs.visibility,cs.transform.slice(0,30),cs.pointerEvents,d.className.split(' ').map(c=>c.split('__').pop()).join(','),scrollY]}));
await st('init');
await btn.tap();await p.waitForTimeout(900);await st('open');
await btn.tap();await p.waitForTimeout(900);await st('afterX');
await p.screenshot({path:OUT+path.slice(1)+'-390-menu-x.png'});
await btn.tap();await p.waitForTimeout(900);await st('reopen');
await p.locator('[class*="mobileDrawer"] a',{hasText:/company/i}).first().tap().catch(e=>console.log('link fail',e.message.slice(0,60)));await p.waitForTimeout(1500);await st('afterLink '+p.url());
await ctx.close();}
await b.close();
