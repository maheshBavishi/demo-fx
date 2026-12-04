import sharp from 'sharp';
const D='C:/Users/Prince/Downloads/FX/hashgraphvc-local/fx-bg/blog/articles/';
const O='C:/Users/Prince/AppData/Local/Temp/claude/4819cdb7b6137ad4/f40113d8-3aeb-45a7-8ca3-259e5006ee83/scratchpad/agents/measure/';
const T=['institutional','liquidity','risk','platforms','metals','automation','candlesticks','macro'];
for(const t of T){
  // grid overlay every 128px
  let lines='';for(let x=0;x<=1536;x+=128)lines+=`<line x1="${x}" y1="0" x2="${x}" y2="1024" stroke="red" stroke-width="2" opacity=".6"/><text x="${x+4}" y="30" fill="red" font-size="28">${x}</text>`;
  for(let y=0;y<=1024;y+=128)lines+=`<line x1="0" y1="${y}" x2="1536" y2="${y}" stroke="cyan" stroke-width="2" opacity=".6"/><text x="4" y="${y-4}" fill="cyan" font-size="28">${y}</text>`;
  const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1024">${lines}</svg>`);
  await sharp(D+t+'-cinematic-v4-1536.webp').composite([{input:svg}]).png().toBuffer().then(b=>sharp(b).resize(1152).jpeg({quality:80}).toFile(O+t+'-grid.jpg'));
}
