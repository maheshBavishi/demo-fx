// Contact hero background FINAL, revision 2 (2026-12-02). Merge of chamber.mjs (graphite wall + light slits, wet
// reflective floor) and swoosh.mjs (satin double ribbon, concentric ring arc), plus a focal object like the sibling
// heroes: a gunmetal PORTAL (arched doorway) standing right of / behind the message card, its far side full of lime
// light, lime rim + warm gold accent from the top-right key light, mirrored in the floor.
// Picture box 1672 x 941, drawn 'cover' anchored bottom-right. On a 1536x864 laptop the card is picture
// x 887-1580, y 133-700; text x 100-708; stats y 766-900. At 1920x1080 the card is x 864-1435, y 122-663.
// Phones see picture x ~1395-1672, y 0-640 (card from y ~250, x 1407-1660).
//
// Rendering: the big soft light fields (base, left haze, lime halo, emerald fill, veils, vignette, band below the card)
// are computed per pixel in float here, the detailed vector layer (wall, slits, portal, ring, ribbon, floor,
// particles) is drawn as SVG on a transparent ground by sharp/librsvg and composited in float, then 1.2 % monochrome
// grain dithers away any banding before the 8-bit export. No directional / motion blur anywhere (isotropic gaussian only).
// Vector + float fields: renders natively at any width (3840, 5120, 7680), never an upscale.
//
// Usage (from fxlyf-next-source):
//   node scripts/_cand/final.mjs --preview <file.png> [width]          landscape 1672 x 941 box at <width> (default 1672)
//   node scripts/_cand/final.mjs --phone <file.png> [width]            art-directed portrait 1080 x 1920 box (default 1080)
import sharp from 'sharp';

const W = 1672, H = 941;
const LIME = '#c5ed51', EMERALD = '#1f9a57', HOT = '#e4ff8a', WHITE = '#f6ffe2', GOLD = '#d8cf86';
const LIMEc = [197, 237, 81], EMc = [31, 154, 87];

