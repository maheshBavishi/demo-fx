import { chromium } from '@playwright/test';
import fs from 'fs';
const OUT='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-home/';
const sizes=[[360,780],[390,844],[430,932],[768,1024]];
const browser=await chromium.launch({channel:'chrome'});
const report={};
for(const [W,H] of sizes){
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const page=await ctx.newPage();
  const errs=[];page.on('pageerror',e=>errs.push(String(e)));
  await page.goto('http://127.0.0.1:4173/',{waitUntil:'load',timeout:60000});
  await page.waitForTimeout(4000);
  await page.screenshot({path:OUT+`home-${W}-top.png`});
  // slow scroll and capture viewport shots
  const total=await page.evaluate(()=>document.documentElement.scrollHeight);
  let y=0,i=0;
  const shots=[];
  while(y<total){
    await page.evaluate(v=>window.scrollTo(0,v),y);
    await page.waitForTimeout(700);
    // stuck invisible content in view
    const inv=await page.evaluate(()=>{
      const r=[];const vh=innerHeight;
      for(const el of document.querySelectorAll('h1,h2,h3,h4,p,a,button,img,li,span')){
        const b=el.getBoundingClientRect(); if(b.width<4||b.height<4||b.bottom<0||b.top>vh) continue;
        if(!el.textContent.trim() && el.tagName!=='IMG') continue;
        let op=1,n=el; while(n&&n.nodeType===1){const cs=getComputedStyle(n);op*=parseFloat(cs.opacity);if(cs.visibility==='hidden'||cs.display==='none'){op=0;break;}n=n.parentElement;}
        if(op<0.05) r.push((el.className&&typeof el.className==='string'?el.tagName+'.'+el.className.split(' ').slice(0,2).join('.'):el.tagName)+' "'+el.textContent.trim().slice(0,40)+'"');
      }
      return r.slice(0,15);
    });
    if(i%1===0){const p=OUT+`home-${W}-s${String(i).padStart(2,'0')}.png`;await page.screenshot({path:p});shots.push({p,y,inv});}
    y+=Math.round(H*0.85);i++;
    if(i>40)break;
  }
  const dom=await page.evaluate(()=>{
    const vw=innerWidth;const out={sw:document.documentElement.scrollWidth,vw,bodySW:document.body.scrollWidth};
    const sel=el=>{let s=el.tagName.toLowerCase();if(el.id)s+='#'+el.id;if(typeof el.className==='string'&&el.className.trim())s+='.'+el.className.trim().split(/\s+/).slice(0,3).join('.');return s;};
    const path=el=>{const a=[];let n=el;for(let k=0;k<4&&n&&n!==document.body;k++){a.unshift(sel(n));n=n.parentElement;}return a.join(' > ');};
    const isClippedByAncestor=el=>{let n=el.parentElement;while(n&&n!==document.documentElement){const cs=getComputedStyle(n);if(/(hidden|clip)/.test(cs.overflowX)||/(hidden|clip)/.test(cs.overflow)){const b=n.getBoundingClientRect();if(b.right<=vw+1)return true;}n=n.parentElement;}return false;};
    out.over=[];out.small=[];out.taps=[];out.wide=[];out.textclip=[];
    for(const el of document.querySelectorAll('body *')){
      const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden')continue;
      const b=el.getBoundingClientRect();if(b.width===0||b.height===0)continue;
      if((b.right>vw+1||b.left<-1)&&cs.position!=='fixed'&&!isClippedByAncestor(el)) out.over.push(path(el)+` L${Math.round(b.left)} R${Math.round(b.right)}`);
      if(b.width>vw+1) out.wide.push(path(el)+` w${Math.round(b.width)} clipped=${isClippedByAncestor(el)}`);
      const direct=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>2);
      if(direct&&parseFloat(cs.fontSize)<12&&b.top+scrollY>=0) out.small.push(path(el)+` ${cs.fontSize} "${el.textContent.trim().slice(0,30)}"`);
      if(direct&&(el.scrollWidth>el.clientWidth+2)&&/(hidden|clip)/.test(cs.overflowX)&&cs.textOverflow!=='ellipsis') out.textclip.push(path(el)+` sw${el.scrollWidth} cw${el.clientWidth} "${el.textContent.trim().slice(0,30)}"`);
      if(el.matches('a,button,[role=button],input,select,textarea')&&(b.width<40||b.height<40)) out.taps.push(path(el)+` ${Math.round(b.width)}x${Math.round(b.height)} "${(el.textContent||el.getAttribute('aria-label')||'').trim().slice(0,25)}"`);
    }
    for(const k of ['over','small','taps','wide','textclip']) out[k]=[...new Set(out[k])].slice(0,60);
    out.fixed=[...document.querySelectorAll('body *')].filter(e=>['fixed','sticky'].includes(getComputedStyle(e).position)&&e.getBoundingClientRect().height>0).map(e=>{const b=e.getBoundingClientRect();return sel(e)+` ${getComputedStyle(e).position} t${Math.round(b.top)} h${Math.round(b.height)} w${Math.round(b.width)} z${getComputedStyle(e).zIndex}`;}).slice(0,20);
    return out;
  });
  await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(800);
  await page.screenshot({path:OUT+`home-${W}-full.png`,fullPage:true}).catch(e=>errs.push('full:'+e));
  report[W]={total,dom,shots,errs};
  await ctx.close();
}
fs.writeFileSync(OUT+'report.json',JSON.stringify(report,null,1));
await browser.close();
console.log('done');
