// Contact page hero background v3 (2026-12-02, owner: "check all pages' backgrounds and set up that type of background
// on the contact page"). Made by an agent workflow: a style analysis of all 12 page heroes, three designers (swoosh,
// stream, chamber) tested on the real page, three judges; "chamber" won on family resemblance and was finished with
// the judges' fixes. A dark graphite room with honed stone slabs, lime / emerald light leaking through five uneven
// slits behind the message card (Metals light bars, Company stone), a warm key light with god-rays from the top right
// (Account Types / Partners), a wet reflective floor, a satin lime ribbon on the floor line, soft bokeh and dust.
// The card backlight is CSS (.cnt__halo). Same file names as v1/v2 (contact-bg-{960..7680}.{avif,webp}) in
// hashgraphvc-local/fx-bg/contact/. Usage (from fxlyf-next-source):
//   node scripts/build-contact-background-v3.mjs [--preview <file.png> [width]] [--only 960,1672]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const W = 1672, H = 941;
const LIME = '#c5ed51', EMERALD = '#1f9a57', HOT = '#e4ff8a', WHITE = '#fbffe8', DEEP = '#2f4a12';
const HZ = 708; // floor horizon (just under the card's bottom edge, 700)

function seeded(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rnd = seeded(20261202);
const f = (n) => +n.toFixed(2);

// ribbon: two cubics, low along the floor under the stats labels, then rising past the card's right edge
const SEGS = [[[540, 952], [860, 905], [1210, 935], [1420, 830]], [[1420, 830], [1545, 768], [1610, 690], [1705, 596]]];
const cub = (P, t) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [k.reduce((a, c, i) => a + c * P[i][0], 0), k.reduce((a, c, i) => a + c * P[i][1], 0)]; };
const bez = (t) => (t < .62 ? cub(SEGS[0], t / .62) : cub(SEGS[1], (t - .62) / .38));
const RIB = `M${SEGS[0][0].join(' ')} C${SEGS[0].slice(1).flat().join(' ')} C${SEGS[1].slice(1).flat().join(' ')}`;
const RB = [SEGS[0][0], null, null, SEGS[1][3]];
// a ribbon band: n strands offset perpendicular, with a slow twist so the band narrows and widens
function strand(off, twist) {
  const pts = [];
  for (let i = 0; i <= 160; i++) { const t = i / 160, [x, y] = bez(t), [x2, y2] = bez(Math.min(1, t + .004)), [x0, y0] = bez(Math.max(0, t - .004));
    let nx = -(y2 - y0), ny = x2 - x0; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const o = off * (0.35 + 0.65 * Math.abs(Math.cos(t * Math.PI * 1.6 + twist))) * (0.4 + t);
    pts.push(`${f(x + nx * o)},${f(y + ny * o)}`); }
  return 'M' + pts.join(' L');
}

// light slits between slabs: [x, width scale, brightness]
const SLITS = [[838, .55, .4], [1046, .9, .62], [1318, .7, .5], [1612, 1.35, 1], [1656, .6, .7]];

