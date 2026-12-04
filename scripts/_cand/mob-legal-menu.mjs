import { chromium } from '@playwright/test';
const OUT='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-legal/';
const browser=await chromium.launch({channel:'chrome'});
for(const [W,H,p] of [[360,780,'/terms'],[390,844,'/client-agreement'],[768,1024,'/privacy-policy']]){
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const page=await ctx.newPage();
  await page.goto('http://127.0.0.1:4173'+p,{waitUntil:'load'});await page.waitForTimeout(4000);
  await page.evaluate(()=>window.scrollTo(0,1500));await page.waitForTimeout(800);await page.evaluate(()=>window.scrollTo(0,1300));await page.waitForTimeout(900);
  const all=await page.evaluate(()=>[...document.querySelectorAll('button[class*=hamburgerBtn]')].map(b=>{const r=b.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]}));console.log('hamburgers',JSON.stringify(all));const btn={isVisible:async()=>true,tap:async()=>{const a=await page.evaluate(()=>[...document.querySelectorAll('button[class*=hamburgerBtn]')].map(b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}).find(c=>c[1]>0&&c[1]<innerHeight));console.log('tap at',a);await page.touchscreen.tap(a[0],a[1]);}};
  console.log(W,'btn visible',await btn.isVisible());
  await btn.tap();await page.waitForTimeout(1200);
  await page.screenshot({path:`${OUT}menu-open-${W}.png`});
  const info=await page.evaluate(()=>{const iw=innerWidth;const o={bodyOverflow:getComputedStyle(document.body).overflow,htmlOverflow:getComputedStyle(document.documentElement).overflow,sw:document.documentElement.scrollWidth};
    const dr=[...document.querySelectorAll('[class*=mobile],[class*=Mobile],[class*=drawer],[class*=Drawer]')].filter(e=>{const r=e.getBoundingClientRect();return r.width>100&&r.height>100&&getComputedStyle(e).visibility!=='hidden';}).map(e=>{const r=e.getBoundingClientRect();return e.className.toString().slice(0,80)+` ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} sh${e.scrollHeight} op${getComputedStyle(e).opacity} ovy${getComputedStyle(e).overflowY}`});
    o.drawers=dr.slice(0,6);
    o.links=[...document.querySelectorAll('[class*=mobile] a,[class*=Mobile] a,[class*=mobile] button,[class*=Mobile] button')].filter(e=>e.getBoundingClientRect().height>0).map(e=>{const r=e.getBoundingClientRect();return `${e.textContent.trim().slice(0,20)} ${Math.round(r.width)}x${Math.round(r.height)} @${Math.round(r.top)}`}).slice(0,30);return o;});
  console.log(JSON.stringify(info,null,1));
  // try scroll drawer bottom
  // expand Markets if exists
  const mk=page.locator('[class*=obile] >> text=Markets').first();
  if(await mk.count()&&await mk.isVisible()){await mk.tap();await page.waitForTimeout(900);await page.screenshot({path:`${OUT}menu-markets-${W}.png`});}
  // close
  await btn.tap().catch(async e=>{console.log('btn tap fail',String(e).slice(0,200));});
  await page.waitForTimeout(1000);
  await page.screenshot({path:`${OUT}menu-closed-${W}.png`});
  console.log('after close scrollY',await page.evaluate(()=>scrollY), 'body ov',await page.evaluate(()=>getComputedStyle(document.body).overflow));
  await ctx.close();
}
await browser.close();
