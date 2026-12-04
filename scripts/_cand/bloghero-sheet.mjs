import sharp from 'sharp'; import fs from 'fs';
const D='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/bloghero/';
const [label,variant]=process.argv.slice(2);
const fs_=fs.readdirSync(D).filter(f=>f.startsWith(label+'-'+variant+'-f')).sort();
const W=label==='desk'?384:130,H=label==='desk'?216:281;
const tiles=await Promise.all(fs_.map(f=>sharp(D+f).resize(W,H).toBuffer()));
const cols=label==='desk'?4:7, rows=Math.ceil(tiles.length/cols);
await sharp({create:{width:W*cols,height:H*rows,channels:3,background:'#222'}}).composite(tiles.map((b,i)=>({input:b,left:(i%cols)*W,top:Math.floor(i/cols)*H}))).jpeg({quality:70}).toFile(D+`sheet-${label}-${variant}.jpg`);
console.log(fs_.length);
