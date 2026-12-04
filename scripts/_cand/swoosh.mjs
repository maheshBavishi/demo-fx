// Contact hero background candidate "Lime studio swoosh" (Direction A, 2026-12-01).
// A rendered studio scene for the contact card: smoked-glass backdrop panels, top-right key light with god-rays,
// lime backlight halo around the card box, glossy black floor with blurred reflections, satin lime light ribbons
// sweeping from lower-left under the card up to the right edge, soft bokeh, dust and a few soft glints.
// Same box (1672 x 941) and structure as scripts/build-contact-background-v2.mjs.
// Usage (from fxlyf-next-source):  node scripts/_cand/swoosh.mjs --preview <file.png> [width]
import sharp from 'sharp';

const W = 1672, H = 941;
// card box in picture px (laptop): x 887-1580, y 133-700
const CL = 887, CR = 1580, CT = 133, CB = 700, CCX = (CL + CR) / 2, CCY = (CT + CB) / 2;
const HZ = 712; // floor horizon (just under the card)
const LIME = '#c5ed51', EMERALD = '#1f9a57', HOT = '#e4ff8a', WHITE = '#f8ffe6', DEEP = '#2f4a12', WARM = '#e8d48a';

function seeded(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rnd = seeded(20261202);
const f = (n) => +n.toFixed(2);

// cubic bezier helpers for ribbons
const bez = (P, t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]); };
const pd = (P) => `M${f(P[0][0])} ${f(P[0][1])} C${P.slice(1).map((q) => `${f(q[0])} ${f(q[1])}`).join(' ')}`;
// a strand of a ribbon: offset each control point vertically by o * spread[k]
const strand = (P, o, spread) => P.map((q, k) => [q[0] - o * spread[k] * 0.25, q[1] + o * spread[k]]);

