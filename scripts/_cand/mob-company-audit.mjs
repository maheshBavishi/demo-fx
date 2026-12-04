import { chromium } from '@playwright/test';
import fs from 'fs';
const OUT='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-company/';
const pages=(process.argv[2]||'account-type,introducing-broker,company,contact').split(',').map(s=>'/'+s.split('/').pop());
const sizes=[[360,780],[390,844],[430,932],[768,1024]];
const browser=await chromium.launch({channel:'chrome'});
const results={};
for(const p of pages){for(const [W,H] of sizes){
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const page=await ctx.newPage();
  const errs=[];page.on('pageerror',e=>errs.push(String(e)));
  await page.goto('http://127.0.0.1:4173'+p,{waitUntil:'load',timeout:60000});
  await page.waitForTimeout(4000);
  const tag=p.replace(/\//g,'')+'-'+W;
  // viewport shots while scrolling
  const total=await page.evaluate(()=>document.documentElement.scrollHeight);
  let y=0,i=0;
  while(y<total){await page.evaluate(v=>window.scrollTo(0,v),y);await page.waitForTimeout(700);
    if(i<14) await page.screenshot({path:OUT+tag+'-v'+String(i).padStart(2,'0')+'.png'});
    y+=Math.round(H*0.9);i++;}
  await page.waitForTimeout(800);
  const checks=await page.evaluate(()=>{
    const W=innerWidth,H=innerHeight;const r={};
    r.scrollWidth=document.documentElement.scrollWidth;r.bodySW=document.body.scrollWidth;r.innerWidth=W;
    const sel=e=>{let s=e.tagName.toLowerCase();if(e.id)s+='#'+e.id;if(e.className&&typeof e.className==='string')s+='.'+e.className.trim().split(/\s+/).slice(0,3).join('.');return s;};
    const path=e=>{const a=[];let n=e;for(let k=0;k<4&&n&&n!==document.body;k++){a.unshift(sel(n));n=n.parentElement;}return a.join(' > ');};
    const vis=e=>{const cs=getComputedStyle(e);return cs.display!=='none'&&cs.visibility!=='hidden';};
    const clippedByAncestor=e=>{let n=e.parentElement;while(n&&n!==document.documentElement){const cs=getComputedStyle(n);if(/(hidden|clip)/.test(cs.overflowX)){const rr=n.getBoundingClientRect();if(rr.right<=W+1)return true;}n=n.parentElement;}return false;};
    r.overflow=[];r.tiny=[];r.taps=[];r.invisible=[];r.clippedText=[];
    for(const e of document.body.querySelectorAll('*')){
      if(!vis(e))continue;const b=e.getBoundingClientRect();if(b.width===0||b.height===0)continue;
      const cs=getComputedStyle(e);
      if((b.right>W+1||b.left<-1)&&cs.position!=='fixed'&&!clippedByAncestor(e)) r.overflow.push([path(e),Math.round(b.left),Math.round(b.right),Math.round(b.width)]);
      const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>2);
      if(own){const fs=parseFloat(cs.fontSize);if(fs<12)r.tiny.push([path(e),fs,e.textContent.trim().slice(0,40)]);
        if(e.scrollWidth>e.clientWidth+2&&/(hidden|clip)/.test(cs.overflowX)&&cs.textOverflow!=='ellipsis')r.clippedText.push([path(e),e.scrollWidth,e.clientWidth,e.textContent.trim().slice(0,40)]);
        const op=parseFloat(cs.opacity);let o=1,n=e;while(n){o*=parseFloat(getComputedStyle(n).opacity);n=n.parentElement;}
        if(o<0.05) r.invisible.push([path(e),o.toFixed(2),Math.round(b.top+scrollY),e.textContent.trim().slice(0,40)]);}
      if(e.matches('a,button,input,select,textarea,[role=button]')&&(b.width<40||b.height<40)) r.taps.push([path(e),Math.round(b.width),Math.round(b.height),(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,30)]);
    }
    r.overflow=r.overflow.slice(0,40);r.taps=r.taps.slice(0,60);r.tiny=r.tiny.slice(0,40);r.invisible=r.invisible.slice(0,40);
    r.fixed=[...document.querySelectorAll('*')].filter(e=>{const c=getComputedStyle(e);return (c.position==='fixed'||c.position==='sticky')&&vis(e)&&e.getBoundingClientRect().height>0;}).map(e=>{const b=e.getBoundingClientRect();return [path(e),Math.round(b.top),Math.round(b.height),Math.round(b.width)];}).slice(0,15);
    return r;});
  // full page
  await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(500);
  try{await page.screenshot({path:OUT+tag+'-full.png',fullPage:true});}catch(e){}
  // menu
  let menu={};
  try{
    const btn=await page.$('button[aria-label*="menu" i], .hamburger, [class*="burger"], [class*="menu-toggle"], button[aria-controls]');
    if(btn&&await btn.isVisible()){const bb=await btn.boundingBox();menu.btn=bb;await btn.click();await page.waitForTimeout(900);
      await page.screenshot({path:OUT+tag+'-menu.png'});
      menu.after=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,overflowBody:getComputedStyle(document.body).overflow}));
      // try close
      const close=await page.$('button[aria-label*="close" i], [class*="close"]');
      await page.keyboard.press('Escape');await page.waitForTimeout(400);
      if(btn&&await btn.isVisible())await btn.click({force:true}).catch(()=>{});
      await page.waitForTimeout(900);await page.screenshot({path:OUT+tag+'-menuclosed.png'});
    } else menu.none=true;
  }catch(e){menu.err=String(e).slice(0,200);}
  results[tag]={checks,menu,errs,total};
  console.log(tag,'sw',checks.scrollWidth,'ov',checks.overflow.length,'taps',checks.taps.length,'tiny',checks.tiny.length,'inv',checks.invisible.length,'menu',JSON.stringify(menu).slice(0,120));
  await ctx.close();
}}
fs.writeFileSync(OUT+'results-'+pages.map(p=>p.replace(/\//g,'')).join('_')+'.json',JSON.stringify(results,null,1));
await browser.close();
