// Contact page hero background v2 (2026-12-01, owner: "contact page background make more better, right now I don't
// like", then "make more better"). Replaces the blue / jade aurora (v1, backup in
// hashgraphvc-local/backup-contact-bg-v1/) with an on-brand picture drawn here as vector art, so every size up to 8K
// is a real render, not an enlargement.
// v2b (after a 3-reviewer design panel): visible light where people look (diagonal beams, lens-flare stars, one hero
// ring with white-hot arcs, floor stage rings), real faceted graphite with a lit seam (Company material), a floor
// that recedes, and clean bays behind the text, the nav and the stats strip. The card backlight itself is CSS
// (.cnt__halo in contact-hero.css), placed by contact-hero.js from the card's real box on every screen size.
// Same file names, sizes and box (1672 x 941) as v1, so the page plumbing (image-set in contact-hero.css,
// fxlyf-bg-ready preloads) is unchanged. Animation layer: hashgraphvc-local/fx-bg/contact/contact-hero.js/.css.
// Usage (from fxlyf-next-source):  node scripts/build-contact-background-v2.mjs [--preview <file.png> [width]]
// The 7680 size takes ~15 min on this PC (large blur filters).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const W = 1672, H = 941;
// the signal source: behind the message form (desktop hero, picture anchored bottom-right, cover)
export const CX = 1235, CY = 410;
const oi = process.argv.indexOf('--only'); // e.g. --only 960,1672 (render just these sizes)
const WIDTHS = oi > 0 ? process.argv[oi + 1].split(',').map(Number) : [960, 1672, 2560, 3344, 5120, 7680];
const out = path.join(root, '..', 'hashgraphvc-local', 'fx-bg', 'contact');
const LIME = '#c5ed51', EMERALD = '#1f9a57', HOT = '#eaffa8', WHITE = '#fbffe8';

