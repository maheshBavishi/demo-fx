// Contact hero background candidate "stream" (Direction B, particle data stream; closest to Indices / Forex / Home).
// A green nebula behind the message card, a key light from the top right, a glowing platform disc the card stands on,
// flowing lime particle streams sweeping from lower-left up to the right edge under the card, faint rising chart lines,
// a glossy floor with a blurred reflection, sparse glints, and a near-black text bay on the left.
// Same box as v2 (1672 x 941; card x 887-1580, y 133-700; text x 100-708).
// Usage (from fxlyf-next-source):  node scripts/_cand/stream.mjs --preview <file.png> [width]
import sharp from 'sharp';

const W = 1672, H = 941;
const LIME = '#c5ed51', HOT = '#e4ff8a', WHITE = '#f8ffe6', DEEP = '#2f4a12', EMERALD = '#1f9a57';

function seeded(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const f = (n) => +n.toFixed(2);

// cubic bezier helpers
const bz = (P, t) => { const u = 1 - t; return [
  u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0],
  u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1]]; };
const bzd = (P, t) => { const u = 1 - t; return [
  3 * u * u * (P[1][0] - P[0][0]) + 6 * u * t * (P[2][0] - P[1][0]) + 3 * t * t * (P[3][0] - P[2][0]),
  3 * u * u * (P[1][1] - P[0][1]) + 6 * u * t * (P[2][1] - P[1][1]) + 3 * t * t * (P[3][1] - P[2][1])]; };
const bpath = (P) => `M${f(P[0][0])} ${f(P[0][1])} C${f(P[1][0])} ${f(P[1][1])} ${f(P[2][0])} ${f(P[2][1])} ${f(P[3][0])} ${f(P[3][1])}`;

// the stream family: main ribbon from lower-left, dipping along the floor under the card, rising to the right edge
const MAIN = [[440, 985], [880, 770], [1260, 790], [1700, 500]];
function strand(k) { // k in [-1, 1]: offset of each strand; spread opens toward the right
  return [[MAIN[0][0] + k * 50, MAIN[0][1] + k * 16], [MAIN[1][0] + k * 30, MAIN[1][1] + k * 40],
    [MAIN[2][0] - k * 60, MAIN[2][1] + k * 90], [MAIN[3][0], MAIN[3][1] + k * 190]];
}