export function svg() {
  const p = [];
  const blur = (id, d) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${d}"/></filter>`;
  p.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
  p.push(`<defs>
  ${blur('s1', 1.2)}${blur('s3', 3)}${blur('b8', 8)}${blur('b14', 14)}${blur('b24', 24)}${blur('b40', 40)}${blur('b70', 70)}${blur('b110', 110)}
  <filter id="refl" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="5 22"/></filter>
  <filter id="reflw" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="14 40"/></filter>
  <!-- stone relief: lit noise, split into highlight (greenish) and shadow (black) alpha layers -->
  <filter id="stoneHi" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.028 0.006" numOctaves="3" seed="11" result="n"/>
    <feDiffuseLighting in="n" surfaceScale="8" kernelUnitLength="1" diffuseConstant="1.1" lighting-color="#ffffff" result="l"><feDistantLight azimuth="-55" elevation="34"/></feDiffuseLighting>
    <feColorMatrix in="l" type="matrix" values="0 0 0 0 .72  0 0 0 0 .82  0 0 0 0 .70  3.2 0 0 0 -2.25"/>
  </filter>
  <filter id="stoneLo" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.028 0.006" numOctaves="3" seed="11" result="n"/>
    <feDiffuseLighting in="n" surfaceScale="8" kernelUnitLength="1" diffuseConstant="1.1" lighting-color="#ffffff" result="l"><feDistantLight azimuth="-55" elevation="34"/></feDiffuseLighting>
    <feColorMatrix in="l" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.6 0 0 0 1.3"/>
  </filter>
  <!-- brushed grain for the text side -->
  <filter id="brush" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.0025 0.55" numOctaves="2" seed="5"/>
    <feColorMatrix type="matrix" values="0 0 0 0 .6  0 0 0 0 .7  0 0 0 0 .62  1.6 0 0 0 -.78"/>
  </filter>
  <!-- wet-floor streaks: vertical noise used as a mask for the reflections -->
  <filter id="streak" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.035 0.0018" numOctaves="3" seed="3"/>
    <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.2 0 0 0 -.55"/>
  </filter>
  <linearGradient id="base" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#050706"/><stop offset=".45" stop-color="#070908"/><stop offset=".75" stop-color="#0a0e0b"/><stop offset="1" stop-color="#0c110d"/></linearGradient>
  <linearGradient id="slabA" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0b0f0d"/><stop offset=".55" stop-color="#101612"/><stop offset="1" stop-color="#0b100d"/></linearGradient>
  <linearGradient id="slabB" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0d1310"/><stop offset=".5" stop-color="#141c16"/><stop offset="1" stop-color="#0c120e"/></linearGradient>
  <linearGradient id="slabC" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#080b0a"/><stop offset="1" stop-color="#0a0e0c"/></linearGradient>
  <linearGradient id="slit" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${LIME}" stop-opacity="0"/><stop offset=".2" stop-color="${LIME}" stop-opacity="0"/><stop offset=".34" stop-color="${LIME}" stop-opacity=".6"/><stop offset=".5" stop-color="${HOT}" stop-opacity="1"/>
    <stop offset=".75" stop-color="${LIME}" stop-opacity=".75"/><stop offset="1" stop-color="${LIME}" stop-opacity=".5"/></linearGradient>
  <linearGradient id="slitG" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${EMERALD}" stop-opacity="0"/><stop offset=".2" stop-color="${EMERALD}" stop-opacity=".08"/><stop offset=".5" stop-color="#3fbf6a" stop-opacity="1"/>
    <stop offset="1" stop-color="${EMERALD}" stop-opacity=".55"/></linearGradient>
  <linearGradient id="rim" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${LIME}" stop-opacity="0"/><stop offset=".3" stop-color="${LIME}" stop-opacity=".5"/><stop offset=".7" stop-color="${LIME}" stop-opacity=".25"/><stop offset="1" stop-color="${LIME}" stop-opacity="0"/></linearGradient>
  <radialGradient id="halo" cx="1240" cy="330" r="560" gradientTransform="translate(1240 330) scale(1 .72) translate(-1240 -330)" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${LIME}" stop-opacity=".1"/><stop offset=".42" stop-color="${LIME}" stop-opacity=".16"/><stop offset=".62" stop-color="${LIME}" stop-opacity=".4"/><stop offset=".78" stop-color="${DEEP}" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <radialGradient id="haze" cx="1500" cy="300" r="900" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#1c3a18" stop-opacity=".9"/><stop offset=".5" stop-color="#0f2a14" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <radialGradient id="warm" cx="1690" cy="-30" r="420" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#e8d48a" stop-opacity=".26"/><stop offset=".4" stop-color="#c9d36a" stop-opacity=".09"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <linearGradient id="ray" x1="1720" y1="-40" x2="1000" y2="520" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${HOT}" stop-opacity=".5"/><stop offset=".35" stop-color="${LIME}" stop-opacity=".22"/><stop offset="1" stop-color="${LIME}" stop-opacity="0"/></linearGradient>
  <linearGradient id="floor" x1="0" y1="${HZ}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0d1410"/><stop offset=".25" stop-color="#090d0b"/><stop offset="1" stop-color="#050706"/></linearGradient>
  <linearGradient id="hzline" x1="700" y1="0" x2="1672" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${LIME}" stop-opacity="0"/><stop offset=".35" stop-color="${LIME}" stop-opacity=".35"/><stop offset=".8" stop-color="${HOT}" stop-opacity=".6"/><stop offset="1" stop-color="${LIME}" stop-opacity=".4"/></linearGradient>
  <linearGradient id="reflfade" x1="0" y1="${HZ}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#666"/><stop offset="1" stop-color="#000"/></linearGradient>
  <mask id="reflM" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
    <rect x="0" y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#reflfade)"/>
  </mask>
  <mask id="streakM" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="#fff" filter="url(#streak)"/>
  </mask>
  <linearGradient id="ribG" x1="${RB[0][0]}" y1="${RB[0][1]}" x2="${RB[3][0]}" y2="${RB[3][1]}" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="${LIME}" stop-opacity="0"/><stop offset=".2" stop-color="${LIME}" stop-opacity=".55"/><stop offset=".55" stop-color="${HOT}" stop-opacity="1"/><stop offset=".88" stop-color="${LIME}" stop-opacity=".8"/><stop offset="1" stop-color="${LIME}" stop-opacity=".3"/></linearGradient>
  <!-- text-side / wall masks -->
  <linearGradient id="wallfade" x1="0" y1="0" x2="1" y2="0"><stop offset=".42" stop-color="#000"/><stop offset=".48" stop-color="#777"/><stop offset=".56" stop-color="#fff"/></linearGradient>
  <mask id="wallM" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#wallfade)"/></mask>
  <linearGradient id="textfade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#fff"/><stop offset=".5" stop-color="#000"/></linearGradient>
  <mask id="textM" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#textfade)"/></mask>
  <linearGradient id="veil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#040504" stop-opacity=".88"/><stop offset=".3" stop-color="#050605" stop-opacity=".62"/><stop offset=".44" stop-color="#050605" stop-opacity=".2"/><stop offset=".54" stop-color="#050605" stop-opacity="0"/></linearGradient>
  <linearGradient id="topveil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#040504" stop-opacity=".75"/><stop offset=".13" stop-color="#040504" stop-opacity=".2"/><stop offset=".2" stop-color="#040504" stop-opacity="0"/></linearGradient>
  <linearGradient id="botveil" x1="0" y1="0" x2="0" y2="1"><stop offset=".76" stop-color="#040504" stop-opacity="0"/><stop offset=".84" stop-color="#040504" stop-opacity=".38"/><stop offset="1" stop-color="#040504" stop-opacity=".6"/></linearGradient>
  <radialGradient id="vig" cx="1150" cy="380" r="1250" gradientUnits="userSpaceOnUse"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
  <radialGradient id="bok" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${LIME}" stop-opacity=".9"/><stop offset=".7" stop-color="${LIME}" stop-opacity=".55"/><stop offset=".92" stop-color="${HOT}" stop-opacity=".8"/><stop offset="1" stop-color="${LIME}" stop-opacity="0"/></radialGradient>
</defs>`);

  // ---------- base + green haze ----------
  p.push(`<rect width="${W}" height="${H}" fill="url(#base)"/>`);
  p.push(`<rect width="${W}" height="${H}" fill="url(#haze)" opacity=".85"/>`);

  // ---------- back wall: tall stone slabs with light slits between them ----------
  // slab polygons between consecutive slits, slightly faceted (a bevel break around y 260-330)
  const wall = [];
  const edges = [[700, 0], ...SLITS.map(([x]) => [x, 0]), [1700, 0]];
  for (let i = 0; i < edges.length - 1; i++) {
    const x0 = edges[i][0] + (i ? 4 : 0), x1 = edges[i + 1][0] - 4, yb = 220 + rnd() * 160, lean = (rnd() - .5) * 26;
    const fill = ['url(#slabA)', 'url(#slabB)', 'url(#slabC)'][i % 3];
    wall.push(`<polygon points="${f(x0)},0 ${f(x1)},0 ${f(x1)},${f(yb + lean)} ${f(x1)},${HZ} ${f(x0)},${HZ} ${f(x0)},${f(yb - lean)}" fill="${fill}"/>`);
    // the upper bevel face catches the key light slightly more
    wall.push(`<polygon points="${f(x0)},0 ${f(x1)},0 ${f(x1)},${f(yb + lean)} ${f(x0)},${f(yb - lean)}" fill="#c5ed51" opacity="${f(.012 + rnd() * .02)}"/>`);
    wall.push(`<path d="M${f(x0)} ${f(yb - lean)} L${f(x1)} ${f(yb + lean)}" stroke="${LIME}" stroke-opacity="${f(.08 + rnd() * .1)}" stroke-width="1" filter="url(#s1)"/>`);
  }
  p.push(`<g mask="url(#wallM)">${wall.join('')}</g>`);
  // stone relief over the whole back wall (the left part is masked / veiled later)
  p.push(`<g mask="url(#wallM)"><rect width="${W}" height="${HZ}" fill="#fff" filter="url(#stoneLo)" opacity=".32"/><rect width="${W}" height="${HZ}" fill="#fff" filter="url(#stoneHi)" opacity=".07"/></g>`);

  // ---------- light leaking through the slits (Metals light bars) ----------
  const slit = (x, s, b) => `<rect x="${f(x - 60 * s)}" y="0" width="${f(120 * s)}" height="${HZ}" fill="url(#slitG)" opacity="${f(.16 * b)}" filter="url(#b40)"/>`
    + `<rect x="${f(x - 11 * s)}" y="0" width="${f(22 * s)}" height="${HZ}" fill="url(#slit)" opacity="${f(.32 * b)}" filter="url(#b8)"/>`
    + `<rect x="${f(x - 2.2 * s)}" y="0" width="${f(4.4 * s)}" height="${HZ}" fill="url(#slit)" opacity="${f(.8 * b)}" filter="url(#s1)"/>`
    + `<rect x="${f(x - .5)}" y="40" width="1" height="${HZ - 40}" fill="${WHITE}" opacity="${f(.45 * b)}"/>`
    // thin rims on the neighbouring slab edges
    + `<rect x="${f(x - 6 * s)}" y="0" width="1" height="${HZ}" fill="url(#rim)" opacity="${f(.5 * b)}"/><rect x="${f(x + 6 * s)}" y="0" width="1" height="${HZ}" fill="url(#rim)" opacity="${f(.5 * b)}"/>`;
  const slits = SLITS.map(([x, s, b]) => slit(x, s, b)).join('');
  p.push(`<g mask="url(#wallM)">${slits}</g>`);

  // ---------- backlight halo behind the card (rim strongest on top + right) ----------
  p.push(`<ellipse cx="1240" cy="330" rx="560" ry="404" fill="url(#halo)" filter="url(#b40)"/>`);

  // ---------- key light: warm source + god-rays from beyond the top-right corner ----------
  p.push(`<rect width="${W}" height="${H}" fill="url(#warm)"/>`);
  const rays = [[[1690, -40], [1640, -40], [1080, 430], [1170, 450], .5], [[1720, 20], [1700, -10], [1240, 560], [1300, 560], .38], [[1600, -40], [1570, -40], [1010, 300], [1060, 320], .3]];
  p.push(rays.map(([a, b, c, d, o]) => `<polygon points="${a} ${b} ${c} ${d}" fill="url(#ray)" opacity="${o}" filter="url(#b24)"/>`).join(''));

  // ---------- polished floor ----------
  p.push(`<rect x="0" y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#floor)"/>`);
  // reflections: slits + halo mirrored about the horizon, stretched / blurred, streaked like wet stone
  const mirror = `translate(0 ${2 * HZ}) scale(1 -1)`;
  p.push(`<g mask="url(#reflM)"><g mask="url(#streakM)" opacity=".55">`
    + `<g transform="${mirror}" filter="url(#refl)" opacity=".5">${SLITS.map(([x, s, b]) => `<rect x="${f(x - 9 * s)}" y="${HZ - 520}" width="${f(18 * s)}" height="520" fill="url(#slit)" opacity="${f(.5 * b)}"/>`).join('')}</g>`
    + `<ellipse cx="1240" cy="${HZ + 60}" rx="420" ry="150" fill="${LIME}" opacity=".13" filter="url(#reflw)"/>`
    + `<ellipse cx="1290" cy="${HZ + 40}" rx="200" ry="60" fill="${HOT}" opacity=".14" filter="url(#reflw)"/>`
    + `</g></g>`);
  // contact shadow under the card, then the lit horizon / stage edge
  p.push(`<ellipse cx="1233" cy="${HZ + 6}" rx="390" ry="18" fill="#000" opacity=".75" filter="url(#b8)"/>`);
  p.push(`<rect x="700" y="${HZ - 1}" width="972" height="2" fill="url(#hzline)" opacity=".55" filter="url(#s1)"/>`);
  p.push(`<rect x="700" y="${HZ - 8}" width="972" height="16" fill="url(#hzline)" opacity=".18" filter="url(#b8)"/>`);

  // ---------- ribbon on the floor line ----------
  p.push(`<path d="${RIB}" fill="none" stroke="${EMERALD}" stroke-width="46" opacity=".22" filter="url(#b40)"/>`);
  p.push(`<path d="${RIB}" fill="none" stroke="url(#ribG)" stroke-width="9" opacity=".4" filter="url(#b8)"/>`);
  p.push(`<path d="${RIB}" fill="none" stroke="url(#ribG)" stroke-width="2.4" opacity=".75" filter="url(#s1)"/>`);
  p.push([-14, -7, 7, 14, 21].map((o, i) => `<path d="${strand(o, i * .4)}" fill="none" stroke="url(#ribG)" stroke-width="${i % 2 ? .8 : 1.1}" opacity="${f(.28 - Math.abs(o) * .006)}"/>`).join(''));
  p.push(`<path d="${RIB}" fill="none" stroke="${WHITE}" stroke-width=".9" opacity=".75" stroke-dasharray="0 520 560 2400"/>`);
  // ribbon reflection (soft, below)
  p.push(`<path d="${RIB}" transform="translate(0 26)" fill="none" stroke="${LIME}" stroke-width="10" opacity=".07" filter="url(#reflw)"/>`);
  // comet sparks riding the ribbon
  const comet = (t, len, o) => { const [x, y] = bez(t), [x2, y2] = bez(Math.max(0, t - len));
    return `<path d="M${f(x2)} ${f(y2)} L${f(x)} ${f(y)}" stroke="${HOT}" stroke-width="2.2" stroke-linecap="round" opacity="${o}" filter="url(#s1)"/>`
      + `<circle cx="${f(x)}" cy="${f(y)}" r="14" fill="${LIME}" opacity="${f(o * .35)}" filter="url(#b8)"/><circle cx="${f(x)}" cy="${f(y)}" r="2.2" fill="${WHITE}" opacity="${o}"/>`; };
  p.push(comet(.36, .06, .75) + comet(.74, .05, .8) + comet(.93, .035, .6));

  // ---------- bokeh + dust ----------
  const bokeh = [[1628, 160, 46, .08], [1560, 760, 70, .06], [1650, 610, 38, .09], [1420, 880, 90, .045], [960, 760, 54, .05], [1620, 420, 28, .08], [1090, 905, 110, .035], [840, 640, 36, .05]];
  p.push(bokeh.map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#bok)" opacity="${o}" filter="url(#s3)"/>`).join(''));
  const dust = [];
  for (let n = 0; n < 60 && dust.length < 28; n++) {
    const x = 860 + rnd() * 812, y = 110 + rnd() * 820;
    if (x > 880 && x < 1590 && y > 125 && y < 705) continue; // hidden behind the card anyway
    const r = .6 + rnd() * 1.3; dust.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${HOT}" opacity="${f(.25 + rnd() * .5)}"/>`);
  }
  p.push(dust.join(''));
  // two soft 4-point glints
  const glint = (x, y, s, o) => `<circle cx="${x}" cy="${y}" r="${16 * s}" fill="${LIME}" opacity="${f(.18 * o)}" filter="url(#b8)"/><ellipse cx="${x}" cy="${y}" rx="${18 * s}" ry=".7" fill="#f6ffd8" opacity="${f(.5 * o)}" filter="url(#s1)"/><ellipse cx="${x}" cy="${y}" rx=".7" ry="${12 * s}" fill="#f6ffd8" opacity="${f(.45 * o)}" filter="url(#s1)"/><circle cx="${x}" cy="${y}" r="${2.2 * s}" fill="${WHITE}" opacity="${o}"/>`;
  p.push(glint(1612, 300, 1, .7));

  // ---------- text side: brushed texture only, veils, vignette ----------
  p.push(`<rect width="${W}" height="${H}" fill="url(#veil)"/>`);
  p.push(`<rect width="${W}" height="${H}" fill="#fff" filter="url(#brush)" opacity=".035" mask="url(#textM)"/>`);
  p.push(`<rect width="${W}" height="${H}" fill="url(#vig)"/><rect width="${W}" height="${H}" fill="url(#topveil)"/><rect width="${W}" height="${H}" fill="url(#botveil)"/>`);
  p.push(`</svg>`);
  return p.join('\n');
}

const pi = process.argv.indexOf('--preview');
if (pi > 0) {
  const w = Number(process.argv[pi + 2] || 1672), t0 = Date.now();
  const src = Buffer.from(svg());
  const { data, info } = await sharp(src, { density: 72 * w / W, limitInputPixels: false }).resize({ width: w, height: Math.round(w * H / W), fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const r2 = seeded(w); for (let i = 0; i < data.length; i++) data[i] = Math.max(0, Math.min(255, data[i] + (r2() - .5) * 2.2));
  await sharp(data, { raw: info }).png().toFile(process.argv[pi + 1]);
  console.log('preview written', process.argv[pi + 1], ((Date.now() - t0) / 1000).toFixed(1) + ' s');
}

if (pi < 0) {
  const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'hashgraphvc-local', 'fx-bg', 'contact');
  const oi = process.argv.indexOf('--only');
  const WIDTHS = oi > 0 ? process.argv[oi + 1].split(',').map(Number) : [960, 1672, 2560, 3344, 5120, 7680];
  const src = Buffer.from(svg());
  for (const w of WIDTHS) {
    const { data, info } = await sharp(src, { density: 72 * w / W, limitInputPixels: false }).resize({ width: w, height: Math.round(w * H / W), fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const r2 = seeded(w); for (let i = 0; i < data.length; i++) data[i] = Math.max(0, Math.min(255, data[i] + (r2() - .5) * 2.2));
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