function seeded(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const f = (n) => +n.toFixed(2);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const gauss2 = (x, y, cx, cy, sx, sy) => Math.exp(-0.5 * (((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));

// ---------------------------------------------------------------- geometry (landscape)
// the back wall is angled: its base recedes to the left (floor line not horizontal)
const hz = (x) => 701 + Math.max(0, x - 760) * 0.028; // 701 at x 760 -> 726.5 at x 1672
const PORTAL = { cx: 1480, base: 748, s: 1, spring: 300 }; // outer x 1352-1608, arch top y 172; opening x 1400-1560
const SLITS = [[838, .9, 2.6, .42], [1188, 1.3, 4.2, .72]]; // [x at floor, top width, bottom width, brightness]
// double satin ribbon: low under the stats labels, up past the card's lower-right corner, tucking behind the card
const RIB = [[[835, 954], [1300, 942], [1590, 908], [1646, 694]], [[1646, 694], [1664, 528], [1656, 392], [1598, 296]]];

const bez = (P, t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]); };
function samplePath(segs, nPer) {
  const pts = [];
  segs.forEach((P, i) => { for (let k = i ? 1 : 0; k <= nPer; k++) pts.push(bez(P, k / nPer)); });
  return pts;
}
// left-hand normals (up for a left-to-right run, left for an upward run)
function normals(pts) {
  return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
}
const offset = (pts, nr, o) => pts.map((p, i) => [p[0] + nr[i][0] * o(i / (pts.length - 1)), p[1] + nr[i][1] * o(i / (pts.length - 1))]);
const poly = (pts) => 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(' L');

// ---------------------------------------------------------------- shared SVG pieces
const blurDefs = () => [['s1', 1], ['s2', 2], ['b4', 4], ['b6', 6], ['b10', 10], ['b16', 16], ['b24', 24], ['b36', 36]]
  .map(([id, d]) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${d}"/></filter>`).join('');

// gunmetal portal: front face (brushed, key-lit from the top right), inner reveal, glowing far side, rims, floor pool
function portal({ cx, base, s, spring }, id, dim = 1) {
  const ro = 128 * s, ri = 80 * s, dx = -12 * s, dy = 8 * s;
  const outer = `M${f(cx - ro)} ${base} V${f(spring)} A${f(ro)} ${f(ro)} 0 0 1 ${f(cx + ro)} ${f(spring)} V${base} Z`;
  const inner = (ox = 0, oy = 0) => `M${f(cx - ri + ox)} ${f(base + oy)} V${f(spring + oy)} A${f(ri)} ${f(ri)} 0 0 1 ${f(cx + ri + ox)} ${f(spring + oy)} V${f(base + oy)} Z`;
  const top = spring - ro, itop = spring - ri;
  const g = [];
  g.push(`<defs>
    <clipPath id="${id}F"><path d="${outer} ${inner()}" clip-rule="evenodd"/></clipPath>
    <clipPath id="${id}I"><path d="${inner()}"/></clipPath>
    <linearGradient id="${id}face" x1="${cx - ro}" y1="0" x2="${cx + ro}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#090b0a"/><stop offset=".55" stop-color="#121614"/><stop offset="1" stop-color="#1b211d"/></linearGradient>
    <radialGradient id="${id}key" cx="${cx + ro * .9}" cy="${top}" r="${ro * 2.6}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6d7a5c" stop-opacity=".55"/><stop offset=".35" stop-color="#3a4535" stop-opacity=".32"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}bot" x1="0" y1="${top}" x2="0" y2="${base}" gradientUnits="userSpaceOnUse"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
    <linearGradient id="${id}far" x1="0" y1="${itop + dy}" x2="0" y2="${base}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#0a1d12"/><stop offset=".3" stop-color="#123522"/><stop offset=".62" stop-color="#2c6332"/><stop offset=".84" stop-color="#6f9f45"/><stop offset=".895" stop-color="#93bd57"/><stop offset=".915" stop-color="#3d6430"/><stop offset="1" stop-color="#14261a"/></linearGradient>
    <linearGradient id="${id}rev" x1="${cx + ri - 16 * s}" y1="0" x2="${cx + ri}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2c4a24"/><stop offset="1" stop-color="#0e1310"/></linearGradient>
    <filter id="${id}brush" filterUnits="userSpaceOnUse" x="${cx - ro - 4}" y="${top - 4}" width="${2 * ro + 8}" height="${base - top + 8}" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="${f(.9 / s)} ${f(.006 / s)}" numOctaves="2" seed="11"/>
      <feColorMatrix type="matrix" values="0 0 0 0 .8  0 0 0 0 .86  0 0 0 0 .8  1.2 0 0 0 -.45"/></filter>
  </defs>`);
  // soft light spilling around the opening onto the wall behind (drawn first: the face covers the middle)
  g.push(`<path d="${inner()}" fill="${LIME}" opacity="${f(.1 * dim)}" filter="url(#b36)"/>`);
  // contact shadow on the floor under the portal
  g.push(`<ellipse cx="${cx - 8 * s}" cy="${base + 3 * s}" rx="${f(ro * 1.25)}" ry="${f(9 * s)}" fill="#000" opacity=".75" filter="url(#b6)"/>`);
  // the far side: lime light, a hot floor line and a vertical core
  g.push(`<g clip-path="url(#${id}I)">
    <rect x="${cx - ri}" y="${itop}" width="${2 * ri}" height="${base - itop}" fill="url(#${id}rev)"/>
    <path d="${inner(dx, dy)}" fill="url(#${id}far)" opacity="${f(.9 * dim)}"/>
    <ellipse cx="${cx + dx}" cy="${base - 170 * s}" rx="${f(30 * s)}" ry="${f(230 * s)}" fill="${HOT}" opacity="${f(.16 * dim)}" filter="url(#b16)"/>
    <polygon points="${f(cx + dx - 30 * s)} ${f(itop)} ${f(cx + dx - 18 * s)} ${f(itop)} ${f(cx + dx - 40 * s)} ${base} ${f(cx + dx - 66 * s)} ${base}" fill="${HOT}" opacity="${f(.07 * dim)}" filter="url(#b6)"/>
    <polygon points="${f(cx + dx + 22 * s)} ${f(itop)} ${f(cx + dx + 30 * s)} ${f(itop)} ${f(cx + dx + 52 * s)} ${base} ${f(cx + dx + 36 * s)} ${base}" fill="${HOT}" opacity="${f(.06 * dim)}" filter="url(#b6)"/>
    <rect x="${cx - ri}" y="${f(base - 56 * s)}" width="${2 * ri}" height="${f(1.6 * s)}" fill="${HOT}" opacity="${f(.55 * dim)}" filter="url(#s1)"/>
    <ellipse cx="${cx + dx}" cy="${f(base - 56 * s)}" rx="${f(70 * s)}" ry="${f(10 * s)}" fill="${HOT}" opacity="${f(.25 * dim)}" filter="url(#b6)"/>
    <path d="${inner(dx, dy)}" fill="none" stroke="${HOT}" stroke-width="${f(1.2 * s)}" opacity="${f(.35 * dim)}" filter="url(#s1)"/>
  </g>`);
  // front face: gunmetal, key light top right, brushed fibres, darker towards the floor
  g.push(`<g clip-path="url(#${id}F)">
    <rect x="${cx - ro}" y="${top}" width="${2 * ro}" height="${base - top}" fill="url(#${id}face)"/>
    <rect x="${cx - ro}" y="${top}" width="${2 * ro}" height="${base - top}" fill="url(#${id}key)"/>
    <rect x="${cx - ro}" y="${top}" width="${2 * ro}" height="${base - top}" fill="#fff" filter="url(#${id}brush)" opacity=".07"/>
    <rect x="${f(cx + ri + 14 * s)}" y="${top}" width="${f(18 * s)}" height="${base - top}" fill="#8b9a72" opacity=".12" filter="url(#b10)"/>
    <rect x="${f(cx - ro + 6 * s)}" y="${top}" width="${f(10 * s)}" height="${base - top}" fill="#6f7d62" opacity=".06" filter="url(#b6)"/>
    <rect x="${cx - ro}" y="${top}" width="${2 * ro}" height="${base - top}" fill="url(#${id}bot)"/>
    <path d="${inner()}" fill="none" stroke="${LIME}" stroke-width="${f(14 * s)}" opacity="${f(.13 * dim)}" filter="url(#b10)"/>
    <path d="${inner()}" fill="none" stroke="${HOT}" stroke-width="${f(2.2 * s)}" opacity="${f(.5 * dim)}" filter="url(#s1)"/>
  </g>`);
  // rims: lime on the outer right side + arch (key side), faint emerald on the shadow side, warm gold accent on top right
  const arc = (r, a0, a1) => { const p0 = [cx + r * Math.cos(a0), spring - r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), spring - r * Math.sin(a1)];
    return `M${f(p0[0])} ${f(p0[1])} A${f(r)} ${f(r)} 0 0 ${a1 < a0 ? 1 : 0} ${f(p1[0])} ${f(p1[1])}`; };
  const rimR = `${arc(ro - .6 * s, Math.PI * .62, 0)} L${f(cx + ro - .6 * s)} ${f(base - 30 * s)}`;
  g.push(`<path d="${rimR}" fill="none" stroke="${LIME}" stroke-width="${f(6 * s)}" opacity="${f(.12 * dim)}" filter="url(#b6)"/>`);
  g.push(`<path d="${rimR}" fill="none" stroke="${LIME}" stroke-width="${f(1.3 * s)}" opacity="${f(.55 * dim)}" filter="url(#s1)"/>`);
  g.push(`<path d="${arc(ro - .6 * s, Math.PI * .45, Math.PI * .12)}" fill="none" stroke="${GOLD}" stroke-width="${f(1.6 * s)}" opacity="${f(.75 * dim)}" filter="url(#s1)"/>`);
  g.push(`<path d="${arc(ro - .6 * s, Math.PI * .42, Math.PI * .16)}" fill="none" stroke="${GOLD}" stroke-width="${f(8 * s)}" opacity="${f(.16 * dim)}" filter="url(#b6)"/>`);
  g.push(`<path d="${arc(ro - .6 * s, Math.PI, Math.PI * .7)} " fill="none" stroke="${EMERALD}" stroke-width="${f(1 * s)}" opacity="${f(.3 * dim)}" filter="url(#s1)"/>`);
  // light pool on the floor in front of the opening
  g.push(`<ellipse cx="${cx - 14 * s}" cy="${f(base + 10 * s)}" rx="${f(150 * s)}" ry="${f(16 * s)}" fill="${LIME}" opacity="${f(.2 * dim)}" filter="url(#b10)"/>`);
  g.push(`<ellipse cx="${cx - 12 * s}" cy="${f(base + 4 * s)}" rx="${f(62 * s)}" ry="${f(3 * s)}" fill="${HOT}" opacity="${f(.4 * dim)}" filter="url(#s2)"/>`);
  return { svg: g.join(''), outer, inner, top };
}

// mirrored copy of the portal for the floor (opening glow + dark face), faded with depth
function portalReflection(P, id, strength, fadeLen) {
  const { cx, base, s, spring } = P, ro = 128 * s, ri = 80 * s;
  const m = `translate(0 ${2 * base}) scale(1 -1)`;
  return `<defs><linearGradient id="${id}rf" x1="0" y1="${base}" x2="0" y2="${base + fadeLen}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#777"/><stop offset="1" stop-color="#000"/></linearGradient>
    <mask id="${id}rm" maskUnits="userSpaceOnUse" x="0" y="${base}" width="99999" height="${fadeLen}"><rect x="0" y="${base}" width="99999" height="${fadeLen}" fill="url(#${id}rf)"/></mask></defs>
    <g mask="url(#${id}rm)" opacity="${strength}"><g transform="${m}" filter="url(#b4)">
      <path d="M${f(cx - ro)} ${base} V${spring} A${ro} ${ro} 0 0 1 ${f(cx + ro)} ${spring} V${base} Z" fill="#141a16"/>
      <path d="M${f(cx - ri - 12 * s)} ${base} V${spring} A${ri} ${ri} 0 0 1 ${f(cx + ri - 12 * s)} ${spring} V${base} Z" fill="url(#${id}far)"/>
      <path d="M${f(cx + ro - 1)} ${f(base - 30 * s)} V${spring}" stroke="${LIME}" stroke-width="${f(2 * s)}" opacity=".5"/>
    </g></g>`;
}

// soft concentric light arcs (not HUD lines): brightness varies along the arc, peaking on the key-light side
function ringArcs(cx, cy, radii, clipId, peakA = Math.PI * .28) {
  const out = [];
  for (const [r, peak, a0, a1] of radii) {
    const N = 64;
    for (let k = 0; k < N; k++) {
      const t0 = a0 + (a1 - a0) * k / N, t1 = a0 + (a1 - a0) * (k + 1.15) / N, tm = (t0 + t1) / 2;
      const o = peak * Math.exp(-0.5 * ((tm - peakA) / .45) ** 2) * smooth(a0, a0 + .25, tm) * (1 - smooth(a1 - .25, a1, tm));
      if (o < .004) continue;
      const p0 = [cx + r * Math.cos(t0), cy - r * Math.sin(t0)], p1 = [cx + r * Math.cos(t1), cy - r * Math.sin(t1)];
      out.push(`<path d="M${f(p0[0])} ${f(p0[1])} A${r} ${r} 0 0 0 ${f(p1[0])} ${f(p1[1])}" stroke="${LIME}" stroke-width="1.4" opacity="${f(o)}"/>`);
    }
  }
  return `<g clip-path="url(#${clipId})" fill="none"><g filter="url(#b6)" opacity=".9" style="stroke-width:6">${out.join('').replaceAll('stroke-width="1.4"', 'stroke-width="7"')}</g><g filter="url(#s1)">${out.join('')}</g></g>`;
}

// satin ribbon: dark body, broad sheen, hot top edge, glow. Every layer is ONE continuous path; the fade along the run
// (alpha(t)) is a blurred mask, so there are no chunk seams or dashes.
let ribId = 0;
function ribbon(pts, n, width, alpha, gain, glowW, glowO) {
  const id = 'rm' + (ribId++), nr = normals(pts), K = 60, L = pts.length - 1;
  const gs = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
  const prof = (e) => Math.max(.95 * gs(e, 0, .07), .45 * gs(e, .55, .18), .28 * gs(e, 1, .06), .05);
  const wid = (t) => width * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.25)));
  const m = [];
  for (let k = 0; k < K; k++) {
    const a = alpha((k + .5) / K); if (a < .005) continue;
    const seg = pts.slice(Math.floor(L * k / K), Math.ceil(L * (k + 1) / K) + 1);
    m.push(`<path d="${poly(seg)}" stroke="#fff" stroke-width="${f(glowW * 4 + 40)}" opacity="${f(a)}"/>`);
  }
  const top = offset(pts, nr, (t) => wid(t) / 2), bot = offset(pts, nr, (t) => -wid(t) / 2).reverse();
  const strands = [];
  for (let i = 0; i <= n; i++) {
    const e = i / n, o = prof(e) * gain; if (o < .01) continue;
    strands.push(`<path d="${poly(offset(pts, nr, (t) => wid(t) * (.5 - e)))}" stroke="${e < .5 ? HOT : LIME}" stroke-width="1.5" opacity="${f(Math.min(1, o))}"/>`);
  }
  return `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="-200" y="-200" width="99999" height="99999"><g fill="none" stroke-linecap="butt" filter="url(#b10)">${m.join('')}</g></mask></defs>
  <g mask="url(#${id})" fill="none" stroke-linecap="round">
    <path d="${poly(pts)}" stroke="${EMERALD}" stroke-width="${f(glowW * 1.7)}" opacity="${f(glowO * .5)}" filter="url(#b36)"/>
    <path d="${poly(pts)}" stroke="${LIME}" stroke-width="${glowW}" opacity="${glowO}" filter="url(#b16)"/>
    <path d="${poly(top)} L${bot.map((p) => `${f(p[0])} ${f(p[1])}`).join(' L')} Z" fill="#050806" stroke="none" opacity=".5" filter="url(#s2)"/>
    <g filter="url(#s1)">${strands.join('')}</g>
    <path d="${poly(offset(pts, nr, (t) => wid(t) / 2 - 1.2))}" stroke="${WHITE}" stroke-width="1.1" opacity="${f(Math.min(1, .75 * gain))}" filter="url(#s1)"/>
  </g>`;
}

