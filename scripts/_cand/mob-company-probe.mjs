import { chromium } from '@playwright/test';
const W=+process.argv[2]||390;
const b=await chromium.launch({channel:'chrome'});
const ctx=await b.newContext({viewport:{width:W,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p=await ctx.newPage();
await p.goto('http://127.0.0.1:4173/account-type',{waitUntil:'load'});await p.waitForTimeout(3000);
console.log(JSON.stringify(await p.evaluate(()=>{
  const out=[];
  const t=[...document.querySelectorAll('*')].find(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&/Processing/i.test(n.textContent)));
  let n=t;for(let i=0;i<9&&n;i++){const cs=getComputedStyle(n);const r=n.getBoundingClientRect();out.push([n.tagName,n.className.toString().slice(0,90),Math.round(r.width),n.scrollWidth,n.clientWidth,cs.overflowX,cs.display,cs.gridTemplateColumns||'',cs.minWidth]);n=n.parentElement;}
  return out;}),null,0));
// company h3 and hero
await p.goto('http://127.0.0.1:4173/company',{waitUntil:'load'});await p.waitForTimeout(3000);
console.log(JSON.stringify(await p.evaluate(()=>{
 const q=s=>document.querySelector(s);const o={};
 const h3=q('[class*="stickyWrap"] h3');const cs=getComputedStyle(h3);o.h3=[h3.className,cs.maxWidth,cs.width,cs.fontSize,h3.parentElement.getBoundingClientRect().width,h3.innerHTML.slice(0,120)];
 const hero=q('[class*="companyHero"]');const sec=hero.closest('section')||hero;o.hero=[sec.className,sec.getBoundingClientRect().height];
 for(const s of ['[class*="imgCol"]','[class*="imgCol"] img','[class*="cardBottomRight"]','[class*="buttonAlignment"]']){const e=q(s);if(e){const r=e.getBoundingClientRect();o[s]=[e.className?.toString?.().slice(0,80),Math.round(r.top),Math.round(r.bottom),Math.round(r.left),Math.round(r.right),getComputedStyle(e).marginTop,getComputedStyle(e).paddingTop,getComputedStyle(e).height];}}
 const r=sec.getBoundingClientRect();o.secBottom=r.bottom;o.secOverflow=getComputedStyle(sec).overflow;
 const story=q('[class*="ourStory"] img');if(story){const rr=story.getBoundingClientRect();o.storyImg=[story.className,rr.width,rr.height,story.naturalWidth,story.naturalHeight,getComputedStyle(story).objectFit];}
 return o;}),null,1));
await b.close();
