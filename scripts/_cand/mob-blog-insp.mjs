import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:4173/blog/risk-management-position-sizing-drawdown-control', { waitUntil: 'load' }); await page.waitForTimeout(3000);
console.log(await page.evaluate(() => {
  const m = document.querySelector('[class*="metaInfo"]'); const o = {};
  o.meta = m.outerHTML.slice(0, 900); const cs = getComputedStyle(m); o.metaCss = [cs.display, cs.flexWrap, cs.gap, cs.justifyContent].join('|');
  o.metaKids = [...m.children].map((c) => { const b = c.getBoundingClientRect(); const bf = getComputedStyle(c, '::before'), af = getComputedStyle(c, '::after'); return `${c.className.split('__').pop()} ${Math.round(b.left)},${Math.round(b.top)} w${Math.round(b.width)} before:${bf.content} after:${af.content}`; });
  const hero = document.querySelector('[class*="blogDetails"] img'); 
  o.imgs = [...document.querySelectorAll('img')].filter((i) => /blog|insight|thumb/i.test(i.currentSrc + i.className + i.parentElement.className)).map((i) => { const b = i.getBoundingClientRect(); const c = getComputedStyle(i); return `${i.currentSrc.split('/').slice(-2).join('/')} ${i.naturalWidth}x${i.naturalHeight} box ${Math.round(b.width)}x${Math.round(b.height)} fit:${c.objectFit} pos:${c.objectPosition} parent:${i.parentElement.className.split(' ')[0].split('__').pop()} gp:${i.parentElement.parentElement.className.split(' ')[0].split('__').pop()}`; });
  return JSON.stringify(o, null, 1);
}));
await page.goto('http://127.0.0.1:4173/blog', { waitUntil: 'load' }); await page.waitForTimeout(3000);
console.log(await page.evaluate(() => {
  const r = []; const secs = [...document.querySelectorAll('main section, main > div, section')];
  for (const s of secs) { const b = s.getBoundingClientRect(); const cs = getComputedStyle(s); r.push(`${s.tagName}.${(s.className||'').toString().slice(0, 70)} top${Math.round(b.top + scrollY)} h${Math.round(b.height)} pad ${cs.paddingTop}/${cs.paddingBottom} m ${cs.marginTop}/${cs.marginBottom}`); }
  const card = document.querySelector('article[class*="blogCard"]'); const tw = card.querySelector('[class*="thumbnailWrapper"]'); const img = tw.querySelector('img'); const tb = tw.getBoundingClientRect(), ib = img.getBoundingClientRect();
  r.push(`thumbWrap ${Math.round(tb.width)}x${Math.round(tb.height)} img ${Math.round(ib.width)}x${Math.round(ib.height)} fit ${getComputedStyle(img).objectFit} nat ${img.naturalWidth}x${img.naturalHeight} src ${img.currentSrc.split('/').pop()}`);
  const imgs = [...document.querySelectorAll('img')].map(i=>i.currentSrc.split('/').pop()).filter(s=>/risk|dash|lap/i.test(s)); r.push('riskimgs '+imgs.join(','));
  return r.join('\n');
}));
await b.close();