// tapered architectural light slit (perspective: narrow at the top, wider at the floor, fades out above y ~140)
function slit(x, wt, wb, b, y0, y1, id) {
  const lean = 3; // slight perspective lean
  const quad = (k) => `${f(x - wt * k / 2 - lean)} ${y0} ${f(x + wt * k / 2 - lean)} ${y0} ${f(x + wb * k / 2)} ${y1} ${f(x - wb * k / 2)} ${y1}`;
  return `<defs><linearGradient id="${id}" x1="0" y1="${y0}" x2="0" y2="${y1}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${LIME}" stop-opacity="0"/><stop offset=".12" stop-color="${LIME}" stop-opacity="0"/><stop offset=".4" stop-color="${LIME}" stop-opacity=".45"/>
      <stop offset=".75" stop-color="${HOT}" stop-opacity=".9"/><stop offset="1" stop-color="${LIME}" stop-opacity=".75"/></linearGradient></defs>
    <polygon points="${quad(16)}" fill="url(#${id})" opacity="${f(.07 * b)}" filter="url(#b24)"/>
    <polygon points="${quad(4)}" fill="url(#${id})" opacity="${f(.22 * b)}" filter="url(#b6)"/>
    <polygon points="${quad(1)}" fill="url(#${id})" opacity="${f(.7 * b)}" filter="url(#s1)"/>
    <ellipse cx="${x}" cy="${y1}" rx="${f(60 + 60 * b)}" ry="5" fill="${LIME}" opacity="${f(.22 * b)}" filter="url(#b10)"/>
    <ellipse cx="${x}" cy="${y1}" rx="${f(16 + 14 * b)}" ry="1.4" fill="${HOT}" opacity="${f(.45 * b)}" filter="url(#s1)"/>`;
}

