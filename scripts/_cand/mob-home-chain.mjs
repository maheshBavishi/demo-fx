import { chromium } from '@playwright/test';
const browser=await chromium.launch({channel:'chrome'});
const ctx=await browser.newContext({viewport:{width:360,height:780},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const page=await ctx.newPage();
await page.goto('http://127.0.0.1:4173/',{waitUntil:'load'});await page.waitForTimeout(2500);
const r=await page.evaluate(()=>{
 const st=(e,n)=>{if(!e)return n+': null';const cs=getComputedStyle(e),b=e.getBoundingClientRect();return `${n}: x${Math.round(b.left)} fs${cs.fontSize} fw${cs.fontWeight} ff${cs.fontFamily.slice(0,22)} lh${cs.lineHeight} col${cs.color} pad${cs.padding}`;};
 const ai=document.querySelector('[class*=oneEcosystem][class*=aiT]');const ch=document.querySelector('.fx-chain-copy');
 return [st(ai.querySelector('[class*=cardHeader]'),'aiHeader'),st(ai.querySelector('h3'),'aiH3'),st(ai.querySelector('p'),'aiP'),st(ch,'chainCopy'),st(ch.querySelector('h3,h2'),'chainH'),st(ch.querySelector('p'),'chainP'),st(ch.querySelector('span'),'chainTag'),ch.outerHTML.slice(0,300),
 st(document.querySelector('[class*=hamburgerBtn]'),'ham'), [...document.querySelectorAll('[class*=herobanner] [class*=button__button] button')].map(b=>b.parentElement.className+' '+getComputedStyle(b).height+' '+getComputedStyle(b).padding).join(' || '),
 st(document.querySelector('[class*=footer__socialBtn]'),'social'), st(document.querySelector('[class*=footer__linkItem]'),'flink')];});
console.log(r.join('\n'));
await browser.close();