export function svg() {
  const rnd = seeded(20261201);
  const p = [];
  const blur = (id, d) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${d}"/></filter>`;
  p.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
  p.push(`<defs>
  ${blur('s1', 1.1)}${blur('s2', 2.2)}${blur('b4', 4)}${blur('b8', 8)}${blur('b16', 16)}${blur('b30', 30)}${blur('b50', 50)}${blur('b80', 80)}
  <filter id="vstretch" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="26 14"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .78  0 0 0 0 .86  0 0 0 0 .74  0 0 0 -2.2 1.32"/>
  </filter>
  <filter id="brushed" x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
    <feTurbulence type="fractalNoise" baseFrequency=".002 .22" numOctaves="2" seed="3" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .6  0 0 0 0 .7  0 0 0 0 .62  0 0 0 -1.6 .95"/>
  </filter>
  <filter id="nebula" x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
    <feTurbulence type="fractalNoise" baseFrequency=".0026 .0042" numOctaves="4" seed="11" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .07  0 0 0 0 .36  0 0 0 0 .17  2.6 0 0 0 -1.0" result="c"/>
    <feGaussianBlur in="c" stdDeviation="10"/>
  </filter>
  <filter id="wisps" x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
    <feTurbulence type="turbulence" baseFrequency=".0024 .0058" numOctaves="5" seed="23" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .77  0 0 0 0 .93  0 0 0 0 .32  -3.4 0 0 0 1.02" result="c"/>
    <feGaussianBlur in="c" stdDeviation="2.4"/>
  </filter>
  <linearGradient id="base" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#050706"/><stop offset=".6" stop-color="#080b09"/><stop offset="1" stop-color="#0a0d0b"/></linearGradient>
  <radialGradient id="neb" cx="1320" cy="330" r="760" gradientUnits="userSpaceOnUse" gradientTransform="translate(1320 330) scale(1 .78) translate(-1320 -330)">
    <stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#9a9a9a"/><stop offset=".8" stop-color="#222"/><stop offset="1" stop-color="#000"/></radialGradient>
  <mask id="nebm" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#neb)"/></mask>
  <radialGradient id="haze" cx="1300" cy="300" r="820" gradientUnits="userSpaceOnUse" gradientTransform="translate(1300 300) scale(1 .72) translate(-1300 -300)">
    <stop offset="0" stop-color="#1c3a18" stop-opacity=".95"/><stop offset=".35" stop-color="#14301a" stop-opacity=".7"/><stop offset=".7" stop-color="#0c1d10" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <radialGradient id="halo" cx="1236" cy="360" r="560" gradientUnits="userSpaceOnUse" gradientTransform="translate(1236 360) scale(1 .78) translate(-1236 -360)">
    <stop offset="0" stop-color="${LIME}" stop-opacity="0"/><stop offset=".5" stop-color="${LIME}" stop-opacity="0"/><stop offset=".6" stop-color="${LIME}" stop-opacity=".3"/><stop offset=".7" stop-color="${LIME}" stop-opacity=".14"/><stop offset=".82" stop-color="${DEEP}" stop-opacity=".14"/><stop offset="1" stop-color="#12200c" stop-opacity="0"/></radialGradient>
  <linearGradient id="ray" x1="1672" y1="0" x2="1050" y2="520" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#eef7b0" stop-opacity=".9"/><stop offset=".35" stop-color="${LIME}" stop-opacity=".45"/><stop offset="1" stop-color="${LIME}" stop-opacity="0"/></linearGradient>
  <linearGradient id="floor" x1="0" y1="700" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0d120e"/><stop offset=".25" stop-color="#080b09"/><stop offset="1" stop-color="#050605"/></linearGradient>
  <linearGradient id="horizon" x1="0" y1="0" x2="1" y2="0"><stop offset=".38" stop-color="${LIME}" stop-opacity="0"/><stop offset=".62" stop-color="${LIME}" stop-opacity=".35"/><stop offset=".86" stop-color="${HOT}" stop-opacity=".5"/><stop offset="1" stop-color="${LIME}" stop-opacity=".2"/></linearGradient>
  <radialGradient id="disc" cx="1236" cy="726" r="440" gradientUnits="userSpaceOnUse" gradientTransform="translate(1236 726) scale(1 .095) translate(-1236 -726)">
    <stop offset="0" stop-color="#16300f" stop-opacity=".8"/><stop offset=".7" stop-color="#0f220c" stop-opacity=".7"/><stop offset=".95" stop-color="${LIME}" stop-opacity=".22"/><stop offset="1" stop-color="${HOT}" stop-opacity=".0"/></radialGradient>
  <linearGradient id="rim" x1="800" y1="0" x2="1676" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${LIME}" stop-opacity=".15"/><stop offset=".35" stop-color="${HOT}" stop-opacity=".85"/><stop offset=".55" stop-color="${WHITE}" stop-opacity=".95"/><stop offset=".8" stop-color="${HOT}" stop-opacity=".8"/><stop offset="1" stop-color="${LIME}" stop-opacity=".2"/></linearGradient>
  <linearGradient id="streamfade" x1="380" y1="0" x2="1100" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000"/><stop offset=".45" stop-color="#555"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <mask id="sfade" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#streamfade)"/></mask>
  <linearGradient id="reflfade" x1="0" y1="712" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#555"/><stop offset="1" stop-color="#000"/></linearGradient>
  <mask id="refl" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#reflfade)"/></mask>
  <linearGradient id="leftveil" x1="0" y1="0" x2="${W}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#050706" stop-opacity=".92"/><stop offset=".3" stop-color="#050706" stop-opacity=".78"/><stop offset=".44" stop-color="#050706" stop-opacity=".4"/><stop offset=".55" stop-color="#050706" stop-opacity="0"/></linearGradient>
  <linearGradient id="topveil" x1="0" y1="0" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#040504" stop-opacity=".55"/><stop offset=".13" stop-color="#040504" stop-opacity="0"/></linearGradient>
  <radialGradient id="vig" cx="1150" cy="420" r="1250" gradientUnits="userSpaceOnUse"><stop offset=".55" stop-color="#040504" stop-opacity="0"/><stop offset="1" stop-color="#040504" stop-opacity=".75"/></radialGradient>
  <linearGradient id="botveil" x1="0" y1="0" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset=".84" stop-color="#040504" stop-opacity="0"/><stop offset="1" stop-color="#040504" stop-opacity=".6"/></linearGradient>
</defs>`);

  // 1. base, faint brushed texture, green haze on the right
  p.push(`<rect width="${W}" height="${H}" fill="url(#base)"/>`);
  p.push(`<rect width="${W}" height="${H}" filter="url(#brushed)" opacity=".05"/>`);
  p.push(`<rect width="${W}" height="${H}" fill="url(#haze)"/>`);

  // 2. nebula clouds (noise) concentrated behind the card, plus a deep emerald undertone
  p.push(`<g mask="url(#nebm)"><rect width="${W}" height="${H}" filter="url(#nebula)" opacity=".6"/><rect width="${W}" height="${H}" filter="url(#wisps)" opacity=".22"/></g>`);
  p.push(`<ellipse cx="1420" cy="250" rx="420" ry="260" fill="${EMERALD}" opacity=".10" filter="url(#b80)"/>`);

  // 3. backdrop: faint rising chart lines (blurred, out of focus)
  const chart = (x0, y0, x1, y1, n, jit, seed) => {
    const r = seeded(seed); const pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + (r() - .5) * jit * (i % 2 ? 1 : -.6)]); }
    return 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L');
  };
  const c1 = chart(720, 600, 1672, 160, 46, 34, 5);   // behind the card, peeks in the gap column and right edge
  const c2 = chart(1330, 905, 1672, 640, 22, 26, 9);  // on the floor, bottom-right (Indices-style)
  p.push(`<path d="${c1}" stroke="${LIME}" stroke-width="9" opacity=".05" fill="none" filter="url(#b8)"/><path d="${c1}" stroke="${LIME}" stroke-width="1.2" opacity=".2" fill="none" filter="url(#s2)" stroke-linejoin="round"/>`);
  p.push(`<path d="${c2}" stroke="${LIME}" stroke-width="10" opacity=".08" fill="none" filter="url(#b8)"/><path d="${c2}" stroke="${HOT}" stroke-width="1.2" opacity=".42" fill="none" filter="url(#s1)" stroke-linejoin="round"/>`);

  // 3b. out-of-focus backdrop architecture: tall smoked-glass light bars at the right edge
  p.push(`<g filter="url(#b8)">${[[1598, 18, .07], [1628, 10, .1], [1652, 14, .06]].map(([x, w, o]) => `<rect x="${x}" y="120" width="${w}" height="560" fill="${LIME}" opacity="${o}"/>`).join('')}</g>`);
  // star-dust inside the nebula (fine, dim) so the cloud reads as a particle field
  { const r = seeded(77), d = [];
    for (let i = 0, n = 0; i < 900 && n < 140; i++) {
      const x = 800 + r() * 872, y = r() * 941; const dx = (x - 1300) / 700, dy = (y - 380) / 460;
      if (dx * dx + dy * dy > 1 || r() > 1 - Math.sqrt(dx * dx + dy * dy) * .2 - .1) continue;
      if (y < 105 && x < 1500) continue;
      n++; d.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(.4 + r() * .7)}" fill="${HOT}" opacity="${f(.12 + r() * .35)}"/>`);
    }
    p.push(d.join('')); }

  // 4. key light: god-ray shafts from beyond the top-right corner, warm tint at the source
  const rays = [[[1672, -40], [1700, 60], [1120, 470], [1060, 430], .16], [[1600, -40], [1672, -10], [1250, 400], [1200, 390], .12], [[1700, 140], [1700, 230], [1330, 520], [1290, 500], .1]];
  p.push(`<g filter="url(#b16)">${rays.map(([a, b, c, d, o]) => `<polygon points="${a} ${b} ${c} ${d}" fill="url(#ray)" opacity="${o}"/>`).join('')}</g>`);
  p.push(`<ellipse cx="1660" cy="10" rx="220" ry="130" fill="#e8d48a" opacity=".10" filter="url(#b50)"/><ellipse cx="1672" cy="0" rx="90" ry="60" fill="${HOT}" opacity=".18" filter="url(#b30)"/>`);

  // 5. card backlight halo (rim light just outside the card box, strongest top + right)
  p.push(`<ellipse cx="1236" cy="370" rx="520" ry="390" fill="url(#halo)" filter="url(#b30)"/>`);
  p.push(`<rect x="900" y="124" width="670" height="30" rx="15" fill="${LIME}" opacity=".16" filter="url(#b30)"/>`);
  p.push(`<rect x="1570" y="150" width="40" height="520" rx="16" fill="${LIME}" opacity=".18" filter="url(#b30)"/>`);

  // 6. floor: glossy plane under a soft horizon line
  p.push(`<rect x="0" y="704" width="${W}" height="${H - 704}" fill="url(#floor)" opacity=".75"/>`);
  p.push(`<rect x="0" y="702" width="${W}" height="2" fill="url(#horizon)" opacity=".55" filter="url(#s2)"/>`);
  // floor perspective lines, very faint, only in the right half
  const fl = [];
  for (let i = -9; i <= 9; i++) { const xb = 1236 + i * 210; fl.push(`M${f(1236 + (xb - 1236) * .12)} 706 L${f(xb)} ${H + 40}`); }
  p.push(`<g mask="url(#sfade)"><path d="${fl.join(' ')}" stroke="${LIME}" stroke-opacity=".035" stroke-width="1" fill="none" mask="url(#refl)"/></g>`);

  // 7. reflection on the floor: halo + card glow, vertically stretched and heavily blurred
  p.push(`<g mask="url(#refl)"><ellipse cx="1236" cy="790" rx="380" ry="120" fill="${LIME}" opacity=".13" filter="url(#vstretch)"/><rect x="960" y="712" width="550" height="40" fill="${HOT}" opacity=".1" filter="url(#b16)"/><rect x="1590" y="720" width="50" height="200" fill="${LIME}" opacity=".1" filter="url(#b16)"/></g>`);
  // contact shadow right under the card
  p.push(`<ellipse cx="1236" cy="708" rx="380" ry="12" fill="#000" opacity=".7" filter="url(#b8)"/>`);

  // 8. platform disc the card stands on
  p.push(`<ellipse cx="1236" cy="722" rx="500" ry="50" fill="${LIME}" opacity=".09" filter="url(#b30)"/>`);
  p.push(`<ellipse cx="1236" cy="722" rx="440" ry="38" fill="url(#disc)" opacity=".7"/>`);
  for (const [rx, o] of [[250, .1], [330, .14], [395, .2]]) p.push(`<ellipse cx="1236" cy="722" rx="${rx}" ry="${f(rx * 38 / 440)}" fill="none" stroke="${LIME}" stroke-opacity="${o}" stroke-width=".9"/>`);
  p.push(`<path d="M796 722 A440 38 0 0 0 1676 722" fill="none" stroke="${LIME}" stroke-width="6" opacity=".22" filter="url(#b8)"/>`);
  p.push(`<path d="M796 722 A440 38 0 0 0 1676 722" fill="none" stroke="url(#rim)" stroke-width="1.3" filter="url(#s1)"/>`);
  p.push(`<path d="M796 722 A440 38 0 0 1 1676 722" fill="none" stroke="${LIME}" stroke-opacity=".25" stroke-width="1"/>`);

  // 9. particle streams: flowing strands + comet streaks riding them
  const strands = [];
  for (let i = 0; i < 25; i++) {
    const k = -1 + 2 * i / 24; const P = strand(k);
    const o = f(.06 + .22 * Math.pow(1 - Math.abs(k), 2.4));
    strands.push(`<path d="${bpath(P)}" stroke="${LIME}" stroke-opacity="${o}" stroke-width="${i % 4 === 0 ? 1.1 : .7}" fill="none"/>`);
  }
  const comets = [], dust = [];
  for (let i = 0; i < 260; i++) {
    const k = (rnd() + rnd() + rnd() - 1.5) / 1.2; const P = strand(Math.max(-1, Math.min(1, k)));
    const t = .12 + rnd() * .86; const [x, y] = bz(P, t);
    if (x > W + 10 || y > H + 10) continue;
    if (x < 887 && y < 712) continue;
    const [dx, dy] = bzd(P, t); const L = Math.hypot(dx, dy); const ux = dx / L, uy = dy / L;
    const len = 10 + rnd() * (rnd() < .15 ? 70 : 28), w = .6 + rnd() * .9, a = .35 + rnd() * .6;
    if (rnd() < .5) { // comet: three fading segments behind a bright head
      const seg = (s0, s1, op, sw) => `<path d="M${f(x - ux * len * s0)} ${f(y - uy * len * s0)} L${f(x - ux * len * s1)} ${f(y - uy * len * s1)}" stroke="${LIME}" stroke-opacity="${f(op)}" stroke-width="${f(sw)}" stroke-linecap="round"/>`;
      comets.push(seg(0, .33, a * .8, w) + seg(.33, .66, a * .4, w * .8) + seg(.66, 1, a * .15, w * .6) + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(w * 1.1)}" fill="${HOT}" opacity="${f(Math.min(1, a + .2))}"/>`);
    } else dust.push(`<circle cx="${f(x + (rnd() - .5) * 10)}" cy="${f(y + (rnd() - .5) * 10)}" r="${f(.5 + rnd() * .9)}" fill="${LIME}" opacity="${f(.25 + rnd() * .5)}"/>`);
  }
  const S = bpath(MAIN);
  p.push(`<g mask="url(#sfade)">`);
  p.push(`<path d="${S}" stroke="${LIME}" stroke-width="40" opacity=".08" fill="none" filter="url(#b30)"/>`);
  p.push(`<g filter="url(#s1)">${strands.join('')}</g>`);
  p.push(`<path d="${S}" stroke="${LIME}" stroke-width="6" opacity=".4" fill="none" filter="url(#b4)"/>`);
  p.push(`<path d="${S}" stroke="${HOT}" stroke-width="1.6" opacity=".95" fill="none" filter="url(#s1)"/>`);
  p.push(`<path d="${S}" stroke="${WHITE}" stroke-width=".6" opacity=".8" fill="none"/>`);
  p.push(`<g filter="url(#b4)" opacity=".7">${comets.slice(0, 18).join('')}</g>${comets.join('')}${dust.join('')}`);
  // comet sparks on the main ribbon
  for (const t of [.3, .64]) {
    const [x, y] = bz(MAIN, t); const [dx, dy] = bzd(MAIN, t); const L = Math.hypot(dx, dy); const ux = dx / L, uy = dy / L;
    p.push(`<path d="M${f(x)} ${f(y)} L${f(x - ux * 120)} ${f(y - uy * 120)}" stroke="${HOT}" stroke-width="3" opacity=".55" stroke-linecap="round" filter="url(#b4)"/>`);
    p.push(`<circle cx="${f(x)}" cy="${f(y)}" r="16" fill="${LIME}" opacity=".35" filter="url(#b8)"/><circle cx="${f(x)}" cy="${f(y)}" r="2.6" fill="${WHITE}"/>`);
  }
  p.push(`</g>`);

  // 10. bokeh discs and fine dust around the card's right and bottom edges
  const bok = [[1630, 300, 60, .08], [1610, 610, 44, .1], [1500, 860, 90, .06], [1050, 880, 70, .05], [1655, 820, 110, .05], [900, 760, 40, .06], [1400, 70, 50, .05]];
  p.push(bok.map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${LIME}" opacity="${o}" filter="url(#b8)"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${HOT}" stroke-opacity="${f(o * .8)}" stroke-width="1.5" filter="url(#s2)"/>`).join(''));
  const specks = [];
  for (let i = 0, n = 0; i < 300 && n < 28; i++) {
    const x = 760 + rnd() * 912, y = 30 + rnd() * 900;
    if (x > 870 && x < 1595 && y > 120 && y < 712) continue; // behind the card: pointless
    if (x < 887 && y < 712) continue;
    if (y < 110 && x < 1500) continue; // nav band calm
    n++; specks.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(.6 + rnd() * 1.2)}" fill="${HOT}" opacity="${f(.25 + rnd() * .5)}"/>`);
  }
  p.push(specks.join(''));

  // 11. soft 4-point glints (three)
  const glint = (x, y, s, o) => `<circle cx="${x}" cy="${y}" r="${14 * s}" fill="${LIME}" opacity="${f(.22 * o)}" filter="url(#b8)"/><g filter="url(#s1)" opacity="${o}"><ellipse cx="${x}" cy="${y}" rx="${18 * s}" ry=".7" fill="${WHITE}" opacity=".6"/><ellipse cx="${x}" cy="${y}" rx=".7" ry="${13 * s}" fill="${WHITE}" opacity=".6"/></g><circle cx="${x}" cy="${y}" r="${2 * s}" fill="${WHITE}" opacity="${o}"/>`;
  p.push(glint(1612, 640, 1.1, .85) + glint(1452, 92, .8, .6) + glint(1676 - 70, 230, .7, .55));

  // 12. grain, veils, vignette (text bay, nav band, bottom-left corner)
  p.push(`<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".06"/>`);
  p.push(`<rect width="${W}" height="${H}" fill="url(#leftveil)"/><rect width="${W}" height="${H}" fill="url(#topveil)"/><rect width="${W}" height="${H}" fill="url(#vig)"/><rect width="${W}" height="${H}" fill="url(#botveil)"/>`);
  p.push(`</svg>`);
  return p.join('\n');
}

const pi = process.argv.indexOf('--preview');
if (pi > 0) {
  const w = Number(process.argv[pi + 2] || 1672), t0 = Date.now();
  await sharp(Buffer.from(svg()), { density: 72 * w / W, limitInputPixels: false }).resize({ width: w, height: Math.round(w * H / W), fit: 'fill' }).removeAlpha().png().toFile(process.argv[pi + 1]);
  console.log('preview written', process.argv[pi + 1], ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