// ---------------------------------------------------------------- landscape detail layer (transparent ground)
export function svg() {
  const rnd = seeded(20261202);
  const p = [];
  p.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
  const floorPts = []; for (let x = 0; x <= W; x += 76) floorPts.push(`${x} ${f(hz(x))}`);
  const wallPoly = `0 0 ${W} 0 ${W} ${f(hz(W))} ${floorPts.slice().reverse().join(' ')}`;
  const floorPoly = `${floorPts.join(' ')} ${W} ${H} 0 ${H}`;
  p.push(`<defs>${blurDefs()}
  <clipPath id="wallC"><polygon points="${wallPoly}"/></clipPath>
  <clipPath id="floorC"><polygon points="${floorPoly}"/></clipPath>
  <linearGradient id="wallfade" x1="0" y1="0" x2="${W}" y2="0" gradientUnits="userSpaceOnUse"><stop offset=".45" stop-color="#000"/><stop offset=".55" stop-color="#888"/><stop offset=".64" stop-color="#fff"/></linearGradient>
  <mask id="wallM" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#wallfade)"/></mask>
  <filter id="grainW" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.012 0.0035" numOctaves="3" seed="17"/>
    <feColorMatrix type="matrix" values="0 0 0 0 .8  0 0 0 0 .88  0 0 0 0 .8  1.1 0 0 0 -.5"/></filter>
  <linearGradient id="floorG" x1="0" y1="700" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0f1511" stop-opacity=".9"/><stop offset=".3" stop-color="#090d0b" stop-opacity=".6"/><stop offset="1" stop-color="#040605" stop-opacity=".5"/></linearGradient>
  <linearGradient id="hzline" x1="760" y1="0" x2="${W}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${LIME}" stop-opacity="0"/><stop offset=".45" stop-color="${LIME}" stop-opacity=".22"/><stop offset=".8" stop-color="${HOT}" stop-opacity=".4"/><stop offset="1" stop-color="${LIME}" stop-opacity=".25"/></linearGradient>
  <linearGradient id="reflY" x1="0" y1="700" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#666"/><stop offset="1" stop-color="#000"/></linearGradient>
  <linearGradient id="reflX" x1="0" y1="0" x2="${W}" y2="0" gradientUnits="userSpaceOnUse"><stop offset=".5" stop-color="#000"/><stop offset=".72" stop-color="#3a3a3a"/><stop offset=".86" stop-color="#5a5a5a"/><stop offset=".9" stop-color="#fff"/></linearGradient>
  <mask id="reflM" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#reflY)"/></mask>
  <mask id="reflMX" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#reflX)"/></mask>
  <radialGradient id="bok" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${LIME}" stop-opacity=".45"/><stop offset=".8" stop-color="${LIME}" stop-opacity=".6"/><stop offset=".94" stop-color="${HOT}" stop-opacity=".75"/><stop offset="1" stop-color="${LIME}" stop-opacity="0"/></radialGradient>
  <radialGradient id="bokG" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3f8a52" stop-opacity=".5"/><stop offset=".85" stop-color="#3f8a52" stop-opacity=".6"/><stop offset="1" stop-color="#3f8a52" stop-opacity="0"/></radialGradient>
</defs>`);

  // ---- 1. back wall: honed graphite (fine, low amplitude, never blotchy), only right of the text column
  p.push(`<g mask="url(#wallM)" clip-path="url(#wallC)"><rect width="${W}" height="${H}" fill="#151b17" opacity=".35"/>`
    + `<rect width="${W}" height="${H}" fill="#fff" filter="url(#grainW)" opacity=".028"/></g>`);
  // two architectural light slits (uneven, tapered, soft bloom at the floor)
  p.push(`<g mask="url(#wallM)">${SLITS.map(([x, wt, wb, b], i) => slit(x, wt, wb, b, 0, hz(x), 'sl' + i)).join('')}</g>`);
  // concentric ring arcs behind the portal / card (8-12 %), on the wall only
  p.push(ringArcs(1250, 420, [[400, .14, -.62, .76], [470, .08, -.52, .62]], 'wallC', .05));

  // ---- 2. floor: wet stone, lit edge, reflections (slits, portal, ribbon) at 30-40 %, very low behind the stats
  p.push(`<polygon points="${floorPoly}" fill="url(#floorG)"/>`);
  const refl = [];
  refl.push(`<g transform="translate(0 0)">${SLITS.map(([x, wt, wb, b]) => { const y = hz(x);
    return `<polygon points="${f(x - wb * 2)} ${f(y)} ${f(x + wb * 2)} ${f(y)} ${f(x + wb * 5)} ${f(y + 200)} ${f(x - wb * 5)} ${f(y + 200)}" fill="${LIME}" opacity="${f(.3 * b)}" filter="url(#b6)"/>`; }).join('')}</g>`);
  p.push(`<g clip-path="url(#floorC)"><g mask="url(#reflM)"><g mask="url(#reflMX)">${refl.join('')}</g></g></g>`);
  p.push(`<polyline points="${floorPts.filter((_, i) => i * 76 >= 760).join(' ')}" fill="none" stroke="url(#hzline)" stroke-width="1.1" opacity=".6" filter="url(#s1)"/>`);

  // ---- 3. focal object: the portal, and its reflection
  const pt = portal(PORTAL, 'pt');
  p.push(pt.svg);
  p.push(`<g clip-path="url(#floorC)">${portalReflection(PORTAL, 'pt', .36, 150)}</g>`);

  // ---- 4. double satin ribbon (+ its floor reflection where it meets the horizon)
  const pts = samplePath(RIB, 80), L = pts.length - 1;
  const alpha = (t) => smooth(0.02, 0.3, t) * (0.55 + 0.45 * smooth(0.3, 0.55, t)) * (1 - smooth(0.82, 0.99, t));
  const comp = offset(pts, normals(pts), (t) => 30 - 16 * t); // companion strand above / left of the main band
  const mirror = (q) => q.map(([x, y]) => [x, 2 * hz(x) - y]);
  const lowerI = pts.findIndex(([x, y]) => y < hz(x) - 1); // first point above the floor line
  const reflPts = mirror(pts.slice(Math.max(0, lowerI - 4), Math.min(L, lowerI + 60)));
  p.push(`<g clip-path="url(#floorC)" opacity=".34"><g filter="url(#b4)"><path d="${poly(reflPts)}" stroke="${LIME}" stroke-width="10" fill="none" opacity=".45"/><path d="${poly(reflPts)}" stroke="${HOT}" stroke-width="2" fill="none" opacity=".6"/></g></g>`);
  p.push(ribbon(comp, 8, 9, (t) => alpha(t) * .7, .5, 10, .07));
  p.push(ribbon(pts, 20, 22, alpha, .72, 30, .1));

  // ---- 5. depth particles: soft out-of-focus discs (both halves, sparse) + fine dust on the right
  const bk = [[1640, 250, 46, .05], [1700, 560, 40, .05], [1560, 905, 48, .035], [960, 760, 40, .02], [1410, 120, 30, .025]];
  p.push(`<g filter="url(#b6)">${bk.map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#bok)" opacity="${o}"/>`).join('')}</g>`);
  const dust = [];
  for (let i = 0, n = 0; i < 600 && n < 26; i++) {
    const x = 760 + rnd() * (W - 760), y = 140 + rnd() * (H - 150);
    if (x > 880 && x < 1590 && y > 125 && y < 708) continue; // under the card
    if (y > 735 && y < 905 && x < 1470) continue; // stats zone
    n++; const r = .5 + rnd() * 1;
    dust.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${rnd() < .4 ? HOT : LIME}" opacity="${f(.15 + rnd() * .3)}"/>`);
  }
  p.push(dust.join(''));
  p.push(`</svg>`);
  return p.join('\n');
}

