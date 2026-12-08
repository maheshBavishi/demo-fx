// Home hero: an extra light layer over the owner's wave picture (fx-bg/hero/hero-base.webp, painted by fx-bg.css on the
// hero's ::before) - 2026-11-30, owner: "add more animation into home page background".
// ONE 2D canvas, additive only (it never draws anything dark), placed UNDER the live candle chart (.fx-bg) and under the
// F logo and the text, so the chart is never covered or dimmed and the F keeps all its pointer interaction.
// Everything is placed in the ARTWORK's coordinates (1655x950 design source, measured crests) and mapped the way the
// picture is (cover, 50% 100%; the phone file has the same aspect), so the light stays on the waves at any screen shape:
//   E1 light runners: bright heads with lime/silver tails travelling up the wave crests in turn;
//   E2 the crossing point of the silver edge and the lime crest breathes, and flares (streak + star + ripple) when a runner passes;
//   E3 soft haze breathing in the glow areas; E4 a broad light sweep along the upper lime crest now and then;
//   E5 dust motes and a few bokeh drifting with the flow over the waves; E6 rare light streaks in the top-right sky.
// The light copies the picture's own CSS shading (text shade / phone veil / bottom fade) and fades out near the headline,
// buttons and stats, and around the F. Paused off screen, in hidden tabs, while a page change is held; drawn at 30 fps
// (15 fps while the page scrolls); a governor drops the extras when frames are slow; reduced motion = one still frame. Single file, no imports (fx-bg/*.js is cached for a day).
const SECTION = '.herobanner-module-scss-module__Xvyr4a__herobanner';
const CONTENT_ALIGN = '[class*="__contentAlignment"]';
const ART_W = 1655, ART_H = 950;

// ---- measured crests (artwork px), all running left to right, uphill like the market
const WHITE_PTS = [[300, 907], [350, 887], [400, 869], [450, 849], [500, 833], [550, 818], [600, 805], [650, 795], [700, 786], [750, 780], [800, 776], [850, 771], [900, 767], [950, 762], [1000, 755], [1050, 749], [1100, 743], [1150, 741], [1200, 727], [1250, 711], [1300, 698], [1350, 689], [1400, 682], [1450, 678], [1500, 675], [1550, 676], [1600, 681], [1655, 689]];
const TAIL_FROM_1200 = WHITE_PTS.slice(WHITE_PTS.findIndex((p) => p[0] === 1200));
// 2026-11-30 glitch fix: WHITE used to dip to (1140,748) and jump back up before the crossing (runners wobbled there); it now
// rises smoothly through (1150,741) into the shared tail. LIME keeps its own measured points into the crossing.
const STRANDS = {
  WHITE: WHITE_PTS,
  LIME: [[550, 943], [600, 926], [650, 911], [700, 898], [750, 886], [800, 875], [850, 862], [900, 848], [950, 830], [1000, 810], [1050, 788], [1100, 765], [1140, 748], [1160, 741]].concat(TAIL_FROM_1200),
  UPPER: [[600, 770], [650, 755], [700, 736], [750, 720], [800, 706], [850, 692], [900, 681], [950, 672], [1000, 665], [1050, 660], [1100, 657], [1150, 658], [1200, 660], [1250, 656], [1280, 642], [1300, 633], [1350, 611], [1400, 593], [1450, 577], [1500, 565], [1550, 555], [1600, 546], [1655, 540]],
  LOW: [[1100, 936], [1150, 913], [1200, 891], [1250, 873], [1300, 850], [1350, 828], [1400, 809], [1450, 791], [1500, 775], [1550, 762], [1600, 750], [1655, 740]],
  STRAND: [[650, 666], [700, 652], [750, 641], [800, 632], [850, 624], [900, 617], [950, 603], [1000, 590], [1050, 575], [1100, 564], [1150, 554], [1200, 543], [1250, 530], [1300, 515], [1350, 500], [1400, 487], [1450, 474], [1500, 463], [1550, 459], [1600, 462], [1655, 470]],
  ARC: [[1350, 461], [1400, 442], [1450, 426], [1500, 411], [1550, 395], [1600, 382], [1655, 372]],
  TOP: [[1500, 240], [1550, 231], [1600, 223], [1655, 214]],
};
const CROSS = [1150, 744], GLOW_A = [1180, 735], GLOW_B = [1450, 590], TEAL_FLOOR = [1500, 880];

// ---- geometry: Catmull-Rom through the measured points, sampled every ~3 px, with arc length
function sampleStrand(pts) {
  const out = [];
  const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 3));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const c = (a, b, cc, d) => 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
      out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1].slice());
  const len = new Float64Array(out.length);
  for (let i = 1; i < out.length; i++) len[i] = len[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]);
  return { pts: out, len, total: len[len.length - 1], d0: 0, d1: len[len.length - 1] };
}
const PATHS = {};
for (const k of Object.keys(STRANDS)) PATHS[k] = sampleStrand(STRANDS[k]);
const PK = Object.keys(PATHS);
// the ripple at CROSS lies along the silver edge (its tangent there), not at a fixed tilt
const RING_TILT = (() => { const P = PATHS.WHITE.pts; let bi = 0, bd = 1e9; P.forEach((p, i) => { const d = Math.hypot(p[0] - CROSS[0], p[1] - CROSS[1]); if (d < bd) { bd = d; bi = i; } }); const a = P[Math.max(0, bi - 6)], b = P[Math.min(P.length - 1, bi + 6)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); })();
/** point + unit normal at arc length d, written into AL (no allocation in the frame loop) */
const AL = [0, 0, 0, 0];
function along(path, d) {
  const L = path.len, P = path.pts;
  d = d < 0 ? 0 : d > path.total ? path.total : d;
  let lo = 0, hi = L.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] <= d) lo = m; else hi = m; }
  const f = (d - L[lo]) / Math.max(1e-6, L[hi] - L[lo]);
  const dx = P[hi][0] - P[lo][0], dy = P[hi][1] - P[lo][1], l = Math.hypot(dx, dy) || 1;
  AL[0] = P[lo][0] + dx * f; AL[1] = P[lo][1] + dy * f; AL[2] = -dy / l; AL[3] = dx / l;
  return AL;
}

