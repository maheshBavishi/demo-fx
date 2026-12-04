import { chromium } from '@playwright/test';
const b=await chromium.launch({channel:'chrome'});
for (const W of [360,768]){
const ctx=await b.newContext({viewport:{width:W,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const p=await ctx.newPage();
await p.goto('http://127.0.0.1:4173/account-type',{waitUntil:'load'});await p.waitForTimeout(2500);
console.log(W,JSON.stringify(await p.evaluate(()=>{const t=document.querySelector('[class*="flexibleFunding"][class*="__table"]');
 return {ths:[...t.querySelectorAll('th')].map(e=>[e.textContent.trim(),Math.round(e.getBoundingClientRect().width)]),row:[...t.querySelectorAll('tbody tr:first-child td')].map(e=>e.className+':'+e.textContent.trim().slice(0,40)),wrap:t.parentElement.clientWidth,sw:t.parentElement.scrollWidth,
 pill:[...t.querySelectorAll('tbody tr td:last-child *')].map(e=>e.className).slice(0,3)}})));
await ctx.close();}
await b.close();
