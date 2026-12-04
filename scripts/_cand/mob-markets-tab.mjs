import { chromium } from '@playwright/test';
import fs from 'fs';
const D='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-markets/';
const b=await chromium.launch({channel:'chrome'});
const p=await b.newPage({viewport:{width:2400,height:1000}});
for (const pg of ['crypto','forex']) {
  const html='<body style="margin:0;background:#f0f;display:flex;gap:6px;align-items:flex-start">'+[0,1,2,3,4,5].map(i=>`<div style="width:390px;height:1020px;overflow:hidden;position:relative"><img src="file:///${D}${pg}-768-full.png" style="width:390px;position:absolute;top:-${i*1020}px"></div>`).join('')+'</body>';
  fs.writeFileSync(D+'_t.html',html); await p.goto('file:///'+D+'_t.html'); await p.waitForTimeout(500); await p.screenshot({path:`${D}sheet-${pg}-768-0.png`});
  const html2=html.replace(/top:-(\d+)px/g,(m,n)=>`top:-${+n+6120}px`); fs.writeFileSync(D+'_t.html',html2); await p.goto('file:///'+D+'_t.html'); await p.waitForTimeout(500); await p.screenshot({path:`${D}sheet-${pg}-768-1.png`});
}
await b.close();
