import { chromium } from '@playwright/test';
import sharp from 'sharp';
const OUT='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-legal/';
const jobs=process.argv.slice(2).map(s=>{const [p,W,H]=s.split(':');return ['/'+p,+W,+H]});
const browser=await chromium.launch({channel:'chrome'});
await Promise.all(jobs.map(async([p,W,H])=>{
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const page=await ctx.newPage();
  await page.goto('http://127.0.0.1:4173'+p,{waitUntil:'load'});await page.waitForTimeout(4000);
  const total=await page.evaluate(()=>document.documentElement.scrollHeight);
  const bufs=[];const stuck=[];
  for(let y=0;y<total;y+=H){
    await page.evaluate(y=>window.scrollTo(0,y),y);await page.waitForTimeout(1300);
    bufs.push(await page.screenshot({scale:'css'}));
    const s=await page.evaluate(()=>{const o=[];for(const e of document.querySelectorAll('main *, section *')){const r=e.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight||r.width==0)continue;if([...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>2)&&parseFloat(getComputedStyle(e).opacity)<0.2){o.push(e.tagName+'.'+e.className.toString().slice(0,60)+' op'+getComputedStyle(e).opacity+' "'+e.textContent.trim().slice(0,30)+'"');}}return o;});
    if(s.length)stuck.push({y,s:s.slice(0,5)});
  }
  const cols=6;const name=p.slice(1);
  for(let i=0,k=0;i<bufs.length;i+=cols,k++){
    const set=bufs.slice(i,i+cols);
    await sharp({create:{width:(W+8)*set.length,height:H,channels:3,background:'#ff00ff'}}).composite(set.map((b,j)=>({input:b,left:j*(W+8),top:0}))).png().toFile(`${OUT}fr-${name}-${W}-${k}.png`);
  }
  console.log(p,W,'frames',bufs.length,'stuck',JSON.stringify(stuck));
  await ctx.close();
}));
await browser.close();
