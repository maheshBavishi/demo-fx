import { chromium } from '@playwright/test';
const browser=await chromium.launch({channel:'chrome'});
for(const [W,H] of [[390,844]]){
const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const page=await ctx.newPage();
await page.goto('http://127.0.0.1:4173/client-agreement',{waitUntil:'load'});await page.waitForTimeout(3500);
await page.evaluate(()=>scrollTo(0,1500));await page.waitForTimeout(600);await page.evaluate(()=>scrollTo(0,1300));await page.waitForTimeout(900);
const a=await page.evaluate(()=>{const r=document.querySelector('button[class*=hamburgerBtn]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]});
await page.touchscreen.tap(a[0],a[1]);await page.waitForTimeout(1200);
await page.waitForTimeout(2500);await page.screenshot({path:'C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-legal/drawer-late-'+W+'.png'});console.log(W,JSON.stringify(await page.evaluate(()=>{const d=document.querySelector('[class*=mobileDrawer]');const cs=getComputedStyle(d);const out={bg:cs.backgroundColor,bgi:cs.backgroundImage.slice(0,200),bf:cs.backdropFilter,wbf:cs.webkitBackdropFilter,cls:d.className};
const items=[...d.querySelectorAll('a,button')].slice(0,3).map(e=>{const c=getComputedStyle(e);return e.textContent.trim().slice(0,15)+' fs'+c.fontSize});out.items=items;let p=d,ops=[];while(p){const c=getComputedStyle(p);if(c.opacity!=='1'||c.filter!=='none'||c.mixBlendMode!=='normal')ops.push((p.className||p.tagName).toString().slice(0,50)+' op'+c.opacity+' f'+c.filter+' mb'+c.mixBlendMode);p=p.parentElement;}out.ops=ops;out.anims=d.getAnimations({subtree:true}).map(a=>a.animationName||a.transitionProperty).slice(0,10);
// overlay backdrop?
out.stack=document.elementsFromPoint(150,260).slice(0,8).map(e=>{const c=getComputedStyle(e);return (e.className||e.tagName).toString().slice(0,55)+' z'+c.zIndex+' pos'+c.position+' bg'+c.backgroundColor+' op'+c.opacity});const pb=getComputedStyle(d,'::before'),pa=getComputedStyle(d,'::after');out.before=pb.content+' '+pb.background.slice(0,150)+' op'+pb.opacity+' z'+pb.zIndex;out.after=pa.content+' '+pa.background.slice(0,150)+' op'+pa.opacity;out.mask=getComputedStyle(d).maskImage+' clip'+getComputedStyle(d).clipPath+' bclip'+getComputedStyle(d).backgroundClip;out.overlay=[...document.querySelectorAll('[class*=verlay],[class*=ackdrop]')].map(e=>{const c=getComputedStyle(e);const r=e.getBoundingClientRect();return e.className.toString().slice(0,60)+' '+c.backgroundColor+' '+Math.round(r.width)+'x'+Math.round(r.height)+' op'+c.opacity+' '+c.display});return out;})));
await ctx.close();}
await browser.close();