// ---------------------------------------------------------------- landscape float fields
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function baseColor(X) {
  const s = [[0, [5, 7, 6]], [.45 * W, [6, 8, 7]], [.75 * W, [9, 12, 10]], [W, [11, 15, 12]]];
  for (let i = 0; i < s.length - 1; i++) if (X <= s[i + 1][0]) return lerp3(s[i][1], s[i + 1][1], (X - s[i][0]) / (s[i + 1][0] - s[i][0]));
  return s[s.length - 1][1];
}
const LBK = [[42, 650, 30, .4], [748, 170, 22, .3], [776, 640, 30, .35], [30, 150, 18, .3], [530, 700, 24, .25], [700, 860, 20, .25]];
function landscapeFields() {
  return {
    // atmosphere that the veil must keep (base + left haze)
    clean(X, Y) {
      const c = baseColor(X);
      const g = gauss2(X, Y, 560, 430, 300, 190), g2 = gauss2(X, Y, 520, 460, 620, 380);
      let d = 0; // sparse out-of-focus depth particles, in the margins of the text column only
      for (const [px, py, r, o] of LBK) { const q = Math.hypot(X - px, Y - py) / r; if (q < 1.6) d += o * (1 - smooth(.7, 1.15, q)); }
      return [c[0] + 4 * g + 2 * g2 + 10 * d, c[1] + 9 * g + 4 * g2 + 16 * d, c[2] + 5 * g + 2 * g2 + 9 * d];
    },
    // light behind the detail layer
    light(X, Y, c) {
      const e = .1 * gauss2(X, Y, 1400, 440, 480, 320);
      c = lerp3(c, EMc, e);
      const h = .21 * gauss2(X, Y, 1304, 395, 250, 170); // one soft lime falloff behind the card's top-right edge (~900 x 600)
      c = lerp3(c, LIMEc, h);
      const k = .05 * Math.exp(-0.5 * (Math.hypot(X - 1690, Y + 40) / 190) ** 2); // cool lime-teal key, top-right corner
      return lerp3(c, [120, 165, 130], k);
    },
    over(X, Y, c, clean) {
      // text column veil -> back to the clean atmosphere
      const vx = X / W;
      const v = vx < .38 ? .95 - .07 * vx / .38 : vx < .46 ? .88 - .33 * smooth(.38, .46, vx) : .55 * (1 - smooth(.46, .6, vx));
      c = lerp3(c, clean, v);
      // calm nav band (not over the far right corner beyond the nav pill)
      const tv = (Y < 70 ? .8 - .25 * Y / 70 : .55 * (1 - smooth(70, 175, Y))) * (1 - smooth(.86 * W, .95 * W, X));
      c = lerp3(c, [clean[0] * .7, clean[1] * .7, clean[2] * .7], tv);
      // top-right corner: darken + desaturate (no beige flare next to the nav CTA)
      const cr = Math.exp(-0.5 * (Math.hypot(X - W, Y) / 150) ** 2) * .35;
      const lum = .3 * c[0] + .59 * c[1] + .11 * c[2];
      c = lerp3(c, [lum * .6, lum * .66, lum * .6], cr);
      // band between the card bottom and the stats: ~35 % darker (floor line / slit ends fade)
      const bx = smooth(780, 950, X) * (1 - .45 * smooth(1380, 1520, X));
      const b = .35 * Math.exp(-0.5 * ((Y - 724) / 26) ** 2) * bx;
      c = [c[0] * (1 - b), c[1] * (1 - b), c[2] * (1 - b)];
      // phones: keep the far right edge beside the card dark
      const re = .5 * smooth(1648, W, X) * smooth(250, 300, Y);
      // vignette + bottom veil
      const d = Math.hypot(X - 1180, Y - 420) / 1250, vg = .55 * smooth(.55, 1, d);
      const bv = .3 * smooth(.9 * H, H, Y);
      const m = (1 - re) * (1 - vg) * (1 - bv);
      return [c[0] * m, c[1] * m, c[2] * m];
    },
  };
}

