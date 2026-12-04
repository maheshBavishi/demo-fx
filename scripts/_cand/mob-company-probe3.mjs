import { chromium } from '@playwright/test';
const b=await chromium.launch({channel:'chrome'});
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p=await ctx.newPage();
await p.goto('http://127.0.0.1:4173/contact',{waitUntil:'load'});await p.waitForTimeout(3000);
console.log(JSON.stringify(await p.evaluate(()=>{
 const o={};o.inputs=[...document.querySelectorAll('main input, main textarea, main select')].map(e=>[e.className.slice(0,70),Math.round(e.getBoundingClientRect().height),getComputedStyle(e).fontSize]);
 o.mails=[...document.querySelectorAll('main *')].filter(e=>e.children.length===0&&/yumeprime/.test(e.textContent)).map(e=>[e.tagName,e.className,e.textContent]);
 return o;})));
await p.locator('button[aria-label="Toggle navigation menu"]').tap();await p.waitForTimeout(800);
console.log(JSON.stringify(await p.evaluate(()=>{const d=document.querySelector('[class*="mobileDrawer"]');return [...d.querySelectorAll('*')].slice(0,4).concat([d]).map(e=>[e.className.toString().slice(0,70),getComputedStyle(e).backgroundColor,getComputedStyle(e).backdropFilter,getComputedStyle(e).backgroundImage.slice(0,80)]);})));
await b.close();
