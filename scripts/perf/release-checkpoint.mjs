import fs from 'node:fs';
import path from 'node:path';
import { chromium, webkit } from '@playwright/test';
import { createRequire } from 'node:module';
import { ROUTES } from '../routes.mjs';

const [base, out, mode = 'routes'] = process.argv.slice(2);
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) throw new Error('Select a local production preview');
fs.mkdirSync(out, { recursive: true });
const save = (name, data) => fs.writeFileSync(path.join(out, name + '.json'), JSON.stringify(data, null, 2));
const browser = mode === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const errors = [];
const results = [];
try {
  const widths = mode === 'routes' ? [390,768,1024,1440,1920] : [1440];
  for (const width of widths) {
    const ctx = await browser.newContext({viewport:{width,height:width<768?844:900},deviceScaleFactor:1});
    await ctx.addInitScript(() => {
      window.lab = {lcp:0,cls:0,long:[]};
      for (const type of ['largest-contentful-paint','layout-shift','longtask']) {
        if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
        new PerformanceObserver(list => { for (const e of list.getEntries()) {
          if(type==='largest-contentful-paint') window.lab.lcp=e.startTime;
          if(type==='layout-shift'&&!e.hadRecentInput) window.lab.cls+=e.value;
          if(type==='longtask') window.lab.long.push(Math.round(e.duration));
        }}).observe({type,buffered:true});
      }
    });
    const routes = mode==='metrics' ? ['/','/stock','/indices','/','/stock','/indices','/','/stock','/indices'] : ROUTES;
    for(const route of routes) {
      const page=await ctx.newPage();
      page.on('pageerror',e=>errors.push({route,width,message:e.message}));
      const cdp = mode==='metrics'?await ctx.newCDPSession(page):null;
      if(cdp){await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});}
      try {
        const res=await page.goto(base+route,{waitUntil:'load',timeout:45000});
        await page.waitForTimeout(mode==='metrics'?2200:200);
        const record=await page.evaluate(()=>({
          resolved:location.pathname, title:document.title, heading:[...document.querySelectorAll('h1')].map(e=>e.innerText),
          description:document.querySelector('meta[name="description"]')?.content,canonical:document.querySelector('link[rel="canonical"]')?.href,
          og:document.querySelector('meta[property="og:title"]')?.content,
          overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),
          lab:window.lab, resources:performance.getEntriesByType('resource').map(e=>({url:new URL(e.name).pathname,bytes:e.transferSize})),
          actions:[...new Set([...document.querySelectorAll('main a,main button')].map(e=>(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,90)).filter(Boolean))],
          text:document.querySelector('main')?.innerText
        }));
        const bytes=record.resources.reduce((sum,r)=>sum+r.bytes,0);
        if(mode!=='metrics') delete record.resources;
        if(width!==1440) {delete record.text;delete record.actions;}
        if(mode==='a11y'){
          await page.addScriptTag({path:createRequire(import.meta.url).resolve('axe-core/axe.min.js')});
          record.violations=await page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary})).slice(0,20)})));
        }
        results.push({route,width,status:res.status(),bytes,...record});
      }catch(error){errors.push({route,width,message:String(error)});}
      await page.close();
      save(mode,{browser:browser.version(),mode,results,errors});
    }
    await ctx.close();
  }
}finally{await browser.close();}
console.log(mode,results.length,'route samples;',errors.length,'errors');
