import { chromium } from '@playwright/test';
const b=await chromium.launch({channel:'chrome'});
for (const [pg,W] of [['forex',360],['forex',430],['metals',360],['crypto',360],['forex',768]]) {
const ctx=await b.newContext({viewport:{width:W,height:800},deviceScaleFactor:2,isMobile:true,hasTouch:true});const p=await ctx.newPage();
await p.goto('http://127.0.0.1:4173/'+pg);await p.waitForTimeout(3000);
const r=await p.evaluate(()=>{
 const out={};
 const t=document.querySelector('table'); if(t){ let w=t.parentElement; const chain=[]; for(let i=0;i<4&&w;i++,w=w.parentElement){const cs=getComputedStyle(w);chain.push([w.tagName+'.'+w.className.slice(0,90),w.scrollWidth,w.clientWidth,cs.overflowX]);} out.table=[t.className,t.scrollWidth,t.getBoundingClientRect().width,[...t.querySelectorAll('th')].map(th=>th.textContent.trim()+':'+Math.round(th.getBoundingClientRect().left)+'-'+Math.round(th.getBoundingClientRect().right)),chain, getComputedStyle(t).minWidth]; }
 const h=document.querySelector('[class*=overviewHeading]'); if(h){out.ov=[h.className,h.innerHTML.slice(0,400),[...h.children].map(c=>c.tagName+'.'+c.className+' disp='+getComputedStyle(c).display)];}
 const card=document.querySelector('[class*=cardTitle]'); if(card){const c=card.closest('[class*=Card],[class*=card]')||card.parentElement.parentElement; out.card=[c.className, Math.round(c.getBoundingClientRect().width), c.outerHTML.slice(0,700)]; const lt=document.querySelector('[class*=liveTag]'); out.lt=[lt.className,getComputedStyle(lt).whiteSpace,lt.getBoundingClientRect().height]; }
 const ham=document.querySelector('[class*=hamburgerBtn]'); out.ham=ham.className;
 const dep=[...document.querySelectorAll('*')].find(e=>e.children.length<3&&/^Live Continuous Market Depth/.test(e.textContent.trim())&&e.textContent.length<70); if(dep){out.dep=[dep.tagName+'.'+dep.className, dep.parentElement.className, Math.round(dep.getBoundingClientRect().height), getComputedStyle(dep).whiteSpace, dep.parentElement.outerHTML.slice(0,400)];}
 return out;});
console.log('=====',pg,W,JSON.stringify(r,null,0).replace(/-module-scss-module__[A-Za-z0-9_-]+?__/g,'__X__'));
// menu panel
const btn=await p.$('[class*=hamburgerBtn]'); await btn.click(); await p.waitForTimeout(900);
const m=await p.evaluate(()=>{const els=[...document.querySelectorAll('header *, nav, [class*=mobile i], [class*=drawer i]')].filter(e=>{const b=e.getBoundingClientRect();return b.height>300&&b.width>200;});return els.slice(0,5).map(e=>{const cs=getComputedStyle(e);const b=e.getBoundingClientRect();return [e.tagName+'.'+e.className.slice(0,100),Math.round(b.left),Math.round(b.right),Math.round(b.top),Math.round(b.height),cs.backgroundColor,cs.backdropFilter, cs.position];});});
console.log(' MENU', JSON.stringify(m).replace(/-module-scss-module__[A-Za-z0-9_-]+?__/g,'__X__'));
// scroll page while menu open
await p.mouse.wheel(0,600); await p.waitForTimeout(500); console.log(' scrollY after wheel with menu open', await p.evaluate(()=>scrollY));
await ctx.close();}
await b.close();