// ---------------------------------------------------------------- phone portrait (1080 x 1920 box)
// The phone hero (390 css wide) shows this at 100 % width from the top: 1080 px = 390 css, so the headline sits at
// ~y 360-555, the paragraph ~580-830, and the message card starts ~y 930. The portal stands behind the headline region,
// its base above the card; everything below ~y 1100 falls off to the page's #060807 so the form stays dark.
const PW = 1080, PH = 1920;
const PPORTAL = { cx: 600, base: 900, s: 1.85, spring: 560 };
export function svgPhone() {
  const p = [];
  const hzp = () => 900;
  p.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}" viewBox="0 0 ${PW} ${PH}">`);
  p.push(`<defs>${blurDefs()}
    <clipPath id="wallC"><rect width="${PW}" height="${hzp()}"/></clipPath><clipPath id="floorC"><rect y="${hzp()}" width="${PW}" height="${PH - hzp()}"/></clipPath>
    <filter id="grainW" filterUnits="userSpaceOnUse" x="0" y="0" width="${PW}" height="${PH}" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.01 0.003" numOctaves="3" seed="17"/>
      <feColorMatrix type="matrix" values="0 0 0 0 .8  0 0 0 0 .88  0 0 0 0 .8  1.1 0 0 0 -.5"/></filter>
  </defs>`);
  p.push(`<g clip-path="url(#wallC)"><rect width="${PW}" height="${PH}" fill="#151b17" opacity=".3"/><rect width="${PW}" height="${PH}" fill="#fff" filter="url(#grainW)" opacity=".028"/></g>`);
  p.push(slit(150, 1.6, 4.5, .45, 0, hzp(), 'psl'));
  p.push(ringArcs(PPORTAL.cx, PPORTAL.spring + 20, [[440, .1, -.3, Math.PI * .98], [540, .055, -.2, Math.PI * .92]], 'wallC', Math.PI * .3));
  p.push(`<rect x="0" y="${hzp() - .6}" width="${PW}" height="1.2" fill="${LIME}" opacity=".18" filter="url(#s1)"/>`);
  const pt = portal(PPORTAL, 'pt', .75);
  p.push(pt.svg);
  p.push(`<g clip-path="url(#floorC)">${portalReflection(PPORTAL, 'pt', .3, 260)}</g>`);
  // ribbon: enters from the right, sweeps behind the portal's base and out to the left, above the card top
  const pts = samplePath([[[1120, 640], [1000, 880], [700, 960], [-40, 930]]], 120);
  const alpha = (t) => smooth(0, .15, t) * (1 - smooth(.6, .95, t));
  p.push(ribbon(offset(pts, normals(pts), () => -26), 8, 12, (t) => alpha(t) * .7, .5, 12, .07));
  p.push(ribbon(pts, 18, 30, alpha, .62, 36, .1));
  p.push(`</svg>`);
  return p.join('\n');
}
function phoneFields() {
  const P = PPORTAL;
  return {
    clean(X, Y) { const g = gauss2(X, Y, 540, 700, 520, 520); return [5 + 3 * g, 7 + 7 * g, 6 + 4 * g]; },
    light(X, Y, c) {
      c = lerp3(c, EMc, .1 * gauss2(X, Y, P.cx, 600, 520, 420));
      c = lerp3(c, LIMEc, .18 * gauss2(X, Y, P.cx, 560, 330, 260));
      return c;
    },
    over(X, Y, c, clean) {
      const fade = smooth(980, 1250, Y); // the form area: back to the page's near-black
      c = lerp3(c, [6, 8, 7], fade);
      const top = .5 * (1 - smooth(0, 260, Y)); // calm behind the nav pill
      const d = Math.hypot((X - 540) / 700, (Y - 640) / 900), vg = .5 * smooth(.6, 1.1, d);
      const m = (1 - top) * (1 - vg);
      return [c[0] * m, c[1] * m, c[2] * m];
    },
  };
}

