import { chromium } from '@playwright/test';
const browser=await chromium.launch({channel:'chrome'});
const ctx=await browser.newContext({viewport:{width:360,height:780},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const page=await ctx.newPage();
await page.goto('http://127.0.0.1:4173/',{waitUntil:'load'});await page.waitForTimeout(3000);
await page.tap('button[aria-label="Toggle navigation menu"]');await page.waitForTimeout(900);
const r=await page.evaluate(()=>{
  const out={};
  for(const [x,y] of [[60,100],[100,260],[150,560]]){out[x+','+y]=document.elementsFromPoint(x,y).slice(0,8).map(e=>{const cs=getComputedStyle(e);return (e.tagName+'.'+e.className.toString().slice(0,50))+' z'+cs.zIndex+' pos'+cs.position+' op'+cs.opacity+' mix'+cs.mixBlendMode;});}
  const h=document.querySelector('header');let n=h,anc=[];while(n){const cs=getComputedStyle(n);anc.push(n.tagName+'.'+n.className.toString().slice(0,40)+' z'+cs.zIndex+' pos'+cs.position+' tr'+cs.transform+' filt'+cs.filter+' op'+cs.opacity+' iso'+cs.isolation+' cont'+cs.contain+' wc'+cs.willChange);n=n.parentElement;}
  out.anc=anc;
  const h1=document.querySelector('h1');n=h1;const a2=[];while(n){const cs=getComputedStyle(n);a2.push(n.tagName+'.'+n.className.toString().slice(0,40)+' z'+cs.zIndex+' pos'+cs.position+' op'+cs.opacity+' tr'+cs.transform.slice(0,20)+' mix'+cs.mixBlendMode);n=n.parentElement;}
  out.h1anc=a2;
  const d=document.querySelector('[class*=mobileDrawer]');out.drawer=getComputedStyle(d).backgroundImage+' | op'+getComputedStyle(d).opacity;
  return out;});
console.log(JSON.stringify(r,null,1));
await browser.close();
