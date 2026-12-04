// Crop horizontal bands out of a full-page screenshot. Usage: node crop.mjs <in.png> <outPrefix> top:height,top:height,...
import sharp from 'sharp';
const [file, prefix, bands] = process.argv.slice(2);
const m = await sharp(file).metadata();
console.log('height', m.height);
let i = 0;
for (const b of bands.split(',')) {
  const [top, h] = b.split(':').map(Number); i++;
  if (top >= m.height) continue;
  await sharp(file).extract({ left: 0, top, width: m.width, height: Math.min(h, m.height - top) }).resize({ width: Math.min(1100, m.width) }).toFile(`${prefix}${i}.png`);
}