// ---------------------------------------------------------------- renderer: float fields + vector layer + grain
export async function render(svgStr, BW, BH, fields, w) {
  const h = Math.round(w * BH / BW), sc = BW / w;
  const { data: v } = await sharp(Buffer.from(svgStr), { density: 72 * w / BW, limitInputPixels: false })
    .resize({ width: w, height: h, fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(w * h * 3), r2 = seeded(w * 7 + 3);
  for (let y = 0; y < h; y++) {
    const Y = (y + .5) * sc;
    for (let x = 0; x < w; x++) {
      const X = (x + .5) * sc, i = (y * w + x), q = i * 4;
      const clean = fields.clean(X, Y);
      let c = fields.light(X, Y, clean);
      const a = v[q + 3] / 255;
      if (a > 0) c = [c[0] * (1 - a) + v[q] * a, c[1] * (1 - a) + v[q + 1] * a, c[2] * (1 - a) + v[q + 2] * a];
      c = fields.over(X, Y, c, clean);
      const n = (r2() + r2() - 1) * 3; // monochrome film grain, ~1.2 %: dithers the soft fields before 8-bit
      out[i * 3] = Math.max(0, Math.min(255, Math.round(c[0] + n)));
      out[i * 3 + 1] = Math.max(0, Math.min(255, Math.round(c[1] + n)));
      out[i * 3 + 2] = Math.max(0, Math.min(255, Math.round(c[2] + n)));
    }
  }
  return sharp(out, { raw: { width: w, height: h, channels: 3 } });
}

export const renderLandscape = (w) => render(svg(), W, H, landscapeFields(), w);
export const renderPhone = (w) => render(svgPhone(), PW, PH, phoneFields(), w);

// CSS glint route along the visible ribbon (picture px)
export function ribbonGlintPath() {
  const pts = samplePath(RIB, 40).filter((_, i, a) => { const t = i / (a.length - 1); return t > .42 && t < .84; });
  return poly(pts.filter((_, i) => i % 3 === 0));
}

const pi = process.argv.indexOf('--preview'), ph = process.argv.indexOf('--phone');
if (pi > 0 || ph > 0) {
  const k = pi > 0 ? pi : ph, t0 = Date.now();
  const w = Number(process.argv[k + 2] || (pi > 0 ? W : PW));
  await (await (pi > 0 ? renderLandscape(w) : renderPhone(w))).png().toFile(process.argv[k + 1]);
  console.log('written', process.argv[k + 1], w + ' px', ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  if (pi > 0) console.log('ribbon glint path:', ribbonGlintPath());
}
