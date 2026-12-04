import sharp from 'sharp';
for (const f of ['contact-premium-v4-1672.webp', 'contact-premium-v4-portrait-941.webp']) {
  const { data, info } = await sharp('../hashgraphvc-local/fx-bg/contact/' + f).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info; const lime = [], bright = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 3, r = data[i], g = data[i + 1], b = data[i + 2];
    if (g > 55 && g > r * 1.12 && g > b * 1.7 && g - b > 30) lime.push([x, y, g]);
    if (r > 200 && g > 200 && b > 190) bright.push([x, y]); }
  // lime: per 20px x-column, mean y (split into clusters by y gaps)
  const cols = {}; for (const [x, y] of lime) { const k = Math.floor(x / 20) * 20; (cols[k] ||= []).push(y); }
  const out = Object.keys(cols).map(Number).sort((a, b) => a - b).map((k) => { const ys = cols[k].sort((a, b) => a - b); const groups = []; let g = [ys[0]];
    for (let i = 1; i < ys.length; i++) { if (ys[i] - ys[i - 1] > 25) { groups.push(g); g = []; } g.push(ys[i]); } groups.push(g);
    return k + ':' + groups.filter((q) => q.length > 2).map((q) => Math.round(q.reduce((a, b) => a + b, 0) / q.length) + '(' + q.length + ')').join('/'); });
  const bc = {}; for (const [x, y] of bright) { const k = Math.floor(x / 40) * 40 + ',' + Math.floor(y / 40) * 40; bc[k] = (bc[k] || 0) + 1; }
  console.log('==', f, w + 'x' + h, 'lime px', lime.length); console.log(out.join('  '));
  console.log('bright cells', Object.entries(bc).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => k + ':' + n).join('  '));
}