// ---- seeded randomness (same picture on every visit)
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---- sprites (drawn once)
function sprite(size, stops) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), r = size / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
  for (const [o, col] of stops) gr.addColorStop(o, col);
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return c;
}
let SPR = null;
function sprites() {
  if (SPR) return SPR;
  SPR = {
    dot: sprite(64, [[0, 'rgba(255,255,255,1)'], [0.16, 'rgba(242,255,224,.95)'], [0.42, 'rgba(198,242,78,.38)'], [1, 'rgba(160,220,60,0)']]),
    lime: sprite(64, [[0, 'rgba(226,255,160,.9)'], [0.35, 'rgba(198,242,78,.45)'], [1, 'rgba(150,210,50,0)']]),
    silver: sprite(64, [[0, 'rgba(245,250,248,.9)'], [0.35, 'rgba(225,235,230,.42)'], [1, 'rgba(190,205,200,0)']]),
    bokeh: sprite(64, [[0, 'rgba(190,240,120,.55)'], [0.55, 'rgba(150,225,110,.36)'], [0.8, 'rgba(70,170,120,.12)'], [1, 'rgba(16,107,92,0)']]),
    glow: sprite(256, [[0, 'rgba(214,250,120,.55)'], [0.25, 'rgba(198,242,78,.22)'], [0.6, 'rgba(120,190,60,.07)'], [1, 'rgba(60,120,40,0)']]),
    sglow: sprite(256, [[0, 'rgba(235,245,240,.5)'], [0.25, 'rgba(210,225,220,.2)'], [0.6, 'rgba(150,170,165,.06)'], [1, 'rgba(100,120,115,0)']]),
    haze: sprite(256, [[0, 'rgba(150,215,90,.22)'], [0.5, 'rgba(60,150,100,.09)'], [1, 'rgba(16,107,92,0)']]),
    teal: sprite(256, [[0, 'rgba(30,150,125,.24)'], [0.5, 'rgba(16,107,92,.1)'], [1, 'rgba(8,60,52,0)']]),
    // soft ripple ring (2026-11-30 glitch fix: the ripple was a crisp 1.4-2 px stroked ellipse that looked like a CG overlay)
    ring: sprite(256, [[0, 'rgba(198,242,78,0)'], [0.62, 'rgba(198,242,78,0)'], [0.8, 'rgba(206,246,110,.38)'], [0.88, 'rgba(226,255,170,.55)'], [0.95, 'rgba(198,242,78,.2)'], [1, 'rgba(160,220,60,0)']]),
    // NEW-FX sprites start
    aur: sprite(128, [[0, 'rgba(150,235,140,.34)'], [0.45, 'rgba(70,190,130,.14)'], [1, 'rgba(16,107,92,0)']]),
    star: sprite(32, [[0, 'rgba(255,255,255,1)'], [0.22, 'rgba(236,250,230,.7)'], [0.55, 'rgba(200,235,170,.14)'], [1, 'rgba(180,220,150,0)']]),
    // NEW-FX sprites end
  };
  return SPR;
}

// ---- stats (window.__fxHomeMotion.stats): draw time per frame
const DT = new Float32Array(600);
let dtN = 0, dtI = 0, mounts = 0, live = false, runningNow = false, degradedNow = false, gapEma = 0, dmixNow = 0;
const G = window;
function statsNow() {
  const n = Math.min(dtN, DT.length), a = Array.from(DT.subarray(0, n)).sort((x, y) => x - y);
  const avg = n ? a.reduce((s, v) => s + v, 0) / n : 0;
  return { frames: dtN, avgMs: +avg.toFixed(3), p95Ms: n ? +a[Math.min(n - 1, Math.floor(n * 0.95))].toFixed(3) : 0, maxMs: n ? +a[n - 1].toFixed(3) : 0, mounts, live, running: runningNow, degraded: degradedNow, degradeMix: +dmixNow.toFixed(3), gapEmaMs: +gapEma.toFixed(1) };
}

