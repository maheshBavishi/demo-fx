// Crypto page hero: the animation over the owner's silver-and-mint particle stream (fxlyf-crypto-background-8k.zip,
// 2026-11-30; artwork 1671x941, design/fx-bg-crypto/crypto-source.png). ONE canvas, like the Forex / Company heroes:
// one clock, every loop fades to zero before it restarts, at most 50 ms of clock per frame (hitches never jump), drawn
// at the screen's pixel density (capped), paused off screen / in hidden tabs / while a page change is held, one still
// frame under prefers-reduced-motion; phones draw at 30 fps (15 fps while the page scrolls, never stopped).
//
// Everything is placed in the ARTWORK's coordinates (measured on the picture: design/fx-bg-crypto/crypto-geometry.json)
// and mapped onto the screen the way the picture is (cover, 72% 80%; phones: the right-hand slice), so the light stays
// on the stream at any screen shape:
//   - comets: a bright silver-mint head with a long fading tail runs up the silver core and the upper strands in turn;
//   - the two light nodes of the stream breathe, and flare (anamorphic streak + star) when a comet passes them;
//   - particles drift along the ribbon (inside its band), twinkling, silver and mint, a few larger soft bokeh dots;
//   - motes rise slowly from the stream into the mint haze;
//   - the mint haze breathes and slowly turns;
//   - a light wave now and then sweeps along the whole stream.
export const CRYPTO_ART_W = 1671, CRYPTO_ART_H = 941;
export const CRYPTO_PICTURE = '/fx-bg/crypto/crypto-bg';
/** Same queries as crypto-hero.css (::before) */
export const CRYPTO_TIERS = {
  portrait: '(max-width: 540px)',
  q8k: '(min-width: 3600px), (min-width: 1800px) and (min-resolution: 2dppx), (min-width: 2400px) and (min-resolution: 1.5dppx)',
  q4k: '(min-width: 2001px), (min-resolution: 1.5dppx)',
};
const POS = { x: 0.72, y: 0.80 };
const SLICE_W = CRYPTO_ART_H * 0.62;   // phone slice (scripts/build-crypto-background.mjs)

// measured strands (artwork px), in the direction the light runs (up the stream, left to right)
const STRANDS = {
  main: [[470, 775], [560, 785], [620, 792], [700, 801], [770, 818], [840, 840], [900, 851], [1000, 857], [1100, 845], [1150, 833], [1200, 818], [1250, 800], [1300, 779], [1350, 756], [1400, 724], [1450, 690], [1500, 650], [1535, 592], [1580, 553], [1620, 520], [1671, 484]],
  upper: [[800, 742], [860, 762], [920, 780], [980, 795], [1050, 802], [1100, 799], [1150, 780], [1200, 755], [1250, 729], [1300, 700], [1350, 670], [1400, 640], [1450, 609], [1500, 574], [1550, 530], [1600, 482], [1650, 440], [1671, 424]],
  top: [[1450, 548], [1500, 505], [1550, 465], [1600, 430], [1650, 402], [1671, 392]],
};
const BAND = { main: 15, upper: 20, top: 11 };       // half width of each strand's particle band (artwork px)
const NODES = [[840, 840], [1535, 592]];
const HAZE = [1125, 310];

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
  const len = [0];
  for (let i = 1; i < out.length; i++) len.push(len[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
  return { pts: out, len, total: len[len.length - 1] };
}
const PATHS = {};
for (const k of Object.keys(STRANDS)) PATHS[k] = sampleStrand(STRANDS[k]);
/** point + unit normal at arc length d along a strand */
function along(path, d) {
  const L = path.len, P = path.pts;
  d = Math.max(0, Math.min(path.total, d));
  let lo = 0, hi = L.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] <= d) lo = m; else hi = m; }
  const f = (d - L[lo]) / Math.max(1e-6, L[hi] - L[lo]);
  const x = P[lo][0] + (P[hi][0] - P[lo][0]) * f, y = P[lo][1] + (P[hi][1] - P[lo][1]) * f;
  const dx = P[hi][0] - P[lo][0], dy = P[hi][1] - P[lo][1], l = Math.hypot(dx, dy) || 1;
  return [x, y, -dy / l, dx / l];
}