export function svg() {
  const p = [];
  const blur = (id, d) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${d}"/></filter>`;
  p.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);

  // ribbons: main floor ribbon (passes under the card), upper swoosh (behind card, out at the right edge), low wash
  const R1 = [[520, 1012], [1050, 990], [1400, 965], [1712, 560]];
  const R2 = [[1080, 600], [1360, 380], [1500, 250], [1712, 190]];
  const R3 = [[700, 1000], [1000, 940], [1250, 915], [1712, 800]];

  p.push(`<defs>
  ${blur('soft', 1.2)}${blur('b3', 3)}${blur('b6', 6)}${blur('b12', 12)}${blur('b22', 22)}${blur('b36', 36)}${blur('b60', 60)}${blur('b90', 90)}
  <filter id="brushed" x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
    <feTurbulence type="fractalNoise" baseFrequency="0.0016 0.42" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix type="matrix" values="0 0 0 0 0.78  0 0 0 0 0.86  0 0 0 0 0.80  0 0 0 0.07 -0.025"/>
  </filter>
  <linearGradient id="base" x1="0" y1="0" x2="1672" y2="941" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#050706"/><stop offset=".5" stop-color="#070908"/><stop offset="1" stop-color="#0a0d0b"/></linearGradient>
  <radialGradient id="haze" cx="1420" cy="330" r="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1c3a18" stop-opacity=".9"/><stop offset=".35" stop-color="#0f2a14" stop-opacity=".7"/><stop offset=".7" stop-color="#0b1a0e" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <radialGradient id="warm" cx="1672" cy="0" r="420" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${WARM}" stop-opacity=".16"/><stop offset=".4" stop-color="${LIME}" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <linearGradient id="ray" x1="1672" y1="0" x2="1050" y2="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${HOT}" stop-opacity=".55"/><stop offset=".35" stop-color="${LIME}" stop-opacity=".22"/><stop offset="1" stop-color="${LIME}" stop-opacity="0"/></linearGradient>
  <linearGradient id="panel" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#18231b"/><stop offset=".55" stop-color="#0e1610"/><stop offset="1" stop-color="#080b09"/></linearGradient>
  <linearGradient id="panelR" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#22321f"/><stop offset=".5" stop-color="#132014"/><stop offset="1" stop-color="#090c0a"/></linearGradient>
  <linearGradient id="edge" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${LIME}" stop-opacity=".05"/><stop offset=".25" stop-color="${LIME}" stop-opacity=".5"/><stop offset=".7" stop-color="${LIME}" stop-opacity=".18"/><stop offset="1" stop-color="${LIME}" stop-opacity="0"/></linearGradient>
  <linearGradient id="floor" x1="0" y1="${HZ}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0d1410"/><stop offset=".25" stop-color="#090d0b"/><stop offset="1" stop-color="#050706"/></linearGradient>
  <linearGradient id="floorX" x1="600" y1="0" x2="1672" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000"/><stop offset=".35" stop-color="#fff"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <mask id="floorM" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#floorX)"/></mask>
  <linearGradient id="reflFade" x1="0" y1="${HZ}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#666"/><stop offset="1" stop-color="#000"/></linearGradient>
  <mask id="reflM" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#reflFade)"/></mask>
  <linearGradient id="hzline" x1="760" y1="0" x2="1672" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${LIME}" stop-opacity="0"/><stop offset=".3" stop-color="${LIME}" stop-opacity=".5"/><stop offset=".55" stop-color="${HOT}" stop-opacity=".8"/><stop offset=".85" stop-color="${LIME}" stop-opacity=".5"/><stop offset="1" stop-color="${LIME}" stop-opacity=".2"/></linearGradient>
  <linearGradient id="r1" x1="${R1[0][0]}" y1="${R1[0][1]}" x2="${R1[3][0]}" y2="${R1[3][1]}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${LIME}" stop-opacity="0"/><stop offset=".18" stop-color="${LIME}" stop-opacity=".35"/><stop offset=".4" stop-color="${LIME}" stop-opacity=".8"/><stop offset=".8" stop-color="${HOT}" stop-opacity=".95"/><stop offset="1" stop-color="${LIME}" stop-opacity=".8"/></linearGradient>
  <linearGradient id="r1hot" x1="${R1[0][0]}" y1="${R1[0][1]}" x2="${R1[3][0]}" y2="${R1[3][1]}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${HOT}" stop-opacity="0"/><stop offset=".22" stop-color="${HOT}" stop-opacity=".25"/><stop offset=".3" stop-color="${WHITE}" stop-opacity=".9"/><stop offset=".4" stop-color="${HOT}" stop-opacity=".35"/><stop offset=".78" stop-color="${HOT}" stop-opacity=".5"/><stop offset=".92" stop-color="${WHITE}" stop-opacity="1"/><stop offset="1" stop-color="${HOT}" stop-opacity=".8"/></linearGradient>
  <linearGradient id="r2" x1="${R2[0][0]}" y1="${R2[0][1]}" x2="${R2[3][0]}" y2="${R2[3][1]}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${LIME}" stop-opacity="0"/><stop offset=".45" stop-color="${LIME}" stop-opacity=".5"/><stop offset=".85" stop-color="${HOT}" stop-opacity=".9"/><stop offset="1" stop-color="${LIME}" stop-opacity=".7"/></linearGradient>
  <linearGradient id="r3" x1="${R3[0][0]}" y1="${R3[0][1]}" x2="${R3[3][0]}" y2="${R3[3][1]}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${EMERALD}" stop-opacity="0"/><stop offset=".35" stop-color="${EMERALD}" stop-opacity=".5"/><stop offset="1" stop-color="${LIME}" stop-opacity=".6"/></linearGradient>
  <radialGradient id="bokeh"><stop offset="0" stop-color="${LIME}" stop-opacity=".55"/><stop offset=".78" stop-color="${LIME}" stop-opacity=".75"/><stop offset=".92" stop-color="${HOT}" stop-opacity=".9"/><stop offset="1" stop-color="${LIME}" stop-opacity="0"/></radialGradient>
  <linearGradient id="textveil" x1="0" y1="0" x2="${W}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#050706" stop-opacity=".96"/><stop offset=".38" stop-color="#060807" stop-opacity=".9"/><stop offset=".47" stop-color="#060807" stop-opacity=".55"/><stop offset=".56" stop-color="#060807" stop-opacity="0"/></linearGradient>
  <linearGradient id="topveil" x1="0" y1="0" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#040504" stop-opacity=".62"/><stop offset=".14" stop-color="#040504" stop-opacity="0"/></linearGradient>
  <linearGradient id="botveil" x1="0" y1="0" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset=".86" stop-color="#040504" stop-opacity="0"/><stop offset="1" stop-color="#040504" stop-opacity=".3"/></linearGradient>
  <radialGradient id="vig" cx="1150" cy="420" r="1250" gradientUnits="userSpaceOnUse"><stop offset=".55" stop-color="#040504" stop-opacity="0"/><stop offset="1" stop-color="#040504" stop-opacity=".75"/></radialGradient>
  <radialGradient id="greenhint" cx="790" cy="470" r="260" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0f2a14" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
</defs>`);

  // 1. base + deep green haze on the right half + warm key source
  p.push(`<rect width="${W}" height="${H}" fill="url(#base)"/>`);
  p.push(`<rect width="${W}" height="${H}" fill="url(#haze)"/>`);

  // 2. backdrop: tall smoked-glass panels behind the card (slightly blurred = depth of field), lime rims
  const panels = [
    [760, 0, 905, 0, 935, HZ, 800, HZ, 'panel', .55],
    [905, 0, 1110, 0, 1120, HZ, 935, HZ, 'panel', .7],
    [1110, 0, 1330, 0, 1320, HZ, 1120, HZ, 'panel', .8],
    [1330, 0, 1520, 0, 1500, HZ, 1320, HZ, 'panelR', .85],
    [1520, 0, 1625, 0, 1615, HZ, 1500, HZ, 'panelR', 1],
    [1625, 0, 1672, 0, 1672, HZ, 1615, HZ, 'panelR', .9],
  ];
  const pg = [];
  for (const [ax, ay, bx, by, cx, cy, dx, dy, g, o] of panels) {
    pg.push(`<polygon points="${ax},${ay} ${bx},${by} ${cx},${cy} ${dx},${dy}" fill="url(#${g})" opacity="${o}"/>`);
  }
  // panel seams: thin dark gaps + lit right rims (the key light is top-right)
  const seams = [[905, 935, .35], [1110, 1120, .45], [1330, 1320, .6], [1520, 1500, .9], [1625, 1615, 1]];
  for (const [x0, x1, o] of seams) {
    pg.push(`<line x1="${x0 - 2}" y1="0" x2="${x1 - 2}" y2="${HZ}" stroke="#020302" stroke-width="5" opacity=".8"/>`);
    pg.push(`<line x1="${x0 + 1}" y1="0" x2="${x1 + 1}" y2="${HZ}" stroke="url(#edge)" stroke-width="1.6" opacity="${o}"/>`);
  }
  p.push(`<g filter="url(#b3)">${pg.join('')}</g>`);
  // glow bleeding out of the brightest seam (right gap, visible on laptop and phone)
  p.push(`<line x1="1522" y1="0" x2="1502" y2="${HZ}" stroke="${LIME}" stroke-width="26" opacity=".1" filter="url(#b22)"/>`);
  p.push(`<line x1="1627" y1="40" x2="1617" y2="${HZ}" stroke="${LIME}" stroke-width="14" opacity=".08" filter="url(#b22)"/>`);

  // 3. key light: warm-tinted source beyond the top-right corner + god-ray shafts angled down-left
  p.push(`<rect width="${W}" height="${H}" fill="url(#warm)"/>`);
  const rays = [[[1700, -30], [1760, 10], [1130, 470], [1060, 430], .3], [[1690, -40], [1720, -20], [1300, 420], [1255, 405], .34], [[1720, 20], [1780, 80], [1420, 560], [1370, 520], .24]];
  p.push(`<g filter="url(#b22)">${rays.map(([a, b, c, d, o]) => `<polygon points="${a} ${b} ${c} ${d}" fill="url(#ray)" opacity="${o}"/>`).join('')}</g>`);

  // 4. backlight halo around the card (strongest top edge and right edge); card interior stays dark
  p.push(`<ellipse cx="${CCX + 20}" cy="${CCY - 40}" rx="470" ry="350" fill="${DEEP}" opacity=".55" filter="url(#b90)"/>`);
  p.push(`<ellipse cx="${CCX + 20}" cy="${CCY - 20}" rx="390" ry="300" fill="${LIME}" opacity=".2" filter="url(#b60)"/>`);
  p.push(`<ellipse cx="${CCX + 60}" cy="${CT + 50}" rx="360" ry="60" fill="${LIME}" opacity=".15" filter="url(#b60)"/>`);
  p.push(`<ellipse cx="${CR + 6}" cy="${CCY - 40}" rx="60" ry="260" fill="${LIME}" opacity=".2" filter="url(#b60)"/>`);
  p.push(`<ellipse cx="${CR - 10}" cy="${CT + 70}" rx="140" ry="90" fill="${HOT}" opacity=".14" filter="url(#b60)"/>`);
  p.push(`<rect x="${CL + 10}" y="${CT + 10}" width="${CR - CL - 20}" height="${CB - CT - 20}" rx="24" fill="#0a0f0a" opacity=".85" filter="url(#b22)"/>`);

  // 5. glossy floor: plane, horizon sheen, contact shadow, blurred reflections of the halo and the card light
  p.push(`<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#floor)" mask="url(#floorM)"/>`);
  p.push(`<line x1="760" y1="${HZ}" x2="1672" y2="${HZ}" stroke="url(#hzline)" stroke-width="1.1" opacity=".55" filter="url(#soft)"/>`);
  p.push(`<line x1="760" y1="${HZ}" x2="1672" y2="${HZ}" stroke="${LIME}" stroke-width="10" opacity=".08" filter="url(#b12)"/>`);
  p.push(`<ellipse cx="${CCX}" cy="${CB + 12}" rx="380" ry="16" fill="#000" opacity=".75" filter="url(#b12)"/>`);
  const refl = [];
  refl.push(`<rect x="${CL + 6}" y="${HZ}" width="${CR - CL - 12}" height="120" fill="#020302" opacity=".55" filter="url(#b12)"/>`);
  refl.push(`<line x1="${CL + 40}" y1="${HZ + 9}" x2="${CR - 30}" y2="${HZ + 9}" stroke="${LIME}" stroke-width="2" opacity=".28" filter="url(#b3)"/>`);
  refl.push(`<line x1="${CL + 120}" y1="${HZ + 9}" x2="${CR - 80}" y2="${HZ + 9}" stroke="${HOT}" stroke-width=".8" opacity=".35"/>`);
  refl.push(`<ellipse cx="${CCX + 20}" cy="${HZ + 90}" rx="430" ry="120" fill="${LIME}" opacity=".13" filter="url(#b60)"/>`);
  refl.push(`<ellipse cx="${CCX}" cy="${HZ + 40}" rx="330" ry="34" fill="${HOT}" opacity=".12" filter="url(#b22)"/>`);
  refl.push(`<ellipse cx="1280" cy="${HZ + 120}" rx="320" ry="50" fill="${LIME}" opacity=".1" filter="url(#b36)"/>`);
  refl.push(`<ellipse cx="${CR + 10}" cy="${HZ + 110}" rx="26" ry="140" fill="${LIME}" opacity=".14" filter="url(#b22)"/>`);
  // vertical streak reflections of the panel seams (wet-glass)
  for (const [x, o] of [[1620, .16], [1320, .08], [1120, .06], [1500, .1]]) refl.push(`<rect x="${x - 5}" y="${HZ}" width="10" height="200" fill="${LIME}" opacity="${o}" filter="url(#b12)"/>`);
  p.push(`<g mask="url(#reflM)">${refl.join('')}</g>`);

  // 6. ribbons (satin bundle of strands + glow + hot core), reflections on the floor first
  const ribbon = (P, n, spread, grad, hotGrad, glowW, glowO, wide) => {
    const g = [];
    g.push(`<path d="${pd(P)}" stroke="${EMERALD}" stroke-width="${glowW * 1.8}" fill="none" opacity="${glowO * .6}" filter="url(#b36)"/>`);
    g.push(`<path d="${pd(P)}" stroke="${LIME}" stroke-width="${glowW}" fill="none" opacity="${glowO}" filter="url(#b22)"/>`);
    // satin body: soft filled band between the outer strands
    const a = strand(P, -n / 2, spread), b = strand(P, n / 2, spread);
    const band = `${pd(a)} L${f(b[3][0])} ${f(b[3][1])} C${f(b[2][0])} ${f(b[2][1])} ${f(b[1][0])} ${f(b[1][1])} ${f(b[0][0])} ${f(b[0][1])} Z`;
    g.push(`<path d="${band}" fill="url(#${grad})" opacity="${wide}" filter="url(#b6)"/>`);
    // satin cross-profile: hot top edge, dark body, a broad soft sheen, dim lower edge
    const s = [], gs = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), prof = (e) => Math.max(.95 * gs(e, 0, .07), .5 * gs(e, .58, .16), .32 * gs(e, 1, .06), .07);
    for (let i = 0; i <= n; i++) {
      const o = i - n / 2, e = i / n;
      s.push(`<path d="${pd(strand(P, o, spread))}" stroke="url(#${grad})" stroke-width="1.5" fill="none" opacity="${f(prof(e))}"/>`);
    }
    g.push(`<g filter="url(#soft)">${s.join('')}</g>`);
    const hotP = strand(P, -n / 2 + 1.2, spread);
    g.push(`<path d="${pd(hotP)}" stroke="url(#${hotGrad})" stroke-width="5" fill="none" opacity=".45" filter="url(#b3)"/>`);
    g.push(`<path d="${pd(hotP)}" stroke="url(#${hotGrad})" stroke-width="1.3" fill="none"/>`);
    return g.join('');
  };
  // floor reflection of the main ribbon (shifted down, blurred, faded)
  p.push(`<g mask="url(#reflM)"><path d="${pd(strand(R1, 14, [1.5, 1.5, 1.5, 1.5]))}" stroke="url(#r1)" stroke-width="40" fill="none" opacity=".18" filter="url(#b22)"/></g>`);
  p.push(`<g mask="url(#reflM)"><g transform="translate(0 ${2 * HZ}) scale(1 -1)" filter="url(#b6)" opacity=".4"><path d="${pd(R1)}" stroke="url(#r1)" stroke-width="22" fill="none" opacity=".5"/><path d="${pd(strand(R1, -13, [1.2, 1.3, 1.6, 1.6]))}" stroke="${HOT}" stroke-width="3" fill="none" opacity=".6"/></g></g>`);
  p.push(`<path d="${pd(R3)}" stroke="url(#r3)" stroke-width="40" fill="none" opacity=".12" filter="url(#b36)"/>`);
  p.push(`<path d="${pd(R3)}" stroke="url(#r3)" stroke-width="1.2" fill="none" opacity=".55" filter="url(#soft)"/>`);
  p.push(ribbon(R2, 26, [1.2, 1.6, 2.2, 2.8], 'r2', 'r2', 44, .2, .06));
  p.push(ribbon(strand(R1, -26, [.3, .6, .9, 1.4]), 10, [.9, .9, 1.1, 1.2], 'r1', 'r1', 14, .12, .04));
  p.push(ribbon(R1, 26, [1.2, 1.3, 1.6, 1.6], 'r1', 'r1hot', 40, .2, .06));

  // comet sparks riding the main ribbon (one near x 820, one where it leaves at the right edge)
  const comet = (t, len, s) => {
    const [x, y] = bez(R1, t), [x2, y2] = bez(R1, t + .002); const ang = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI;
    return `<g transform="translate(${f(x)} ${f(y - 6)}) rotate(${f(ang)})"><ellipse cx="${-len / 2}" cy="0" rx="${len / 2}" ry="${1.6 * s}" fill="${HOT}" opacity=".55" filter="url(#b3)"/><ellipse cx="${-len / 3}" cy="0" rx="${len / 3}" ry="${.6 * s}" fill="${WHITE}" opacity=".85"/><circle r="${12 * s}" fill="${LIME}" opacity=".25" filter="url(#b6)"/><circle r="${2.4 * s}" fill="${WHITE}"/></g>`;
  };
  p.push(comet(.34, 90, 1), comet(.8, 70, 1));

  // 7. bokeh (large, soft, out of focus) around the card's right and bottom edges
  const bk = [[1626, 300, 58, .08], [1650, 640, 84, .07], [1560, 820, 46, .06], [1010, 800, 62, .05], [1300, 905, 96, .05], [1700, 470, 40, .09], [960, 90, 70, .04], [1450, 60, 52, .05]];
  p.push(`<g filter="url(#b6)">${bk.map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#bokeh)" opacity="${o}"/>`).join('')}</g>`);
  // fine dust specks around the card (never on the text column)
  const dust = [];
  for (let i = 0, n = 0; i < 300 && n < 26; i++) {
    const x = 780 + rnd() * (W - 790), y = 110 + rnd() * (H - 140);
    const inCard = x > CL - 10 && x < CR + 10 && y > CT - 10 && y < CB + 10;
    if (inCard || (y > 770 && y < 900 && x < 1500 && rnd() < .7)) continue;
    n++; const r = .6 + rnd() * 1.3;
    dust.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 3)}" fill="${LIME}" opacity=".08"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${rnd() < .4 ? HOT : LIME}" opacity="${f(.3 + rnd() * .5)}"/>`);
  }
  p.push(dust.join(''));
  // soft 4-point glints (three only)
  const glint = (x, y, s, o) => `<g opacity="${o}"><circle cx="${x}" cy="${y}" r="${18 * s}" fill="${LIME}" opacity=".22" filter="url(#b6)"/><ellipse cx="${x}" cy="${y}" rx="${24 * s}" ry="${.9 * s}" fill="${WHITE}" opacity=".6" filter="url(#soft)"/><ellipse cx="${x}" cy="${y}" rx="${.9 * s}" ry="${15 * s}" fill="${WHITE}" opacity=".5" filter="url(#soft)"/><circle cx="${x}" cy="${y}" r="${2.2 * s}" fill="${WHITE}"/></g>`;
  p.push(glint(1612, 218, 1.1, .85), glint(1594, 136, .8, .7), glint(1658, 560, 1, .8));

  // 8. readability: text-column veil with a faint green hint at its edge, nav + bottom veils, vignette, brushed texture
  p.push(`<rect width="${W}" height="${H}" fill="url(#textveil)"/>`);
  p.push(`<rect width="${W}" height="${H}" fill="url(#greenhint)"/>`);
  p.push(`<rect width="${W}" height="${H}" fill="url(#topveil)"/><rect width="${W}" height="${H}" fill="url(#botveil)"/><rect width="${W}" height="${H}" fill="url(#vig)"/>`);
  p.push(`<rect width="${W}" height="${H}" filter="url(#brushed)" opacity=".5"/>`);
  p.push(`</svg>`);
  return p.join('\n');
}

const pi = process.argv.indexOf('--preview');
if (pi > 0) {
  const t0 = Date.now();
  const w = Number(process.argv[pi + 2] || 1672);
  await sharp(Buffer.from(svg()), { density: 72 * w / W, limitInputPixels: false }).resize({ width: w, height: Math.round(w * H / W), fit: 'fill' }).removeAlpha().png().toFile(process.argv[pi + 1]);
  console.log('preview written', process.argv[pi + 1], ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