/** mounts the animation in `layer` (.fxh holding .fxh__canvas) inside `section`; returns { go, stop } */
function mountCanvas(layer, section) {
  const cv = layer.querySelector('.fxh__canvas');
  const ctx = cv.getContext('2d', { alpha: true });
  if (!ctx) return { go() {}, stop() {} };
  const S = sprites();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const narrowQ = matchMedia('(max-width: 1024px)');
  const coarse = matchMedia('(pointer: coarse)').matches;
  let phone = false, tablet = false;
  seed = 11;

  // ---- pools (allocated once)
  const MAX_MOTES = 70, MAX_BOKEH = 10, MAX_SPARKS = 10;
  const motes = [], bokeh = [], sparks = [];
  for (let i = 0; i < MAX_MOTES; i++) motes.push({ x: 0, y: 0, vx: 0, vy: 0, born: 0, life: 1, size: 1, a: 0.6, lime: true, tw: 1, ph: 0 });
  for (let i = 0; i < MAX_BOKEH; i++) bokeh.push({ x: 0, y: 0, vx: 0, vy: 0, born: 0, life: 1, size: 14, a: 0.14, tw: 1, ph: 0 });
  for (let i = 0; i < MAX_SPARKS; i++) sparks.push({ x: 0, y: 0, vx: 0, vy: 0, t0: -99, life: 1, size: 4 });
  let nMotes = 70, nBokeh = 10;
  const ripples = [{ t0: -99, s: 0 }, { t0: -99, s: 0 }];
  let ripI = 0;
  const streak = { t0: -99, x: 0, y: 0 };
  let nextStreak = 5, boost = 0, armed = true, rippleAt = 8;

  // NEW-FX pools start
  // A/B switches for tests only (window.__fxNewFx = { stars: false, ... }); a merge may drop NFX and its checks
  const NFX = () => G.__fxNewFx || NFX0;
  const NFX0 = {};
  // STARS: fixed sky points; x is a fraction of the visible art window (so they stay spread on any screen), y artwork px
  const MAX_STARS = 24, stars = [];
  { const sv = seed; seed = 97;
    for (let i = 0; i < MAX_STARS; i++) stars.push({ fx: 0.04 + rnd() * 0.94, y: 105 + Math.pow(rnd(), 0.8) * 360, size: 5 + rnd() * 6, a: 0.5 + rnd() * 0.45, w: 0.5 + rnd() * 1.3, ph: rnd() * 6.283, glint: rnd() < 0.18 });
    seed = sv; }
  let nStars = MAX_STARS;
  // EMBERS: slow rising sparks from the wave crossing (phones, where the crossing is off screen: from the visible lime crest)
  const MAX_EMBERS = 9, embers = [];
  for (let i = 0; i < MAX_EMBERS; i++) embers.push({ x: 0, y: 0, vx: 0, vy: 0, born: -99, life: 1, size: 4, a: 0.7, sw: 0, ph: 0 });
  let nEmbers = MAX_EMBERS, emberDC = -1, embersSeeded = false;
  // PULSES: light pulses running DOWN the crests (right to left), against the runners: [path, delay, duration, strength]
  const PULSE_DESK = { cycle: 14, list: [['WHITE', 1.0, 8.0, 0.7], ['LOW', 4.6, 6.0, 0.6], ['UPPER', 8.2, 7.0, 0.6], ['ARC', 11.2, 4.2, 0.45]] };
  const PULSE_PHONE = { cycle: 11, list: [['UPPER', 1.5, 5.0, 0.75], ['STRAND', 6.5, 4.5, 0.6]] };
  // TICKER: a packet of evenly spaced dots flowing up a crest, like a price feed (artwork px, px/s, s)
  const TICK = { every: 11, start: 3, dur: 7, gap: 20, speed: 55, win: 210 };
  // NEW-FX pools end

  // glint schedules: [path, delay, duration, strength, tail sprite, silver head glow]
  const DESK = { cycle: 12, list: [['LIME', 0.6, 5.5, 1.0, 'lime', false], ['ARC', 2.4, 3.2, 0.55, 'silver', true], ['UPPER', 3.4, 6.0, 0.9, 'lime', false], ['WHITE', 6.4, 6.5, 0.85, 'mix', true], ['LOW', 8.6, 3.8, 0.7, 'silver', true], ['STRAND', 10.0, 5.0, 0.45, 'silver', true]], tail: 24, glow: 150 };
  const PHONE = { cycle: 9, list: [['STRAND', 0.5, 2.6, 0.6, 'silver', true], ['UPPER', 3.0, 2.8, 0.8, 'lime', false], ['LIME', 5.6, 2.8, 0.9, 'lime', false]], tail: 14, glow: 120 };

  // ---- size, mapping, shading, keep-clear zones
  let wasPhone = null;
  let w = 1, h = 1, dpr = 1, sc = 1, ox = 0, oy = 0, artL = 0, artR = ART_W;
  let tz = null, fz = null;     // [l,t,r,b] in hero CSS px
  const X = (x) => (ox + x * sc) * dpr, Y = (y) => (oy + y * sc) * dpr, U = (v) => v * sc * dpr;
  function zones() {
    const r = section.getBoundingClientRect();
    let te = null;
    for (const e of section.querySelectorAll('[class*="__content"]')) { for (const c of e.classList) if (/herobanner.*__content$/.test(c)) { te = e; break; } if (te) break; }
    if (te) { const q = te.getBoundingClientRect(); tz = q.width ? [q.left - r.left - 50, q.top - r.top - 40, q.right - r.left + 70, q.bottom - r.top + 16] : null; } else tz = null;
    buildMask(te, r);
    const fl = section.querySelector('.fx-flayer, [data-fx-flayer]');
    const cx = fl && parseFloat(fl.style.getPropertyValue('--cx')), cy = fl && parseFloat(fl.style.getPropertyValue('--cy')), fh = fl && parseFloat(fl.style.getPropertyValue('--fh'));
    if (cx > 0 && cy > 0 && fh > 0) fz = [cx - 0.52 * fh, cy - 0.73 * fh, cx + 0.53 * fh, cy + 0.44 * fh];
    else fz = narrowQ.matches ? null : [0.62 * r.width, 0.19 * r.height, 0.89 * r.width, 0.73 * r.height];
  }
  // phones: the text block fills the whole width, so instead of one big keep-clear box the light keeps clear of the actual
  // text lines and buttons (8 px grid, 36 px fade); that frees the sky above the headline and the gaps beside the buttons
  let mask = null, mW = 0, mH = 0;
  const MC = 8, MFADE = 36;
  function buildMask(te, r) {
    if (!phone || !te) { mask = null; return; }
    const rs = [], rg = document.createRange();
    const add = (b) => { if (b.width > 2 && b.height > 2 && rs.length < 80) rs.push([b.left - r.left - 10, b.top - r.top - 8, b.right - r.left + 10, b.bottom - r.top + 8]); };
    const tw = document.createTreeWalker(te, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { if (!/\S/.test(n.nodeValue)) continue; rg.selectNodeContents(n); for (const b of rg.getClientRects()) add(b); }
    for (const e of te.querySelectorAll('a, button, img, svg')) add(e.getBoundingClientRect());
    if (!rs.length) { mask = null; return; }
    mW = Math.ceil(w / MC) + 1; mH = Math.ceil(h / MC) + 1;
    const m = new Float32Array(mW * mH);
    for (let j = 0; j < mH; j++) for (let i = 0; i < mW; i++) {
      const sx = i * MC, sy = j * MC; let d = 1e9;
      for (const z of rs) { const v = dist(z, sx, sy); if (v < d) { d = v; if (d <= 0) break; } }
      m[j * mW + i] = d >= MFADE ? 1 : d / MFADE;
    }
    mask = m;
  }
  function maskAt(sx, sy) {
    const i = Math.round(sx / MC), j = Math.round(sy / MC);
    if (i < 0 || j < 0 || i >= mW || j >= mH) return 1;
    return mask[j * mW + i];
  }
  function resize() {
    const r = layer.getBoundingClientRect();
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    phone = w <= 540 || (coarse && w <= 820); tablet = !phone && narrowQ.matches;
    const maxPx = phone ? .85e6 : 2.25e6;
    dpr = Math.min(1.5, G.devicePixelRatio || 1);
    if (w * h * dpr * dpr > maxPx) dpr = Math.sqrt(maxPx / (w * h));
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    sc = Math.max(w / ART_W, h / ART_H); ox = (w - ART_W * sc) * 0.5; oy = (h - ART_H * sc) * 1.0;
    artL = -ox / sc; artR = (w - ox) / sc;
    // the part of each crest that is on screen (phones show only a slice of the picture)
    for (const k of PK) {
      const p = PATHS[k], P = p.pts; let i0 = 0, i1 = P.length - 1;
      while (i0 < P.length - 1 && P[i0][0] < artL - 40) i0++;
      while (i1 > 0 && P[i1][0] > artR + 40) i1--;
      p.d0 = p.len[i0]; p.d1 = Math.max(p.d0, p.len[i1]);
    }
    const f = phone ? 0 : tablet ? 0.6 : 1;
    nMotes = phone ? 30 : Math.round(70 * (f || 1)); nBokeh = phone ? 6 : Math.round(10 * (f || 1));
    // NEW-FX counts start
    nStars = phone ? 8 : tablet ? 16 : MAX_STARS; nEmbers = phone ? 3 : tablet ? 6 : MAX_EMBERS;
    // NEW-FX counts end
    if (phone !== wasPhone) { wasPhone = phone; motes.forEach((m, i) => { m.margin = phone && i < MARGIN_N; }); bokeh.forEach((m, i) => { m.margin = phone && i < 3; }); }
    zones();
  }
  // the picture's CSS shading (fx-bg.css ::before), as a multiplier for light drawn over it
  function shade(sx, sy) {
    let d;
    if (!narrowQ.matches) { const u = sx / w; d = u <= 0 ? 0.6 : u < 0.3 ? 0.6 - 0.28 * (u / 0.3) : u < 0.5 ? 0.32 * (1 - (u - 0.3) / 0.2) : 0; }
    else { const v = sy / h; d = v <= 0 ? 0.5 : v < 0.45 ? 0.5 + 0.12 * (v / 0.45) : v < 0.75 ? 0.62 - 0.07 * ((v - 0.45) / 0.3) : v < 1 ? 0.55 - 0.35 * ((v - 0.75) / 0.25) : 0.2; }
    const b = (h - sy) / 14;
    return (1 - d) * (b < 0 ? 0 : b > 1 ? 1 : b);
  }
  const dist = (z, sx, sy) => { const dx = Math.max(z[0] - sx, 0, sx - z[2]), dy = Math.max(z[1] - sy, 0, sy - z[3]); return Math.hypot(dx, dy); };
  /** how much light may be drawn at artwork point (x,y): shading x text zone x F zone (with a floor) */
  function Z(x, y, floorF, floorT) {
    const sx = ox + x * sc, sy = oy + y * sc;
    let k = shade(sx, sy);
    if (k <= 0) return 0;
    if (mask) { let ct = maskAt(sx, sy); if (floorT && ct < floorT) ct = floorT; if (ct <= 0) return 0; k *= ct; }
    else if (tz) { let ct = Math.min(1, dist(tz, sx, sy) / 80); if (floorT && ct < floorT) ct = floorT; if (ct <= 0) return 0; k *= ct; }
    if (fz) { const cf = Math.min(1, dist(fz, sx, sy) / 70); k *= cf > floorF ? cf : floorF; }
    return k;
  }
  const spr = (img, x, y, size, a, sx, sy) => {
    if (a <= 0.003) return;
    ctx.globalAlpha = a > 1 ? 1 : a;
    const s = U(size), ww = s * (sx || 1), hh = s * (sy || 1);
    ctx.drawImage(img, X(x) - ww / 2, Y(y) - hh / 2, ww, hh);
  };

  // ---- motes and bokeh: born on a crest (mostly just above it), drifting with the flow
  const PICK = [['WHITE', 0.3], ['LIME', 0.6], ['UPPER', 0.85], ['LOW', 1]];
  const PICK_PHONE = [['STRAND', 0.35], ['UPPER', 0.7], ['LIME', 0.9], ['WHITE', 1]];
  const MARGIN_N = 14;   // phones: motes that live in the clear sky / gaps around the text and beside the F
  // phones: sky haze [x/w, y/h, size css px, alpha, period s, phase, teal]
  const SKY = [[0.78, 0.115, 300, 0.9, 29, 0.4, false], [0.18, 0.09, 260, 0.75, 37, 2.1, true], [0.86, 0.42, 240, 0.7, 33, 4.0, false], [0.2, 0.6, 300, 0.85, 41, 1.3, true], [0.8, 0.6, 260, 0.8, 31, 5.2, false]];
  /** phones: a few motes live in the free strip beside the F, between the text block and the F's lower part (above the fold) */
  function spawnMargin(m) {
    let sx, sy;
    if (mask) {
      const y1 = fz ? fz[1] + 0.55 * (fz[3] - fz[1]) : 0.75 * h;
      let ok = false;
      for (let k = 0; k < 14 && !ok; k++) {
        sx = 8 + rnd() * (w - 16); sy = 72 + rnd() * Math.max(10, y1 - 72);
        ok = maskAt(sx, sy) >= 0.8 && !(fz && dist(fz, sx, sy) <= 0);
      }
      if (!ok) return false;
    } else if (tz && tz[2] < w - 60) { sx = tz[2] + 20 + rnd() * (w - 10 - tz[2] - 20); sy = tz[1] + rnd() * (tz[3] - tz[1]); }
    else if (fz) {
      const y0 = tz ? tz[3] + 10 : fz[1] - 80, y1 = Math.max(y0 + 40, fz[1] + 0.55 * (fz[3] - fz[1]));
      const right = w - fz[2], left = fz[0], useR = right >= 24 && (right >= left || rnd() < 0.7);
      sx = useR ? fz[2] + 10 + rnd() * Math.max(4, right - 16) : 6 + rnd() * Math.max(4, left - 16);
      sy = y0 + rnd() * (y1 - y0);
    } else return false;
    m.x = (sx - ox) / sc; m.y = (sy - oy) / sc;
    return true;
  }
  function spawn(m, t, isBokeh) {
    const pick = phone ? PICK_PHONE : PICK;
    if (!(m.margin && phone && spawnMargin(m))) for (let tries = 0; tries < 8; tries++) {
      const r = rnd(); let key = 'LOW'; for (const [k, c] of pick) if (r < c) { key = k; break; }
      const p = PATHS[key], pt = along(p, p.d0 + rnd() * (p.d1 - p.d0)), off = -60 + rnd() * 85;
      const x = pt[0] + pt[2] * off, y = pt[1] + pt[3] * off;
      m.x = x; m.y = y;
      if (x < 640 && !phone) continue;
      const sx = ox + x * sc, sy = oy + y * sc;
      if (mask ? maskAt(sx, sy) < 0.5 : tz && dist(tz, sx, sy) < 80) continue;
      if (phone && fz && dist(fz, sx, sy) <= 0) continue;
      break;
    }
    m.vx = m.margin && phone ? -3 + rnd() * 6 : 6 + rnd() * 10; m.vy = -3 - rnd() * 6; m.born = t; m.life = 6 + rnd() * 5; m.ph = rnd() * 6.28; m.tw = 0.6 + rnd() * 1.6;
    if (isBokeh) { m.size = 12 + rnd() * 14; m.a = 0.2 + rnd() * 0.12; }
    else { m.size = 1.8 + rnd() * 1.8; m.a = 0.6 + rnd() * 0.3; m.lime = rnd() < 0.65; }
  }
  function seedPools() { seed = 11; for (const m of motes) { spawn(m, 0, false); m.born = -rnd() * m.life; } for (const b of bokeh) { spawn(b, 0, true); b.born = -rnd() * b.life; } }

  // ---- one glint along a crest; returns the head's distance to CROSS (artwork px)
  function glint(g, f, sched) {
    const p = PATHS[g[0]], span = p.d1 - p.d0;
    if (span < 30) return 1e9;
    const e = f < 0.5 ? 2 * f * f : 1 - (-2 * f + 2) * (-2 * f + 2) / 2;
    const head = p.d0 + span * e;
    const vis = Math.min(1, f * 6, (1 - f) * 6, (head - p.d0) / 60 + 0.001, (p.d1 - head) / 40) * g[3];
    if (vis <= 0.004) return 1e9;
    const N = sched.tail, TAIL = 320;
    for (let k = N; k >= 1; k--) {
      const d = head - (k / N) * TAIL; if (d < p.d0) continue;
      const pt = along(p, d), q = 1 - k / N, x = pt[0], y = pt[1];
      const img = g[4] === 'lime' ? S.lime : g[4] === 'silver' ? S.silver : (x > 1000 ? S.lime : S.silver);
      spr(img, x, y, 10 + 22 * q, 0.32 * q * q * vis * Z(x, y, 0.5));
    }
    const hp = along(p, head), hx = hp[0], hy = hp[1], z = Z(hx, hy, 0.5) * vis;
    spr(g[5] ? S.sglow : S.glow, hx, hy, sched.glow, 0.75 * z);
    spr(S.dot, hx, hy, 30, z);
    spr(S.dot, hx, hy, 12, z);   // white-hot core, so the head reads on the bright lime crest
    spr(S.dot, hx, hy, 30, 0.35 * z, 3.2, 0.12);
    return Math.hypot(hx - CROSS[0], hy - CROSS[1]);
  }

  // NEW-FX helpers start
  function spawnEmber(e, t) {
    const p = PATHS.LIME;
    if (emberDC < 0) { let best = 1e9; for (let i = 0; i < p.pts.length; i++) { const q = p.pts[i], dd = Math.hypot(q[0] - CROSS[0], q[1] - CROSS[1]); if (dd < best) { best = dd; emberDC = p.len[i]; } } }
    const d = !phone && emberDC >= p.d0 && emberDC <= p.d1 ? emberDC - 70 + rnd() * 120 : p.d0 + (0.35 + rnd() * 0.6) * (p.d1 - p.d0);
    const pt = along(p, d), off = -6 - rnd() * 14;
    e.x = pt[0] + pt[2] * off; e.y = pt[1] + pt[3] * off;
    e.vx = 4 + rnd() * 10; e.vy = -(22 + rnd() * 22); e.born = t; e.life = 3.2 + rnd() * 2.6;
    e.size = (phone ? 6 : 4.5) + rnd() * 3; e.a = 0.55 + rnd() * 0.35; e.sw = 4 + rnd() * 8; e.ph = rnd() * 6.283;
  }
  /** keeps sky light off the header pill: 0 above 92 css px, full from 132 px */
  const navFade = (y) => { const v = (oy + y * sc - 92) / 40; return v < 0 ? 0 : v > 1 ? 1 : v; };
  function drawStars(t, still, kx) {
    const span = artR - artL;
    for (let i = 0; i < nStars; i++) {
      const odd = i & 1 ? kx : 1; if (odd <= 0.003) continue;   // governor: every 2nd star fades out with dmix
      const s = stars[i], x = artL + s.fx * span, y = s.y;
      const tw = still ? 0.6 : 0.5 + 0.5 * Math.sin(t * s.w + s.ph);
      const a = s.a * (0.25 + 0.75 * tw * tw * tw) * Z(x, y, 0) * navFade(y) * odd * (phone ? 1.3 : 1);
      if (a <= 0.01) continue;
      spr(S.star, x, y, s.size, a);
      if (s.glint && !phone && tw > 0.8 && kx > 0.003) { const g = kx * (tw - 0.8) / 0.2; spr(S.star, x, y, s.size * 2.6, 0.55 * a * g, 2.4, 0.16); spr(S.star, x, y, s.size * 2.6, 0.4 * a * g, 0.16, 2.0); }
    }
  }
  function drawAurora(t, kx) {
    // soft bands in the dark sky, rising like the waves; each link fades on its own near the text and the F
    const bands = phone ? AUR_PHONE : AUR_DESK;
    const dx = Math.sin(t * 6.283 / 41) * 70, dy = Math.sin(t * 6.283 / 29) * 10;
    for (let b = 0; b < bands.length; b++) {
      const B = bands[b], ca = Math.cos(B[2]), sa = Math.sin(B[2]), n = B[3], L = n * 120;
      const breathe = 0.65 + 0.35 * Math.sin(t * 6.283 / (17 + 6 * b) + b * 2.1);
      for (let i = 0; i < n; i++) {
        const al = (i * 120 + t * 6) % L, x = B[0] + dx + ca * al, y = B[1] + dy + sa * al + Math.sin(t * 0.35 + i * 0.9 + b) * 9;
        const edge = Math.min(1, al / 120, (L - al) / 120);   // links recycle at the chain ends at zero alpha (no pop)
        const a = AUR_A * kx * B[4] * breathe * edge * (0.7 + 0.3 * Math.sin(t * 0.5 + i * 1.3)) * Z(x, y, 0) * navFade(y);
        spr(S.aur, x, y, 230, a, 2.3, 0.42);
      }
    }
  }
  const AUR_A = 0.45, AUR_DESK = [[700, 145, -0.04, 6, 1.0], [640, 330, -0.30, 4, 0.8]], AUR_PHONE = [[640, 250, -0.30, 3, 1.0]];
  function drawPulses(t, kx) {
    const sch = phone ? PULSE_PHONE : PULSE_DESK, ct = t % sch.cycle;
    let n = 0;
    for (const g of sch.list) {
      let lt = ct - g[1]; if (lt < 0) lt += sch.cycle;
      if (lt > g[2]) continue;
      if (++n > (phone ? 1 : 2)) break;
      const pk = n === 2 ? kx : 1; if (pk <= 0.003) continue;   // governor: the 2nd concurrent pulse fades out with dmix
      const p = PATHS[g[0]], span = p.d1 - p.d0; if (span < 60) continue;
      const f = lt / g[2], head = p.d1 - span * f;
      const vis = Math.min(1, f * 5, (1 - f) * 5, (p.d1 - head) / 50, (head - p.d0) / 50) * g[3] * pk;
      if (vis <= 0.004) continue;
      const NT = phone ? 4 : 7, ST = phone ? 38 : 22;   // phones: shorter sprite chain (same tail length)
      for (let k = NT; k >= 1; k--) { const d = head + k * ST; if (d > p.d1) continue; const pt = along(p, d), q = 1 - k / (NT + 1); spr(S.silver, pt[0], pt[1], 6 + 12 * q, 0.38 * q * q * vis * Z(pt[0], pt[1], 0.4)); }
      const hp = along(p, head), hx = hp[0], hy = hp[1], z = vis * Z(hx, hy, 0.4);
      spr(S.glow, hx, hy, 64, 0.45 * z); spr(S.dot, hx, hy, 14, 0.85 * z);
    }
  }
  function drawEmbers(t, kx) {
    if (!embersSeeded) { embersSeeded = true; for (const e of embers) { spawnEmber(e, t); e.born = t - rnd() * e.life; } }
    for (let i = 0; i < nEmbers; i++) {
      const e = embers[i], odd = i & 1 ? kx : 1; let age = t - e.born;
      if (age > e.life || age < 0) { spawnEmber(e, t); age = 0; }
      const env = Math.sin(Math.PI * age / e.life) * odd; if (env <= 0.01) continue;
      const px = e.x + e.vx * age + Math.sin(age * 1.7 + e.ph) * e.sw, py = e.y + e.vy * age + 2.5 * age * age;
      const a = e.a * env * (0.75 + 0.25 * Math.sin(t * 9 + e.ph)) * Z(px, py, 0);
      spr(S.lime, px, py, e.size * 3, 0.5 * a); spr(S.dot, px, py, e.size, a);
    }
  }
  function drawTicker(t, kx) {
    const p = PATHS[phone ? 'UPPER' : 'WHITE'], span = p.d1 - p.d0; if (span < 120 || t < TICK.start) return;
    const lt = (t - TICK.start) % TICK.every; if (lt > TICK.dur) return;
    const f = lt / TICK.dur, W = TICK.win, c = p.d0 - W + (span + 2 * W) * f;
    const fade = Math.min(1, f * 6, (1 - f) * 6) * kx, off = (t * TICK.speed) % TICK.gap;
    for (let d = Math.ceil((c - W - off) / TICK.gap) * TICK.gap + off; d <= c + W; d += TICK.gap) {
      if (d < p.d0 || d > p.d1) continue;
      const u = (d - c) / W, env = (1 - u * u) * fade; if (env <= 0.01) continue;
      const pt = along(p, d), x = pt[0] - pt[2] * 7, y = pt[1] - pt[3] * 7;   // a hair above the crest
      const big = ((Math.round((d - t * TICK.speed) / TICK.gap) % 4) + 4) % 4 === 0;   // the dot's own index (no jump when off wraps)
      spr(S.dot, x, y, big ? 7 : 4.5, (big ? 0.75 : 0.5) * env * Z(x, y, 0.3));
    }
  }
  // NEW-FX helpers end

  // ---- one frame at clock t (seconds)
  let degraded = false, dmix = 0;   // dmix eases 0..1 over ~1.5 s after `degraded` flips
  function draw(t, dt, still) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.globalCompositeOperation = 'lighter';
    const hk = phone ? 0.8 : 1;

    // E3 haze breathing (first, underneath)
    let x = GLOW_A[0] + Math.sin(t * 6.283 / 31) * 30, y = GLOW_A[1] + Math.sin(t * 6.283 / 23) * 14;
    spr(S.haze, x, y, 760, (0.2 + 0.14 * Math.sin(t * 6.283 / 9)) * hk * Z(x, y, 0.3), 1.6, 0.8);
    const keepX = still ? 1 : 1 - dmix;   // governor extras: eased 0..1 (dmix), never switched in one frame
    if (!phone && keepX > 0.003) spr(S.haze, GLOW_B[0], GLOW_B[1], 620, (0.15 + 0.11 * Math.sin(t * 6.283 / 13 + 2)) * keepX * Z(GLOW_B[0], GLOW_B[1], 0.3), 1.5, 0.9);
    spr(S.teal, TEAL_FLOOR[0], TEAL_FLOOR[1], 900, (0.16 + 0.1 * Math.sin(t * 6.283 / 17)) * hk * Z(TEAL_FLOOR[0], TEAL_FLOOR[1], 0.3), 1.8, 0.6);
    // phones: the crests sit low in the tall hero (under the F / below the fold), so a slow soft haze also drifts in the
    // clear sky above the headline, beside the buttons and between the stats and the F (screen-placed, art untouched)
    if (phone) for (const q of SKY) {
      const sx = q[0] * w + Math.sin(t * 6.283 / q[4] + q[5]) * 0.08 * w, sy = q[1] * h + Math.sin(t * 6.283 / (q[4] * 0.7) + q[5]) * 18;
      const ax = (sx - ox) / sc, ay = (sy - oy) / sc;
      spr(q[6] ? S.teal : S.haze, ax, ay, q[2] / sc, q[3] * (0.75 + 0.25 * Math.sin(t * 6.283 / (q[4] * 0.45) + q[5])) * Z(ax, ay, 0, 0.45), 1.5, 0.8);
    }

    // NEW-FX aurora+stars start
    { const o = NFX();
      if (o.aurora !== false && keepX > 0.003) drawAurora(still ? 4.5 : t, keepX);
      if (o.stars !== false) drawStars(t, still, keepX); }
    // NEW-FX aurora+stars end

    // E4 broad light sweep along the upper lime crest (every 15 s from t = 9, 5 s long)
    if (!phone && !still && keepX > 0.003 && t >= 9) {
      const s = (t - 9) % 15;
      if (s < 5) {
        const p = PATHS.UPPER, f = s / 5, e = f * f * (3 - 2 * f), fade = Math.sin(Math.PI * f) * keepX;
        for (let k = 0; k < 9; k++) { const pt = along(p, p.d0 + (p.d1 - p.d0) * e - k * 28), px = pt[0], py = pt[1]; spr(S.glow, px, py, 170 - 9 * k, 0.3 * fade * (1 - k / 10) * Z(px, py, 0.4), 1.7, 0.75); }
      }
    }

    // E5 motes and bokeh (when slow, every second mote fades out over ~1.5 s instead of half of them vanishing at once)
    for (let i = 0; i < nMotes; i++) {
      const m = motes[i], odd = (i & 1) && !m.margin ? keepX : 1;
      if (odd <= 0.003) continue;
      let age = t - m.born;
      if (age > m.life && !still) { spawn(m, t, false); age = 0; }
      const env = still ? 0.8 : Math.sin(Math.PI * age / m.life); if (env <= 0) continue;
      const px = m.x + m.vx * age, py = m.y + m.vy * age;
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * m.tw + m.ph));
      spr(m.lime ? S.lime : S.silver, px, py, m.size * (phone ? 4.2 : 3.2), m.a * env * tw * odd * (phone ? 1.6 : 1) * Z(px, py, 0));   // phones: the shading veil is darker, so motes are bigger/brighter
    }
    for (let i = 0; i < nBokeh; i++) {
      const m = bokeh[i]; let age = t - m.born;
      if (age > m.life && !still) { spawn(m, t, true); age = 0; }
      const env = still ? 0.8 : Math.sin(Math.PI * age / m.life); if (env <= 0) continue;
      const px = m.x + m.vx * age, py = m.y + m.vy * age;
      spr(S.bokeh, px, py, m.size, m.a * env * (0.6 + 0.4 * Math.sin(t * m.tw * 0.5 + m.ph)) * Z(px, py, 0));
    }
    if (still) { ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; return; }

    // E1 light runners
    const sched = phone ? PHONE : DESK, ct = t % sched.cycle;
    let drawn = 0, near = 1e9;
    for (const g of sched.list) {
      let lt = ct - g[1]; if (lt < 0) lt += sched.cycle;
      if (lt > g[2]) continue;
      if (++drawn > 3) break;
      const d = glint(g, lt / g[2], sched); if (d < near) near = d;
    }

    // E2 crossing flare at CROSS
    boost = Math.max(0, boost - dt * 1.6);
    if (near < 46) boost = 1;
    const zc = Z(CROSS[0], CROSS[1], 0.5);
    const b = 0.5 + 0.5 * Math.sin(t * 1.1);
    spr(S.glow, CROSS[0], CROSS[1], 190 + 50 * b + 60 * boost, (0.3 + 0.2 * b + 0.4 * boost) * zc);
    if (boost > 0.02) {
      spr(S.lime, CROSS[0], CROSS[1], 80, 0.85 * boost * zc, 9, 0.09);
      spr(S.dot, CROSS[0], CROSS[1], 44, 0.75 * boost * zc, 4, 0.06);
      spr(S.dot, CROSS[0], CROSS[1], 44, 0.33 * boost * zc, 0.05, 1.6);   // short soft vertical spark (was 3x tall, reaching the F foot)
    }
    if (boost < 0.1) armed = true;
    const flare = armed && boost > 0.5;
    if (flare || t > rippleAt) {
      armed = armed && !flare;
      const r = ripples[ripI]; ripI = (ripI + 1) % 2; r.t0 = t; r.s = flare ? 1 : 0.5;
      rippleAt = t + 7 + rnd() * 3;
      if (flare && !phone && !tablet && dmix < 0.5) for (const s of sparks) { const an = rnd() * 6.283, v = 40 + rnd() * 70; s.x = CROSS[0]; s.y = CROSS[1]; s.vx = Math.cos(an) * v; s.vy = Math.sin(an) * v * 0.7 - 20; s.t0 = t; s.life = 0.6 + rnd() * 0.6; s.size = 5 + rnd() * 3; }
    }
    if (zc > 0.01) {
      // soft glow ring lying along the silver edge (was a hard stroked outline at a fixed -0.3 rad)
      const cxp = X(CROSS[0]), cyp = Y(CROSS[1]);
      for (const r of ripples) {
        const f = (t - r.t0) / 2.2; if (f < 0 || f >= 1) continue;
        const rx = U(12 + 138 * (1 - (1 - f) * (1 - f) * (1 - f)));
        const a = Math.min(1, 0.75 * r.s * (1 - f) * (1 - f) * Math.min(1, f * 8) * zc); if (a <= 0.003) continue;
        ctx.globalAlpha = a;
        ctx.setTransform(Math.cos(RING_TILT), Math.sin(RING_TILT), -Math.sin(RING_TILT), Math.cos(RING_TILT), cxp, cyp);
        ctx.drawImage(S.ring, -rx, -rx * 0.32, rx * 2, rx * 0.64);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    const keep = 1 - dmix;   // extras fade out/in with the governor instead of switching in one frame
    for (const s of sparks) {
      const age = t - s.t0; if (age < 0 || age > s.life) continue;
      const px = s.x + s.vx * age, py = s.y + s.vy * age + 30 * age * age;
      spr(S.dot, px, py, s.size, 0.9 * keep * (1 - age / s.life) * Z(px, py, 0));
    }

    // NEW-FX pulses+embers+ticker start
    { const o = NFX();
      if (o.pulses !== false) drawPulses(t, keep);
      if (o.embers !== false) drawEmbers(t, keep);
      if (o.ticker !== false && !phone && keep > 0.003) drawTicker(t, keep); }
    // NEW-FX pulses+embers+ticker end

    // E6 rare light streaks: top-right sky on desktop; on phones a flatter one in the clear band above the headline
    if (!tablet && keep > 0.003) {
      if (t > nextStreak && dmix < 0.5) {
        streak.t0 = t; nextStreak = t + 7 + rnd() * 4;
        if (phone) { const sx = 0.04 * w + rnd() * 0.3 * w, sy = 112 + rnd() * 40; streak.x = (sx - ox) / sc; streak.y = (sy - oy) / sc; }
        else { streak.x = 1380 + rnd() * 220; streak.y = 90 + rnd() * 210; }
      }
      const f = (t - streak.t0) / (phone ? 1.3 : 0.9);
      if (f >= 0 && f < 1) {
        const DX = phone ? 0.99 : 0.95, DY = phone ? -0.12 : -0.31, LEN = phone ? 120 : 150, hx = streak.x + DX * 320 * f, hy = streak.y + DY * 320 * f, a = Math.sin(Math.PI * f) * keep * (phone ? 1.4 : 1) * Z(hx, hy, 0);
        if (a > 0.004) {
          ctx.strokeStyle = 'rgb(236,255,214)';
          for (let k = 0; k < 10; k++) {
            const q = k / 10, al = 0.8 * a * (1 - q) * (1 - q); if (al <= 0.004) continue;
            ctx.globalAlpha = al; ctx.lineWidth = Math.max(0.4, (1.4 - q) * dpr);
            ctx.beginPath(); ctx.moveTo(X(hx - DX * LEN * q), Y(hy - DY * LEN * q)); ctx.lineTo(X(hx - DX * LEN * (q + 0.1)), Y(hy - DY * LEN * (q + 0.1))); ctx.stroke();
          }
          spr(S.dot, hx, hy, 13, a); spr(S.glow, hx, hy, 46, 0.5 * a);
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---- clock and loop
  let raf = 0, sleepT = 0, last = 0, lastDraw = 0, clock = 0, running = false, visible = true, dead = false, started = false;
  let slowSince = 0, fastSince = 0, scrolledAt = -1e9;
  const frame = (now) => {
    raf = 0; if (!running || dead) return;
    const scrolling = G.__fxPageScrolling === true;
    if (scrolling) scrolledAt = now;
    const pace = 1000 / 30;   // 30 fps (owner decision; 2026-12-02 audit: display rate + the 60 fps F overloaded the GPU)
    if (pace && lastDraw && now - lastDraw < pace - 4) {
      const wait = pace - 4 - (now - lastDraw);
      if (wait > 8) { sleepT = setTimeout(() => { sleepT = 0; if (running && !raf) raf = requestAnimationFrame(frame); }, wait); return; }
      raf = requestAnimationFrame(frame); return;
    }
    // self-governor: the F and the candles already keep the GPU busy, so this layer steps back when frames are slow
    if (lastDraw && now - scrolledAt > 500) {
      const gap = now - lastDraw; if (gap < 100) gapEma = gapEma ? gapEma * 0.9 + gap * 0.1 : gap; // one-off stalls (F shader compile) do not count
      // (pace is never 0 here, so the old `pace ? 60 : 40` / `pace ? 42 : 24` were always 60 / 42); 3 s slow / 6 s fast
      // before a flip, so it does not flip several times a minute
      if (!degraded) { if (gapEma > 50) { if (!slowSince) slowSince = now; else if (now - slowSince > 1200) { degraded = true; degradedNow = true; fastSince = 0; } } else slowSince = 0; }
      else { if (gapEma < 38) { if (!fastSince) fastSince = now; else if (now - fastSince > 6000) { degraded = false; degradedNow = false; slowSince = 0; } } else fastSince = 0; }
    }
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; lastDraw = now; clock += dt;
    dmix = degraded ? Math.min(1, dmix + dt / 1.5) : Math.max(0, dmix - dt / 1.5);
    const t0 = performance.now();
    dmixNow = dmix;
    draw(clock, dt, false);
    DT[dtI] = performance.now() - t0; dtI = (dtI + 1) % DT.length; dtN++;
    raf = requestAnimationFrame(frame);
  };
  const html = document.documentElement;
  const shouldRun = () => started && visible && !document.hidden && !reduce.matches && !G.__fxNavPaused && !html.classList.contains('fx-bg-wait');
  const update = () => {
    if (dead) return;
    const run = shouldRun();
    if (run && !running) { running = true; runningNow = true; last = 0; lastDraw = 0; if (!raf) raf = requestAnimationFrame(frame); }
    else if (!run && running) { running = false; runningNow = false; cancelAnimationFrame(raf); raf = 0; clearTimeout(sleepT); sleepT = 0; }
    if (started && reduce.matches) draw(4.5, 0, true);   // one still frame, no runners
  };
  resize(); seedPools();
  const io = new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; update(); }, { rootMargin: '120px 0px' });
  io.observe(layer);
  let zT = 0;
  const ro = new ResizeObserver(() => { resize(); clearTimeout(zT); zT = setTimeout(zones, 250); if (started && !running) draw(reduce.matches ? 4.5 : clock, 0, reduce.matches); });
  ro.observe(layer);
  // the F settles late: re-measure its keep-clear zone for the first 6 s
  let polls = 0; const poll = setInterval(() => { zones(); if (++polls >= 12) clearInterval(poll); }, 500);
  const onVis = () => update();
  document.addEventListener('visibilitychange', onVis);
  G.addEventListener('fx:navgate', onVis);
  const mo = new MutationObserver(onVis); mo.observe(html, { attributes: true, attributeFilter: ['class'] });
  reduce.addEventListener && reduce.addEventListener('change', onVis);
  return {
    go() { if (dead || started) return; started = true; live = true; zones(); layer.classList.add('fxh--live'); update(); },
    stop() {
      dead = true; running = false; runningNow = false; live = false; cancelAnimationFrame(raf); clearTimeout(sleepT); clearTimeout(zT); clearInterval(poll);
      io.disconnect(); ro.disconnect(); mo.disconnect();
      document.removeEventListener('visibilitychange', onVis); G.removeEventListener('fx:navgate', onVis);
      reduce.removeEventListener && reduce.removeEventListener('change', onVis);
    },
  };
}

// ---- mounting (after React hydrated the hero; the layer is a non-React node)
const hasFiber = (n) => !!n && Object.keys(n).some((k) => k.startsWith('__reactFiber$'));
let current = null;   // { section, layer, stop }

function build(section) {
  mounts++;
  const layer = document.createElement('div');
  layer.className = 'fxh';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden;contain:strict';
  const canvas = document.createElement('canvas');
  canvas.className = 'fxh__canvas';
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  layer.appendChild(canvas);
  const me = { section, layer, stop: null };
  current = me;
  const fxBg = () => section.querySelector(':scope > .fx-bg');
  const t0 = performance.now();
  let wt = 0;
  const insert = () => {
    if (current !== me || !section.isConnected) return;
    const fb = fxBg();
    // 2026-11-30: Home's candle chart (.fx-bg) was removed (fx-bg.js has no herobanner rule any more), so the layer no
    // longer waits for it (it waited up to 15 s): it goes in at once as the hero's first child. If a .fx-bg ever comes
    // back it is still kept after this layer (the order watcher below).
    if (!fb && performance.now() - t0 < 0) { wt = setTimeout(insert, 200); return; }
    // BEFORE the candle chart: same z-index, so the chart (a later sibling) is always painted on top
    section.insertBefore(layer, fb || section.firstChild);
    const anim = mountCanvas(layer, section);
    // keep the order if fx-bg.js re-mounts its scene as the first child
    const order = new MutationObserver(() => {
      if (!section.isConnected) return;
      if (!layer.isConnected) { stop(); return; }
      const f = fxBg();
      if (f && (layer.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_PRECEDING)) section.insertBefore(layer, f);
    });
    order.observe(section, { childList: true });
    // fade in once the F's reveal is over (fxlyf-f-reveal ends 2.45 s after .is-live), or after 8 s anyway
    const fl = section.querySelector('[data-fx-flayer], .fx-flayer');
    let liveT = 0, fallT = 0, flMo = null;
    const go = () => { clearTimeout(liveT); clearTimeout(fallT); flMo && flMo.disconnect(); flMo = null; anim.go(); };
    const check = () => {
      if (!fl || !fl.classList.contains('is-live')) return;
      clearTimeout(liveT);
      liveT = setTimeout(go, fl.classList.contains('fx-rv') ? 2600 : 150);
    };
    if (fl) { flMo = new MutationObserver(check); flMo.observe(fl, { attributes: true, attributeFilter: ['class'] }); check(); }
    fallT = setTimeout(go, 9000); // comes alive with the F (is-live); fallback if the F never loads
    function stop() {
      clearTimeout(liveT); clearTimeout(fallT); flMo && flMo.disconnect(); order.disconnect(); anim.stop();
      if (layer.isConnected) layer.remove();
      if (current === me) current = null;
      if (section.isConnected) delete section.dataset.fxHomeMotion;
    }
    me.stop = stop;
  };
  me.stop = () => { clearTimeout(wt); if (current === me) current = null; };
  insert();
}

let startedAt = 0, retry = 0;
function tryStart() {
  clearTimeout(retry);
  if (current && !current.section.isConnected) current.stop();
  const section = [...document.querySelectorAll(SECTION)].find((s) => !s.closest('[data-fx-bg-probe],[data-fx-warm]'));
  if (!section) { startedAt = 0; return; }
  if (section.dataset.fxHomeMotion || section.querySelector(':scope > .fxh')) return;
  if (!startedAt) startedAt = performance.now();
  const ok = hasFiber(section) && hasFiber(section.querySelector(CONTENT_ALIGN));
  if (ok && !document.documentElement.classList.contains('fx-bg-wait') && !G.__fxNavPaused) {
    section.dataset.fxHomeMotion = '1'; startedAt = 0; return build(section);
  }
  if (performance.now() - startedAt < 30000) retry = setTimeout(tryStart, 200);
}
// in-app navigation (header logo back to Home) brings a new hero without this file loading again
let navT = 0, navRaf = 0;
const scheduleStart = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; tryStart(); }); };
const start = () => {
  tryStart();
  new MutationObserver(() => { scheduleStart(); clearTimeout(navT); navT = setTimeout(scheduleStart, 150); }).observe(document.body, { childList: true, subtree: true });
};
if (!G.__fxHomeMotion) {
  G.__fxHomeMotion = { get stats() { return statsNow(); } };
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
}