// ---- seeded randomness (same picture on every visit, no Math.random in the layout)
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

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
    dot: sprite(64, [[0, 'rgba(255,255,255,1)'], [0.18, 'rgba(225,255,246,.95)'], [0.42, 'rgba(120,240,200,.35)'], [1, 'rgba(60,200,160,0)']]),
    mint: sprite(64, [[0, 'rgba(190,255,232,.9)'], [0.35, 'rgba(90,230,185,.45)'], [1, 'rgba(40,190,150,0)']]),
    bokeh: sprite(64, [[0, 'rgba(150,245,215,.55)'], [0.55, 'rgba(110,235,200,.35)'], [0.8, 'rgba(90,220,185,.12)'], [1, 'rgba(70,200,170,0)']]),
    glow: sprite(256, [[0, 'rgba(170,255,225,.55)'], [0.25, 'rgba(90,230,185,.22)'], [0.6, 'rgba(40,180,140,.07)'], [1, 'rgba(20,140,110,0)']]),
    haze: sprite(256, [[0, 'rgba(60,210,170,.22)'], [0.5, 'rgba(30,160,130,.09)'], [1, 'rgba(10,110,90,0)']]),
  };
  return SPR;
}

/** mounts the animation in `layer` (a .fxk element holding .fxk__canvas); returns a stop function */
export function mountCryptoCanvas(layer) {
  const cv = layer.querySelector('.fxk__canvas');
  const ctx = cv.getContext('2d', { alpha: true });
  if (!ctx) return () => {};
  const S = sprites();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const phoneQ = matchMedia(CRYPTO_TIERS.portrait);
  const coarse = matchMedia('(pointer: coarse)').matches;
  seed = 7;

  // particles drifting along the ribbon
  const N = coarse ? 170 : 420;
  const parts = [];
  for (let i = 0; i < N; i++) {
    const r = rnd(), key = r < 0.58 ? 'main' : r < 0.88 ? 'upper' : 'top';
    const path = PATHS[key];
    parts.push({ key, d: rnd() * path.total, off: gauss() * BAND[key] * 0.55, v: (14 + rnd() * 34) * (key === 'top' ? 1.3 : 1),
      size: rnd() < 0.08 ? 5 + rnd() * 7 : 0.9 + rnd() * 2.1, bokeh: false, ph: rnd() * 6.28, tw: 0.6 + rnd() * 1.8, mint: rnd() < 0.55 });
    const p = parts[parts.length - 1]; p.bokeh = p.size > 4.5;
  }
  // rising motes
  const MOTES = coarse ? 12 : 28;
  const motes = [];
  const newMote = (m, t) => {
    const key = rnd() < 0.7 ? 'main' : 'upper', path = PATHS[key], pt = along(path, path.total * (0.35 + rnd() * 0.65));
    m.x = pt[0]; m.y = pt[1]; m.vx = -6 - rnd() * 10; m.vy = -10 - rnd() * 16; m.born = t; m.life = 5 + rnd() * 5; m.size = 1 + rnd() * 1.8;
    return m;
  };
  for (let i = 0; i < MOTES; i++) { const m = newMote({}, 0); m.born = -rnd() * m.life; motes.push(m); }
  // comets: one schedule, strands in turn
  const COMETS = [
    { key: 'main', delay: 0.4, dur: 4.6, s: 1 },
    { key: 'upper', delay: 2.6, dur: 4.0, s: 0.75 },
    { key: 'main', delay: 5.4, dur: 5.2, s: 0.85 },
    { key: 'top', delay: 7.3, dur: 2.6, s: 0.7 },
    { key: 'upper', delay: 8.6, dur: 4.4, s: 0.8 },
  ];
  const CYCLE = 11.5;
  const nodeBoost = [0, 0];

  // ---- second layer (2026-11-30, owner: "add more animation") ----
  // blockchain network in the mint haze (behind the coins, never over the text on the left)
  const MESH_N = coarse ? 9 : 16, MB = [780, 70, 1640, 520];
  const mesh = [];
  for (let i = 0; i < MESH_N; i++) mesh.push({ bx: MB[0] + rnd() * (MB[2] - MB[0]), by: MB[1] + rnd() * (MB[3] - MB[1]), ax: 10 + rnd() * 24, ay: 8 + rnd() * 16, f: 0.05 + rnd() * 0.08, ph: rnd() * 6.28, flash: 0, x: 0, y: 0 });
  const links = [];
  for (let i = 0; i < MESH_N; i++) {
    const near = [];
    for (let j = 0; j < MESH_N; j++) if (j !== i) near.push([Math.hypot(mesh[i].bx - mesh[j].bx, mesh[i].by - mesh[j].by), j]);
    near.sort((a, b) => a[0] - b[0]);
    for (const [d, j] of near.slice(0, 3)) if (d < 260 && !links.some((l) => (l.a === j && l.b === i))) links.push({ a: i, b: j, ph: rnd() * 6.28 });
  }
  const tx = [];            // transactions: light pulses along the links
  let nextTx = 0.6;
  // ripple rings and spark bursts at the light nodes
  const rings = [], sparks = [], armed = [true, true], ringAt = [2.5, 6];
  const nodeAngle = NODES.map(([nx, ny]) => { const p = PATHS.main; let best = 0, bd = 1e9; for (let d = 0; d < p.total; d += 6) { const q = along(p, d); const dd = Math.hypot(q[0] - nx, q[1] - ny); if (dd < bd) { bd = dd; best = d; } } const q = along(p, best); return Math.atan2(-q[2], q[3]); });
  // shooting stars across the upper scene
  const stars = []; let nextStar = 4;
  // hexagon "blocks" rising from the stream
  const HEX_N = coarse ? 3 : 7, hexes = [];
  const newHex = (hx, t) => { const key = rnd() < 0.7 ? 'main' : 'upper', p = PATHS[key], q = along(p, p.total * (0.45 + rnd() * 0.55)); hx.x = q[0]; hx.y = q[1]; hx.vx = -4 - rnd() * 8; hx.vy = -9 - rnd() * 12; hx.r = 7 + rnd() * 10; hx.rot = rnd() * 6.28; hx.spin = (rnd() - 0.5) * 0.6; hx.born = t; hx.life = 6 + rnd() * 4; return hx; };
  for (let i = 0; i < HEX_N; i++) { const hx = newHex({}, 0); hx.born = -rnd() * hx.life; hexes.push(hx); }
  const line = (x1, y1, x2, y2, a, wpx, col) => { if (a <= 0.004) return; ctx.globalAlpha = Math.min(1, a); ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.6, wpx * dpr); ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(X(x2), Y(y2)); ctx.stroke(); };

  // ---- size and mapping
  let w = 1, h = 1, dpr = 1, sc = 1, ox = 0, oy = 0, tb = null;
  function resize() {
    const r = layer.getBoundingClientRect();
    // the hero's text block: the second layer fades out near it, so the headline and buttons always stay clean
    const te = layer.parentElement && layer.parentElement.querySelector('[class*="__textContent"]');
    if (te) { const q = te.getBoundingClientRect(); tb = [q.left - r.left - 50, q.top - r.top - 40, q.right - r.left + 70, q.bottom - r.top + 40]; } else tb = null;
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    const cap = coarse ? 2 : 2.5, maxPx = coarse ? 4.5e6 : 10e6;
    dpr = Math.min(cap, window.devicePixelRatio || 1);
    if (w * h * dpr * dpr > maxPx) dpr = Math.sqrt(maxPx / (w * h));
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    if (phoneQ.matches) {   // the right-hand slice, centred (same as the portrait picture)
      sc = Math.max(w / SLICE_W, h / CRYPTO_ART_H);
      ox = (w - SLICE_W * sc) * 0.5 - (CRYPTO_ART_W - SLICE_W) * sc; oy = (h - CRYPTO_ART_H * sc) * 0.5;
    } else {
      sc = Math.max(w / CRYPTO_ART_W, h / CRYPTO_ART_H);
      ox = (w - CRYPTO_ART_W * sc) * POS.x; oy = (h - CRYPTO_ART_H * sc) * POS.y;
    }
  }
  const X = (x) => (ox + x * sc) * dpr, Y = (y) => (oy + y * sc) * dpr, U = (v) => v * sc * dpr;
  /** 0 inside the text block (+ margin), rising to 1 over 90 CSS px outside it */
  const clear = (x, y) => { if (!tb) return 1; const sx = ox + x * sc, sy = oy + y * sc; const dx = Math.max(tb[0] - sx, 0, sx - tb[2]), dy = Math.max(tb[1] - sy, 0, sy - tb[3]); return Math.min(1, Math.hypot(dx, dy) / 90); };
  const spr = (img, x, y, size, a, sx = 1, sy = 1) => {
    if (a <= 0.003) return;
    ctx.globalAlpha = Math.min(1, a);
    const s = U(size);
    ctx.drawImage(img, X(x) - s * sx / 2, Y(y) - s * sy / 2, s * sx, s * sy);
  };

  // ---- one frame at clock t (seconds)
  function draw(t, dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.globalCompositeOperation = 'lighter';

    // mint haze: breathing, slowly turning
    const hb = 0.55 + 0.45 * Math.sin(t * 0.7);
    spr(S.haze, HAZE[0] + Math.sin(t * 0.11) * 40, HAZE[1] + Math.cos(t * 0.09) * 24, 980, 0.35 + 0.35 * hb, 1.5, 0.95);
    spr(S.haze, HAZE[0] + 220 + Math.cos(t * 0.13) * 60, HAZE[1] + 90 + Math.sin(t * 0.1) * 30, 620, 0.25 + 0.3 * (1 - hb), 1.3, 1);

    // light wave sweeping along the main strand now and then (every ~16 s)
    const wv = (t % 16) / 6;
    if (wv < 1) {
      const path = PATHS.main, e = wv * wv * (3 - 2 * wv), fade = Math.sin(Math.PI * wv);
      for (let k = 0; k < 9; k++) { const pt = along(path, path.total * e - k * 26); spr(S.glow, pt[0], pt[1], 150 - k * 9, 0.16 * fade * (1 - k / 10), 1.6, 0.8); }
    }

    // light rays from the top-right corner, sweeping very slowly
    for (let k = 0; k < 3; k++) {
      const ang = 2.42 + 0.16 * k + 0.07 * Math.sin(t * 0.06 + k * 2.1), len = 1500, spread = 0.035 + 0.012 * k;
      const a = 0.05 + 0.035 * (0.5 + 0.5 * Math.sin(t * 0.21 + k * 1.7));
      const ox0 = X(CRYPTO_ART_W + 30), oy0 = Y(-40), L = U(len);
      const g = ctx.createLinearGradient(ox0, oy0, ox0 + Math.cos(ang) * L, oy0 + Math.sin(ang) * L);
      g.addColorStop(0, 'rgba(150,255,220,0.9)'); g.addColorStop(0.45, 'rgba(80,220,180,0.35)'); g.addColorStop(1, 'rgba(40,160,130,0)');
      ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ox0, oy0);
      ctx.lineTo(ox0 + Math.cos(ang - spread) * L, oy0 + Math.sin(ang - spread) * L); ctx.lineTo(ox0 + Math.cos(ang + spread) * L, oy0 + Math.sin(ang + spread) * L); ctx.closePath(); ctx.fill();
    }

    // blockchain network in the haze: drifting nodes, breathing links, transactions running along them
    for (const m of mesh) { m.x = m.bx + Math.sin(t * m.f * 6.28 + m.ph) * m.ax; m.y = m.by + Math.cos(t * m.f * 5.1 + m.ph) * m.ay; m.flash = Math.max(0, m.flash - dt * 1.8); }
    for (const l of links) { const A = mesh[l.a], B = mesh[l.b]; line(A.x, A.y, B.x, B.y, (0.07 + 0.06 * (0.5 + 0.5 * Math.sin(t * 0.8 + l.ph)) + 0.25 * Math.max(A.flash, B.flash)) * Math.min(clear(A.x, A.y), clear(B.x, B.y), clear((A.x + B.x) / 2, (A.y + B.y) / 2)), 0.7, 'rgba(120,240,205,1)'); }
    if (t > nextTx && links.length) { const l = links[Math.floor(rnd() * links.length)]; tx.push(rnd() < 0.5 ? { a: l.a, b: l.b, t0: t } : { a: l.b, b: l.a, t0: t }); nextTx = t + 0.5 + rnd() * 0.9; }
    for (let i = tx.length - 1; i >= 0; i--) {
      const q = tx[i], f = (t - q.t0) / 0.95; const A = mesh[q.a], B = mesh[q.b];
      if (f >= 1) { B.flash = 1; tx.splice(i, 1); continue; }
      const e = f * f * (3 - 2 * f), x = A.x + (B.x - A.x) * e, y = A.y + (B.y - A.y) * e;
      const cl = clear(x, y);
      line(A.x + (B.x - A.x) * Math.max(0, e - 0.18), A.y + (B.y - A.y) * Math.max(0, e - 0.18), x, y, 0.5 * Math.sin(Math.PI * f) * cl, 1.4, 'rgba(200,255,235,1)');
      spr(S.dot, x, y, 9, 0.85 * Math.sin(Math.PI * f) * cl);
    }
    for (const m of mesh) { const cl = clear(m.x, m.y); spr(S.mint, m.x, m.y, 6, (0.38 + 0.2 * Math.sin(t * 1.3 + m.ph)) * cl); if (m.flash > 0.02) { spr(S.glow, m.x, m.y, 60, 0.45 * m.flash * cl); spr(S.dot, m.x, m.y, 10, 0.8 * m.flash * cl); } }

    // shooting stars across the upper scene
    if (t > nextStar) { stars.push({ x: 950 + rnd() * 700, y: 30 + rnd() * 200, t0: t, len: 180 + rnd() * 140, dur: 0.75 + rnd() * 0.4 }); nextStar = t + 5 + rnd() * 6; }
    for (let i = stars.length - 1; i >= 0; i--) {
      const s0 = stars[i], f = (t - s0.t0) / s0.dur; if (f >= 1) { stars.splice(i, 1); continue; }
      const dx = -0.86, dy = 0.5, hx = s0.x + dx * s0.len * 2.2 * f, hy = s0.y + dy * s0.len * 2.2 * f, a = Math.sin(Math.PI * f) * clear(s0.x + dx * s0.len * 2.2 * f, s0.y + dy * s0.len * 2.2 * f);
      for (let k = 0; k < 10; k++) { const q = k / 10; line(hx - dx * s0.len * q, hy - dy * s0.len * q, hx - dx * s0.len * (q + 0.1), hy - dy * s0.len * (q + 0.1), 0.6 * a * (1 - q) * (1 - q), 1.6 * (1 - q) + 0.4, 'rgba(225,255,245,1)'); }
      spr(S.dot, hx, hy, 10, 0.9 * a);
    }

    // drifting particles
    for (const p of parts) {
      const path = PATHS[p.key];
      p.d += p.v * dt; if (p.d > path.total) p.d -= path.total;
      const pt = along(path, p.d);
      // the stream's start runs behind the stats row on desktop: the sparkles fade in gently over its first 220 px
      const edge = Math.min(1, p.d / (p.key === 'main' ? 220 : 60), (path.total - p.d) / 60);
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * p.tw + p.ph));
      const x = pt[0] + pt[2] * p.off, y = pt[1] + pt[3] * p.off;
      if (p.bokeh) spr(S.bokeh, x, y, p.size * 2.2, 0.32 * tw * edge);
      else spr(p.mint ? S.mint : S.dot, x, y, p.size * 3.2, (p.mint ? 0.7 : 0.85) * tw * edge);
    }

    // hexagon "blocks" rising from the stream, turning slowly
    for (const hx of hexes) {
      let age = t - hx.born; if (age > hx.life) { newHex(hx, t); age = 0; }
      const cx = hx.x + hx.vx * age, cy = hx.y + hx.vy * age, rot = hx.rot + hx.spin * age, a = 0.32 * Math.sin(Math.PI * age / hx.life) * clear(cx, cy);
      if (a > 0.004) {
        ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(150,250,215,1)'; ctx.lineWidth = Math.max(0.6, 1.1 * dpr); ctx.beginPath();
        for (let k = 0; k <= 6; k++) { const an = rot + k * Math.PI / 3; const px2 = X(cx + Math.cos(an) * hx.r), py2 = Y(cy + Math.sin(an) * hx.r * 0.9); k ? ctx.lineTo(px2, py2) : ctx.moveTo(px2, py2); }
        ctx.stroke(); spr(S.mint, cx, cy, hx.r * 1.2, a * 0.5);
      }
    }

    // rising motes
    for (const m of motes) {
      let age = t - m.born; if (age > m.life) { newMote(m, t); age = 0; }
      const f = age / m.life, a = Math.sin(Math.PI * f);
      spr(S.mint, m.x + m.vx * age, m.y + m.vy * age, m.size * 4, 0.55 * a);
    }

    // comets + node flares
    nodeBoost[0] = Math.max(0, nodeBoost[0] - dt * 1.6); nodeBoost[1] = Math.max(0, nodeBoost[1] - dt * 1.6);
    const ct = t % CYCLE;
    for (const c of COMETS) {
      let lt = ct - c.delay; if (lt < 0) lt += CYCLE;
      if (lt > c.dur) continue;
      const path = PATHS[c.key], f = lt / c.dur, e = f < 0.5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2;
      const head = path.total * e, vis = Math.min(1, f * 6, (1 - f) * 6) * c.s;
      const TAIL = 260, STEPS = 26;
      for (let k = STEPS; k >= 0; k--) {
        const d = head - (k / STEPS) * TAIL; if (d < 0) continue;
        const pt = along(path, d), q = 1 - k / STEPS;
        spr(S.mint, pt[0], pt[1], 7 + 14 * q, 0.10 * q * q * vis);
      }
      const hp = along(path, head);
      spr(S.glow, hp[0], hp[1], 120, 0.42 * vis);
      spr(S.dot, hp[0], hp[1], 16, 0.95 * vis);
      for (let i = 0; i < 2; i++) if (Math.hypot(hp[0] - NODES[i][0], hp[1] - NODES[i][1]) < 46) nodeBoost[i] = Math.max(nodeBoost[i], vis);
    }
    for (let i = 0; i < 2; i++) {
      const [nx, ny] = NODES[i];
      const br = 0.5 + 0.5 * Math.sin(t * 1.25 + i * 2.1);
      const b = nodeBoost[i];
      spr(S.glow, nx, ny, 170 + 40 * br + 90 * b, 0.22 + 0.16 * br + 0.45 * b);
      spr(S.dot, nx, ny, 22 + 10 * b, 0.35 + 0.25 * br + 0.5 * b);
      if (b > 0.02) {   // anamorphic streak + four-point star
        spr(S.mint, nx, ny, 70, 0.55 * b, 9, 0.09);
        spr(S.dot, nx, ny, 40, 0.5 * b, 4, 0.06);
        spr(S.dot, nx, ny, 40, 0.4 * b, 0.06, 3);
      }
    }
    // ripple rings (along the stream's angle) and spark bursts at the light nodes: on each flare, and now and then
    for (let i = 0; i < 2; i++) {
      const fire = (armed[i] && nodeBoost[i] > 0.5) || t > ringAt[i];
      if (nodeBoost[i] < 0.1) armed[i] = true;
      if (fire) {
        const byFlare = armed[i] && nodeBoost[i] > 0.5; armed[i] = armed[i] && !byFlare; ringAt[i] = t + 6 + rnd() * 3;
        rings.push({ i, t0: t, s: byFlare ? 1 : 0.6 });
        if (byFlare) for (let k = 0; k < (coarse ? 8 : 16); k++) { const an = rnd() * 6.28, v = 40 + rnd() * 90; sparks.push({ x: NODES[i][0], y: NODES[i][1], vx: Math.cos(an) * v, vy: Math.sin(an) * v * 0.7 - 20, t0: t, life: 0.6 + rnd() * 0.6, size: 1.5 + rnd() * 2 }); }
      }
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i], f = (t - r.t0) / 2.2; if (f >= 1) { rings.splice(i, 1); continue; }
      const [nx, ny] = NODES[r.i], rx = 12 + 170 * (1 - (1 - f) ** 3), a = 0.38 * r.s * (1 - f) * (1 - f);
      ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(160,255,225,1)'; ctx.lineWidth = Math.max(0.6, (1.6 - f) * dpr);
      ctx.beginPath(); ctx.ellipse(X(nx), Y(ny), U(rx), U(rx * 0.38), nodeAngle[r.i], 0, Math.PI * 2); ctx.stroke();
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s1 = sparks[i], age = t - s1.t0; if (age > s1.life) { sparks.splice(i, 1); continue; }
      const f = age / s1.life; spr(S.dot, s1.x + s1.vx * age, s1.y + s1.vy * age + 30 * age * age, s1.size * 3, 0.9 * (1 - f));
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---- clock and loop (own clock: at most 50 ms per frame)
  let raf = 0, sleepT = 0, last = 0, clock = 3, running = false, visible = true, dead = false, paceAt = 0;
  const PACE = coarse ? 32 : 0;
  const skip = (now) => {
    if (window.__fxPageScrolling === true) { if (now - paceAt < 62) return 62 - (now - paceAt); paceAt = now; return 0; }   // phones while scrolling: ~15 fps, never stopped
    if (PACE && now - paceAt < PACE - 4) return Math.max(1, PACE - (now - paceAt) - 4);
    paceAt = now; return 0;
  };
  const frame = (now) => {
    raf = 0; if (!running || dead) return;
    const wait = skip(now);
    if (wait) { sleepT = setTimeout(() => { sleepT = 0; if (running && !raf) raf = requestAnimationFrame(frame); }, wait); return; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; clock += dt;
    draw(clock, dt);
    raf = requestAnimationFrame(frame);
  };
  const shouldRun = () => visible && !document.hidden && !reduce.matches && !window.__fxNavPaused && !document.documentElement.classList.contains('fx-bg-wait');
  const update = () => {
    const run = shouldRun();
    if (run && !running) { running = true; last = 0; if (!raf) raf = requestAnimationFrame(frame); }
    else if (!run && running) { running = false; cancelAnimationFrame(raf); raf = 0; clearTimeout(sleepT); }
  };
  resize();
  draw(clock, 0);   // the first frame at once (also the still frame under reduced motion)
  const io = new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; update(); }, { rootMargin: '120px 0px' });
  io.observe(layer);
  const ro = new ResizeObserver(() => { resize(); if (!running) draw(clock, 0); });
  ro.observe(layer);
  const onVis = () => update();
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('fx:navgate', onVis);
  const mo = new MutationObserver(onVis); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  reduce.addEventListener && reduce.addEventListener('change', onVis);
  update();
  requestAnimationFrame(() => layer.classList.add('fxk--live'));
  return () => { dead = true; running = false; cancelAnimationFrame(raf); clearTimeout(sleepT); io.disconnect(); ro.disconnect(); mo.disconnect(); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('fx:navgate', onVis); };
}
