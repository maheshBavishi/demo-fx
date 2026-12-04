import { chromium } from '@playwright/test';
import fs from 'fs';
const D='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/mob-markets/';
const b=await chromium.launch({channel:'chrome'});const p=await b.newPage({viewport:{width:2400,height:1000}});
for (const key of process.argv.slice(2)) {
  const files=fs.readdirSync(D).filter(f=>f.startsWith(key)).sort();
  for (let s=0;s<files.length;s+=7){
    const chunk=files.slice(s,s+7);
    const html='<body style="margin:0;background:#f0f;display:flex;gap:6px">'+chunk.map(f=>`<div><div style="font:20px sans-serif;color:#fff;background:#000">${f}</div><img src="file:///${D}${f}" style="width:330px"></div>`).join('')+'</body>';
    fs.writeFileSync(D+'_s.html',html);await p.goto('file:///'+D+'_s.html');await p.waitForTimeout(300);
    await p.screenshot({path:`${D}sheet-${key}-${s/7}.png`,fullPage:true});
  }
}
await b.close();