function seeded(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rnd = seeded(20261201);
const f = (n) => +n.toFixed(2);

function svg() {
  const p = [];
  const blur = (id, d) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${d}"/></filter>`;
  p.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
  p.push(`<defs>
  ${blur('soft', 1.6)}${blur('b8', 8)}${blur('b14', 14)}${blur('b28', 28)}${blur('b40', 40)}${blur('b60', 60)}
  <linearGradient id="base" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#050607"/><stop offset=".55" stop-color="#080a0b"/><stop offset="1" stop-color="#0a0d0c"/></linearGradient>
  <linearGradient id="facet1" x1="700" y1="0" x2="560" y2="941" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#11171a"/><stop offset=".6" stop-color="#0b0f10"/><stop offset="1" stop-color="#080a0b"/></linearGradient>
  <linearGradient id="facet2" x1="1672" y1="0" x2="900" y2="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#151c1d"/><stop offset="1" stop-color="#0a0d0e"/></linearGradient>
  <linearGradient id="facet3" x1="1672" y1="210" x2="1530" y2="941" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1a2423"/><stop offset="1" stop-color="#0c1110"/></linearGradient>
  <linearGradient id="seam" x1="0" y1="0" x2="0" y2="941" gradientUnits="userSpaceOnUse"><stop offset=".08" stop-color="${LIME}" stop-opacity="0"/><stop offset=".35" stop-color="${LIME}" stop-opacity=".34"/><stop offset=".56" stop-color="${LIME}" stop-opacity=".22"/><stop offset=".74" stop-color="${LIME}" stop-opacity="0"/></linearGradient>
  <radialGradient id="glow" cx="${CX}" cy="${CY}" r="780" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${LIME}" stop-opacity=".22"/><stop offset=".2" stop-color="#3fbf6a" stop-opacity=".18"/>
    <stop offset=".45" stop-color="${EMERALD}" stop-opacity=".10"/><stop offset=".75" stop-color="#0d3b25" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <radialGradient id="low" cx="160" cy="990" r="780" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${EMERALD}" stop-opacity=".2"/><stop offset=".6" stop-color="#0c3020" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <linearGradient id="beamA" x1="742" y1="800" x2="1672" y2="40" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${LIME}" stop-opacity="0"/><stop offset=".12" stop-color="${LIME}" stop-opacity=".85"/><stop offset=".5" stop-color="${HOT}" stop-opacity=".9"/><stop offset=".85" stop-color="${LIME}" stop-opacity=".55"/><stop offset="1" stop-color="${LIME}" stop-opacity="0"/></linearGradient>
  <linearGradient id="haze" x1="1672" y1="0" x2="900" y2="941" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${HOT}" stop-opacity="0"/><stop offset=".14" stop-color="${HOT}" stop-opacity=".22"/><stop offset=".45" stop-color="${LIME}" stop-opacity=".1"/><stop offset=".8" stop-color="${EMERALD}" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
  <linearGradient id="leftfade" x1="0" y1="0" x2="1" y2="0"><stop offset=".43" stop-color="#000"/><stop offset=".56" stop-color="#444"/><stop offset=".72" stop-color="#fff"/></linearGradient>
  <mask id="bay" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#leftfade)"/></mask>
  <radialGradient id="dotfade" cx="${CX}" cy="${CY}" r="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
  <mask id="dots" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#dotfade)"/></mask>
  <pattern id="dot" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r=".9" fill="${LIME}"/></pattern>
  <linearGradient id="floorfade" x1="0" y1="716" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000"/><stop offset=".3" stop-color="#777"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <mask id="floor" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#floorfade)"/></mask>
  <radialGradient id="vig" cx="836" cy="470" r="1150" gradientUnits="userSpaceOnUse"><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
  <linearGradient id="veil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#040505" stop-opacity=".8"/><stop offset=".3" stop-color="#040505" stop-opacity=".5"/><stop offset=".5" stop-color="#040505" stop-opacity="0"/></linearGradient>
  <linearGradient id="topveil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030404" stop-opacity=".72"/><stop offset=".2" stop-color="#030404" stop-opacity="0"/></linearGradient>
  <linearGradient id="botveil" x1="0" y1="0" x2="0" y2="1"><stop offset=".76" stop-color="#040505" stop-opacity="0"/><stop offset=".86" stop-color="#040505" stop-opacity=".42"/><stop offset="1" stop-color="#040505" stop-opacity=".55"/></linearGradient>
</defs>`);
  p.push(`<rect width="${W}" height="${H}" fill="url(#base)"/>`);

  // faceted graphite (Company material): left shadow facets + right lit facets
  p.push(`<polygon points="0,0 520,0 300,941 0,941" fill="#060808"/><polygon points="0,560 440,941 0,941" fill="#0b0f0e"/>`);
  p.push(`<polygon points="700,0 1180,0 880,520 560,941 420,941" fill="url(#facet1)"/>`);
  p.push(`<polygon points="1180,0 1672,0 1672,210 1530,941 560,941 880,520" fill="url(#facet2)" opacity=".95"/>`);
  p.push(`<polygon points="1672,210 1672,941 1530,941" fill="url(#facet3)"/>`);
  // diagonal satin sheen across facet 1
  p.push(`<polygon points="720,0 780,0 470,941 430,941" fill="#fff" opacity=".022" filter="url(#b8)"/>`);
  // the lit seam in the gap column (glows only between the nav and the stats)
  p.push(`<path d="M700 0 L880 520 L560 941" stroke="${EMERALD}" stroke-width="22" opacity=".18" fill="none" filter="url(#b40)"/>`);
  p.push(`<path d="M700 0 L880 520 L560 941" stroke="url(#seam)" stroke-width="1.3" fill="none" filter="url(#soft)"/>`);
  p.push(`<path d="M1672 210 L1530 941" stroke="#fff" stroke-opacity=".06" stroke-width="1"/>`);

  // glows
  p.push(`<rect width="${W}" height="${H}" fill="url(#low)"/><rect width="${W}" height="${H}" fill="url(#glow)"/>`);

  // light beams from the top-right corner (behind the card; they show above it, in the gap and on the floor)
  p.push(`<polygon points="1672,40 1672,220 820,941 640,941" fill="url(#haze)" opacity=".6" filter="url(#b60)"/>`);
  p.push(`<path d="M1672 40 L742 800" stroke="${EMERALD}" stroke-width="30" opacity=".3" filter="url(#b40)"/>`);
  p.push(`<path d="M1672 40 L742 800" stroke="url(#beamA)" stroke-width="1.6" filter="url(#soft)"/>`);
  p.push(`<path d="M1672 520 L1300 941" stroke="${EMERALD}" stroke-width="18" opacity=".18" filter="url(#b28)"/><path d="M1672 520 L1300 941" stroke="${LIME}" stroke-opacity=".45" stroke-width="1.2" filter="url(#soft)"/>`);

  // dot texture inside the glow
  p.push(`<rect width="${W}" height="${H}" fill="url(#dot)" opacity=".14" mask="url(#dots)"/>`);

  // floor: radial lines only (no hatching behind the stats) + floor stage ellipses under the card
  const hz = 716, vx = CX, vy = 330, fl = [];
  for (let i = -16; i <= 16; i++) { const xb = vx + i * 150; const t = (hz - vy) / (H + 80 - vy); fl.push(`M${f(vx + (xb - vx) * t)} ${hz} L${f(xb)} ${H + 80}`); }
  p.push(`<g mask="url(#bay)"><path d="${fl.join(' ')}" stroke="${LIME}" stroke-opacity=".06" stroke-width="1" fill="none" mask="url(#floor)"/></g>`);
  const st = [[380, .3], [560, .18], [760, .09]].map(([rx, o]) => `<ellipse cx="1233" cy="748" rx="${rx}" ry="${f(rx * .15)}" stroke="${LIME}" stroke-opacity="${o}" stroke-width="1.2" fill="none"/>`).join('');
  const front = (rx, o) => `<path d="M${1233 - rx} 748 A${rx} ${f(rx * .15)} 0 0 0 ${1233 + rx} 748" stroke="${HOT}" stroke-opacity="${o}" stroke-width="1.8" fill="none" filter="url(#soft)"/>`;
  p.push(`<g mask="url(#bay)">${st}${front(380, .5)}${front(560, .3)}</g>`);

  // rings: one hero ring (540), quiet companions, a tick ring, three rhythmic white-hot arcs on the hero ring
  const rings = [[372, .16, 1], [452, .2, 1], [540, .6, 2], [640, .16, 1], [752, .1, 1]];
  const rg = rings.map(([r, o, w]) => `<circle cx="${CX}" cy="${CY}" r="${r}" stroke="${LIME}" stroke-opacity="${o}" stroke-width="${w}"/>`);
  rg.push(`<circle cx="${CX}" cy="${CY}" r="412" stroke="${LIME}" stroke-opacity=".14" stroke-width="5" stroke-dasharray="1.2 13.2"/>`);
  const arc = (r, a0, a1) => `M${f(CX + r * Math.cos(a0))} ${f(CY + r * Math.sin(a0))} A${r} ${r} 0 0 1 ${f(CX + r * Math.cos(a1))} ${f(CY + r * Math.sin(a1))}`;
  const arcs = [[2.05, 2.55], [-0.62, -0.3], [0.78, 1.12]];
  p.push(`<g fill="none" mask="url(#bay)">${rg.join('')}</g>`);
  p.push(`<g fill="none" mask="url(#bay)" stroke-linecap="round">${arcs.map(([a, b]) => `<path d="${arc(540, a, b)}" stroke="${HOT}" stroke-opacity=".85" stroke-width="2.4" filter="url(#soft)"/><path d="${arc(540, a, b)}" stroke="${WHITE}" stroke-opacity=".9" stroke-width=".8"/>`).join('')}</g>`);

  // nodes: three hero nodes in the visible gaps + a few quiet ones (none in the nav band or behind the stats)
  const hero = [[812, 548], [1090, 812], [1612, 742]];
  const star = (x, y, s = 1) => `<circle cx="${x}" cy="${y}" r="${20 * s}" fill="${LIME}" opacity=".16" filter="url(#b8)"/><ellipse cx="${x}" cy="${y}" rx="${16 * s}" ry=".8" fill="#f6ffd8" opacity=".7"/><ellipse cx="${x}" cy="${y}" rx=".8" ry="${12 * s}" fill="#f6ffd8" opacity=".7"/><circle cx="${x}" cy="${y}" r="${3.4 * s}" fill="${WHITE}"/>`;
  const nodes = [];
  for (let i = 0, n = 0; i < 60 && n < 14; i++) {
    const r = rings[Math.floor(rnd() * rings.length)][0], a = rnd() * Math.PI * 2;
    const x = CX + r * Math.cos(a), y = CY + r * Math.sin(a);
    if (x < 760 || x > W - 14 || y < 110 || y > H - 14 || (y > 740 && x < 1500)) continue;
    const s = 1.4 + rnd() * 1.6; n++;
    nodes.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 3)}" fill="${LIME}" opacity=".1"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(s)}" fill="${HOT}" opacity="${f(.5 + rnd() * .4)}"/>`);
  }
  p.push(`<g mask="url(#bay)">${nodes.join('')}${hero.map(([x, y]) => star(x, y)).join('')}</g>`);

  // lens-flare stars: where beam A leaves the card (lower-left) and at the beam's corner origin
  p.push(`<circle cx="842" cy="718" r="26" fill="${LIME}" opacity=".2" filter="url(#b8)"/><path d="M806 718 H878 M842 688 V748" stroke="#f2ffd0" stroke-width="1.2" filter="url(#soft)"/><circle cx="842" cy="718" r="4.5" fill="${WHITE}"/>`);
  p.push(`<ellipse cx="1648" cy="60" rx="70" ry="1.3" fill="#f6ffd8" opacity=".7"/><ellipse cx="1648" cy="60" rx="1.3" ry="44" fill="#f6ffd8" opacity=".55"/><circle cx="1648" cy="60" r="7" fill="${WHITE}" filter="url(#soft)"/><circle cx="1648" cy="60" r="34" fill="${LIME}" opacity=".18" filter="url(#b14)"/>`);

  // vignette and readability bays (text, nav, stats strip)
  p.push(`<rect width="${W}" height="${H}" fill="url(#vig)"/><rect width="${W}" height="${H}" fill="url(#veil)"/><rect width="${W}" height="${H}" fill="url(#topveil)"/><rect width="${W}" height="${H}" fill="url(#botveil)"/>`);
  p.push(`</svg>`);
  return p.join('\n');
}

const src = Buffer.from(svg());
const render = (w) => sharp(src, { density: 72 * w / W, limitInputPixels: false }).resize({ width: w, height: Math.round(w * H / W), fit: 'fill' }).removeAlpha();

const pi = process.argv.indexOf('--preview');
if (pi > 0) {
  await render(Number(process.argv[pi + 2] || 1672)).png().toFile(process.argv[pi + 1]);
  console.log('preview written', process.argv[pi + 1]);
} else {
  for (const w of WIDTHS) {
    // render big sizes from vector directly (real 8K); add a hair of noise against banding in the dark gradients
    const { data, info } = await render(w).raw().toBuffer({ resolveWithObject: true });
    const r2 = seeded(w);
    for (let i = 0; i < data.length; i++) { const n = (r2() - .5) * 2.2; data[i] = Math.max(0, Math.min(255, data[i] + n)); }
    const img = () => sharp(data, { raw: info });
    await img().webp({ quality: 90, effort: 6, smartSubsample: true }).toFile(path.join(out, `contact-bg-${w}.webp.tmp`));
    let ok = false;
    for (const o of [{ quality: 70, effort: 4, bitdepth: 10, chromaSubsampling: '4:4:4' }, { quality: 70, effort: 4, chromaSubsampling: '4:4:4' }, { quality: 60, effort: 3, chromaSubsampling: '4:2:0' }]) {
      try { await img().avif(o).toFile(path.join(out, `contact-bg-${w}.avif.tmp`)); ok = true; break; } catch { /* next */ }
    }
    if (!ok) throw new Error('avif ' + w);
    for (const ext of ['webp', 'avif']) fs.renameSync(path.join(out, `contact-bg-${w}.${ext}.tmp`), path.join(out, `contact-bg-${w}.${ext}`));
    console.log('wrote', w);
  }
}
