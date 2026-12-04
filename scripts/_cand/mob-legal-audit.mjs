import { chromium } from '@playwright/test';
import fs from 'fs';
const OUT='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-legal/';
const pages=['/client-agreement','/kyc','/kyc-policy','/privacy','/privacy-policy','/refund-policy','/restricted','/restricted-countries','/risk-disclosure','/terms'];
const sizes=[[360,780],[390,844],[430,932],[768,1024]];
const browser=await chromium.launch({channel:'chrome'});
const results={};
async function run([W,H]){
  const ctx=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const page=await ctx.newPage();
  for(const p of pages){
    const key=p+'@'+W;
    try{
      const resp=await page.goto('http://127.0.0.1:4173'+p,{waitUntil:'load',timeout:30000});
      await page.waitForTimeout(4000);
      const finalUrl=page.url();
      const total=await page.evaluate(()=>document.documentElement.scrollHeight);
      for(let y=0;y<total;y+=Math.round(H*0.5)){await page.evaluate(y=>window.scrollTo(0,y),y);await page.waitForTimeout(250);}
      await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await page.waitForTimeout(800);
      const fname=OUT+p.slice(1)+'-'+W+'.png';
      await page.screenshot({path:fname,fullPage:true});
      const dom=await page.evaluate(()=>{
        const iw=innerWidth, ih=innerHeight;
        const sel=e=>{let s=e.tagName.toLowerCase();if(e.id)s+='#'+e.id;if(e.classList.length)s+='.'+[...e.classList].slice(0,3).join('.');return s;};
        const path=e=>{const a=[];let c=e;for(let i=0;i<4&&c&&c!==document.body;i++){a.unshift(sel(c));c=c.parentElement;}return a.join(' > ');};
        const vis=e=>{const cs=getComputedStyle(e);return cs.display!=='none'&&cs.visibility!=='hidden';};
        const over=[],wide=[],small=[],tiny=[],clipped=[],hidden=[];
        for(const e of document.body.querySelectorAll('*')){
          if(!vis(e))continue;const r=e.getBoundingClientRect();if(r.width===0||r.height===0)continue;
          // skip things inside overflow-hidden ancestors? approximate
          if(r.right>iw+1||r.left<-1){ let anc=e.parentElement,clip=false;while(anc&&anc!==document.documentElement){const o=getComputedStyle(anc);if(/hidden|clip|auto|scroll/.test(o.overflowX)){const ar=anc.getBoundingClientRect();if(ar.right<=iw+1&&ar.left>=-1){clip=true;break;}}anc=anc.parentElement;} if(!clip&&getComputedStyle(e).position!=='fixed') over.push(path(e)+` [${Math.round(r.left)},${Math.round(r.right)}]`);}
          const cs=getComputedStyle(e);
          const hasText=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>2);
          if(hasText&&parseFloat(cs.fontSize)<12) small.push(path(e)+' '+cs.fontSize+' "'+e.textContent.trim().slice(0,30)+'"');
          if((e.matches('a,button,input,select,textarea,[role=button],summary'))&&(r.height<40||r.width<40)&&r.width>0) tiny.push(path(e)+` ${Math.round(r.width)}x${Math.round(r.height)} "${(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,25)}"`);
          if(hasText&&(e.scrollWidth>e.clientWidth+2)&&/hidden|clip/.test(cs.overflowX)&&e.clientWidth>0) clipped.push(path(e)+` sw${e.scrollWidth} cw${e.clientWidth}`);
          if(hasText&&parseFloat(cs.opacity)<0.1) hidden.push(path(e)+' op'+cs.opacity);
        }
        // fixed elements
        const fixed=[...document.querySelectorAll('body *')].filter(e=>{const c=getComputedStyle(e);return (c.position==='fixed'||c.position==='sticky')&&vis(e)&&e.getBoundingClientRect().height>0;}).map(e=>{const r=e.getBoundingClientRect();return path(e)+` ${Math.round(r.top)}-${Math.round(r.bottom)} h${Math.round(r.height)} w${Math.round(r.width)}`;});
        return {sw:document.documentElement.scrollWidth,bw:document.body.scrollWidth,iw,h:document.documentElement.scrollHeight,title:document.title,h1:(document.querySelector('h1')||{}).textContent?.trim().slice(0,60),over:over.slice(0,25),overN:over.length,small:small.slice(0,15),smallN:small.length,tiny:tiny.slice(0,30),tinyN:tiny.length,clipped:clipped.slice(0,10),hidden:hidden.slice(0,15),hiddenN:hidden.length,fixed:fixed.slice(0,10)};
      });
      results[key]={status:resp&&resp.status(),finalUrl,...dom,shot:fname};
    }catch(err){results[key]={err:String(err)};}
    console.log('done',key);
  }
  await ctx.close();
}
await Promise.all(sizes.map(run));
fs.writeFileSync(OUT+'results.json',JSON.stringify(results,null,1));
await browser.close();
