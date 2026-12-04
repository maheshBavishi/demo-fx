import { chromium } from '@playwright/test';
const OUT='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-home/';
const browser=await chromium.launch({channel:'chrome'});
for(const [W,H] of [[360,780],[768,1024]]){
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const page=await ctx.newPage();
  await page.goto('http://127.0.0.1:4173/',{waitUntil:'load'});await page.waitForTimeout(3000);
  await page.tap('button[aria-label="Toggle navigation menu"]');await page.waitForTimeout(900);
  await page.screenshot({path:OUT+`menu-${W}-open.png`});
  const info=await page.evaluate(()=>{const out=[];for(const e of document.querySelectorAll('nav a, nav button, [class*=mobile] a, [class*=Mobile] a, [class*=drawer] a, [class*=Drawer] a')){const b=e.getBoundingClientRect();if(b.width&&b.height)out.push(`${e.className.slice(0,50)} "${e.textContent.trim().slice(0,20)}" ${Math.round(b.left)},${Math.round(b.top)} ${Math.round(b.width)}x${Math.round(b.height)} fs${getComputedStyle(e).fontSize}`);}return {items:out.slice(0,30),bodyOverflow:getComputedStyle(document.body).overflow,htmlOverflow:getComputedStyle(document.documentElement).overflow,sw:document.documentElement.scrollWidth};});
  console.log(W,JSON.stringify(info,null,1));
  // try opening markets submenu
  const mk=await page.$('text=Markets');
  if(mk){try{await mk.tap();await page.waitForTimeout(700);await page.screenshot({path:OUT+`menu-${W}-markets.png`});}catch(e){console.log('mk',e.message.slice(0,100))}}
  await page.tap('button[aria-label="Toggle navigation menu"]').catch(e=>console.log('close fail',e.message.slice(0,150)));
  await page.waitForTimeout(900);
  await page.screenshot({path:OUT+`menu-${W}-closed.png`});
  // step glow + chain card
  const p=await page.evaluate(()=>{
    const q=s=>[...document.querySelectorAll(s)];
    const st=e=>{const cs=getComputedStyle(e),b=e.getBoundingClientRect();return {cls:e.className.toString().slice(0,90),w:Math.round(b.width),h:Math.round(b.height),pad:cs.padding,fs:cs.fontSize,ff:cs.fontFamily.slice(0,30),ls:cs.letterSpacing,tt:cs.textTransform,filter:cs.filter,bg:cs.backgroundImage.slice(0,80)+' '+cs.backgroundColor,br:cs.borderRadius}};
    const cards=q('[class*=oneEcosystem][class*=__card]').filter(e=>/__card(\s|$)/.test(e.className)).map(st);
    const titles=q('[class*=oneEcosystem] h3, .fx-chain-card h3, .fx-chain-copy h3, .fx-chain-copy h2').map(st);
    const tags=q('[class*=cardTag], .fx-chain-copy > span').map(st);
    const glows=q('[class*=stepsToAutomated] *').filter(e=>{const cs=getComputedStyle(e);return cs.borderRadius.includes('50%')||parseFloat(cs.borderRadius)>80}).map(st).slice(0,10);
    const chain=q('.fx-chain-card, .fx-chain-copy').map(st);
    return {cards,titles,tags,glows,chain};
  });
  console.log(W,JSON.stringify(p,null,1));
  await ctx.close();
}
await browser.close();
