// Account Types hero: the animation layer over the owner's ribbon artwork (graphite ribbons with gold rims, warm
// light, a reflective floor; fxlyf-account-types-background-8k.zip, 2026-11-26), drawn on ONE canvas.
// Shared by the rebuild (components/backgrounds/AccountHeroBackdrop.tsx) and the local reference site
// (scripts/build-account-extras.mjs transpiles this file + account-geometry.ts to hashgraphvc-local/fx-bg/account/).
//
// Built the same way as the Metals / Forex heroes (lessons from their glitch rounds):
//   - one clock drives everything; it advances at most 50 ms per frame (a hitch never makes anything jump);
//   - it starts on the first visible frame with a soft light fade;
//   - every effect fades to zero before it repeats (no pops at a loop restart);
//   - light runs exactly on the picture's gold rims (lib/fx-bg/account-geometry.ts, traced on the artwork by
//     scripts/remaster-account-8k.py);
//   - drawn at the screen's real pixel density (<= 2x, <= 12 MP), additive warm light; nothing follows the mouse;
//   - paused off screen and in hidden tabs; prefers-reduced-motion: not started (the still picture shows).
//
// Layers: warm light breathing on the wall; a faint sheen breathing along each rim; light pulses gliding along the
// three gold rims from the floor up to the right edge, with a soft tail and their reflection on the floor; the
// six light spots on the rims flaring as a pulse passes (with a star glint) and breathing in between; the floor
// reflections shimmering and brightening under a passing pulse; gold motes drifting up along the ribbons; a few
// large soft bokeh discs.
import { ACCT_W, ACCT_H, ACCT_FLOOR, RIMS, HOTSPOTS, REFLECTIONS } from './account-geometry';

/** Phones (<= 768 px) get a slice of the art from x = ACCT_PHONE_X0, placed at ACCT_PHONE_AX (0 = left, 1 = right);
 *  styles/fx-account-hero.css uses the same numbers for the picture. */
export const ACCT_PHONE = '(max-width: 768px)';
export const ACCT_PHONE_X0 = 620;
export const ACCT_PHONE_AX = 0.62;
/** on phones the picture's box is ACCT_PHONE_HF of the hero's height (at least as wide as the hero), at the bottom */
export const ACCT_PHONE_HF = 0.6;

type Pt = [number, number];
const TAU = Math.PI * 2;
const frac = (v: number) => v - Math.floor(v);
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => { const x = clamp01(v); return x * x * (3 - 2 * x); };
const bell = (q: number) => Math.sin(Math.PI * clamp01(q));
function hash(n: number) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

function sprite(rgb: string, size = 64, core = 0.55) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!; const r = size / 2;
  const grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, `rgba(${rgb},1)`); grd.addColorStop(0.22, `rgba(${rgb},${core})`);
  grd.addColorStop(0.55, `rgba(${rgb},${core * 0.22})`); grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  return c;
}
function pool(rgb: string, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!; const r = size / 2;
  const grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, `rgba(${rgb},1)`); grd.addColorStop(0.5, `rgba(${rgb},.36)`); grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  return c;
}
function star() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!; const r = S / 2;
  const core = g.createRadialGradient(r, r, 0, r, r, r * 0.32);
  core.addColorStop(0, 'rgba(255,252,240,1)'); core.addColorStop(0.3, 'rgba(255,230,170,.55)'); core.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = core; g.fillRect(0, 0, S, S);
  for (const [w, len, a] of [[S * 0.018, 1, 0.95], [S * 0.008, 0.62, 0.7]] as const) {
    for (const rot of len === 1 ? [0, Math.PI / 2] : [Math.PI / 4, -Math.PI / 4]) {
      g.save(); g.translate(r, r); g.rotate(rot);
      const lg = g.createLinearGradient(-r * len, 0, r * len, 0);
      lg.addColorStop(0, 'rgba(255,236,190,0)'); lg.addColorStop(0.5, `rgba(255,250,235,${a})`); lg.addColorStop(1, 'rgba(255,236,190,0)');
      g.fillStyle = lg; g.beginPath(); g.ellipse(0, 0, r * len, w, 0, 0, TAU); g.fill(); g.restore();
    }
  }
  return c;
}
function bokeh() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!; const r = S / 2;
  const grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, 'rgba(255,214,150,.55)'); grd.addColorStop(0.72, 'rgba(255,214,150,.62)');
  grd.addColorStop(0.86, 'rgba(255,226,175,.8)'); grd.addColorStop(1, 'rgba(255,214,150,0)');
  g.fillStyle = grd; g.fillRect(0, 0, S, S);
  return c;
}

/** soft light rays for the aura behind the coin (drawn once; rotated slowly) */
function rays() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!; const r = S / 2;
  g.translate(r, r);
  for (let i = 0; i < 22; i++) {
    const a0 = (i / 22) * TAU + hash(i + 70) * 0.12, w = 0.035 + hash(i + 80) * 0.06, len = r * (0.75 + 0.25 * hash(i + 90));
    const grd = g.createRadialGradient(0, 0, r * 0.18, 0, 0, len);
    const al = 0.25 + 0.5 * hash(i + 99);
    grd.addColorStop(0, `rgba(255,214,150,${al})`); grd.addColorStop(0.55, `rgba(255,200,130,${al * 0.35})`); grd.addColorStop(1, 'rgba(255,190,110,0)');
    g.fillStyle = grd; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, len, a0 - w, a0 + w); g.closePath(); g.fill();
  }
  // soften the rays into each other
  const c2 = document.createElement('canvas'); c2.width = c2.height = S;
  const g2 = c2.getContext('2d')!; g2.filter = 'blur(6px)'; g2.drawImage(c, 0, 0);
  return c2;
}

/** a rim as a polyline with arc length, sampled by fraction 0..1 (0 = at the floor, 1 = right edge) */
class Rim {
  pts: Pt[]; cum: number[]; len: number;
  constructor(raw: ReadonlyArray<readonly [number, number]>) {
    this.pts = raw.map(([x, y]) => [x, y]);
    this.cum = [0];
    for (let i = 1; i < this.pts.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(this.pts[i][0] - this.pts[i - 1][0], this.pts[i][1] - this.pts[i - 1][1]));
    this.len = this.cum[this.cum.length - 1] || 1;
  }
  at(f: number): Pt {
    const d = clamp01(f) * this.len;
    let lo = 0, hi = this.cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.cum[m] < d) lo = m; else hi = m; }
    const r = (d - this.cum[lo]) / ((this.cum[hi] - this.cum[lo]) || 1);
    const a = this.pts[lo], b = this.pts[hi];
    return [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r];
  }
}

export interface AccountCanvasOptions {
  /** elements the layer dims behind (the hero's text on phones, where the art sits behind it) */
  avoid?: () => Element[];
  /** the hero's centre-piece (the coin): a slowly turning aura of light rays shines behind it */
  focus?: () => Element | null;
}
type Box = { x: number; y: number; w: number; h: number };

/** Starts the canvas animation in the .fx-acct-bg layer (creates canvas.fx-acct-bg__canvas when missing).
 *  Returns a stop function. */
export function mountAccountCanvas(layer: HTMLElement, opts: AccountCanvasOptions = {}): () => void {
  if (layer.dataset.fxaCanvas) return () => {};
  let canvas = layer.querySelector<HTMLCanvasElement>('canvas.fx-acct-bg__canvas');
  if (!canvas) {
    canvas = document.createElement('canvas'); canvas.className = 'fx-acct-bg__canvas'; canvas.setAttribute('aria-hidden', 'true');
    layer.appendChild(canvas);
  }
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return () => {};
  layer.dataset.fxaCanvas = '1';
  const cv = canvas;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const phoneQ = window.matchMedia(ACCT_PHONE);

  const GOLD = sprite('255,206,128'), CREAM = sprite('255,248,230', 64, 0.75), WARM = pool('255,196,120');
  const STAR = star(), BOKEH = bokeh(), RAYS = rays();
  const rims = RIMS.map((r) => new Rim(r));
  // the ribbons' brushed faces lie just below each gold rim: the same curve moved 16 art px along its normal
  const faces = rims.map((rim) => new Rim(rim.pts.map(([x, y], i) => {
    const a = rim.pts[Math.max(0, i - 1)], b = rim.pts[Math.min(rim.pts.length - 1, i + 1)];
    const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
    return [x - (ty / l) * 16, y + (tx / l) * 16] as const;
  })));
  // slow volumetric haze in the light at the top right
  const haze = Array.from({ length: 4 }, (_, i) => ({
    x: 1180 + hash(i + 201) * 420, y: 60 + hash(i + 211) * 260, rx: 170 + hash(i + 221) * 120, ry: 90 + hash(i + 231) * 70,
    dx: 40 + hash(i + 241) * 50, dy: -(10 + hash(i + 251) * 25), dur: 30 + hash(i + 261) * 16, off: hash(i + 271) * 40, a: 0.025 + hash(i + 281) * 0.02,
  }));
  const rimPaths = rims.map((rim) => { const p = new Path2D(); rim.pts.forEach(([x, y], j) => (j ? p.lineTo(x, y) : p.moveTo(x, y))); return p; });
  // each rim's light pulse: cycle, phase, travel time; staggered so one pulse at a time is the usual case
  const PULSE = 11, TRAVEL = 4.6;
  const pulses = rims.map((rim, i) => ({ rim, ph: 0.6 + i * 3.7 }));
  // where each hot spot lies along its rim (nearest rim point), so it flares when the pulse passes
  const spots = HOTSPOTS.map(([x, y, b]) => {
    let best = { ri: 0, f: 0, d: 1e9 };
    rims.forEach((rim, ri) => rim.pts.forEach((p, k) => {
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < best.d) best = { ri, f: rim.cum[k] / rim.len, d };
    }));
    return { x, y, b: b / 170, ...best };
  });
  const motes = Array.from({ length: 30 }, (_, i) => ({
    x: 560 + hash(i + 1) * 1050, y: 120 + hash(i + 31) * 470, r: 0.9 + hash(i + 7) * 1.4, a: 0.28 + hash(i + 9) * 0.45,
    dx: 50 + hash(i + 13) * 90, dy: -(40 + hash(i + 41) * 70), dur: 13 + hash(i + 17) * 10, off: hash(i + 19) * 30, tw: 1.6 + hash(i + 23) * 2,
  }));
  const discs = Array.from({ length: 6 }, (_, i) => ({
    x: 1000 + hash(i + 101) * 620, y: 90 + hash(i + 131) * 420, r: 10 + hash(i + 107) * 14, a: 0.03 + hash(i + 109) * 0.035,
    dx: 20 + hash(i + 113) * 40, dy: -(20 + hash(i + 141) * 40), dur: 24 + hash(i + 117) * 14, off: hash(i + 119) * 40,
  }));

  // ---- geometry: art px -> CSS px, mapped like the picture (cover; right-aligned, or ACCT_PHONE_AX on phones)
  // The canvas covers only the part of the hero where the art is (everything drawn lies right of art x = ART_LEFT;
  // the left third of the hero is plain black): fewer pixels to clear and upload every frame.
  const ART_LEFT = 540;
  let W = 0, H = 0, k = 1, s = 1, ox = 0, oy = 0, cl = 0, phone = false, avoid: Box[] = [];
  const measure = () => {
    const r = layer.getBoundingClientRect();
    W = r.width; H = r.height;
    if (!W || !H) return;
    phone = phoneQ.matches;
    const x0 = phone ? ACCT_PHONE_X0 : 0, aw = ACCT_W - x0, ax = phone ? ACCT_PHONE_AX : 1, hf = phone ? ACCT_PHONE_HF : 1, ay = phone ? 1 : 0.5;
    const dpr = window.devicePixelRatio || 1;
    s = Math.max(W / aw, (H * hf) / ACCT_H);
    ox = (W - aw * s) * ax - x0 * s; oy = (H - ACCT_H * s) * ay;
    cl = Math.max(0, Math.floor(ox + ART_LEFT * s));
    const vw = W - cl;
    k = Math.min(dpr, 1.5, Math.sqrt(3e6 / (vw * H)));
    const cw = Math.round(vw * k), ch = Math.round(H * k);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    cv.style.left = `${cl}px`; cv.style.width = `${vw}px`;
    avoid = (opts.avoid?.() || []).map((e) => { const b = e.getBoundingClientRect(); return { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height }; })
      .filter((b) => b.w > 20 && b.h > 10);
    measureFocus();
  };
  // the coin, in art px (it floats and reveals: re-read a few times a second, not every frame)
  let fc: { x: number; y: number; r: number } | null = null, focusAt = 0;
  function measureFocus() {
    const e = opts.focus?.(); const lr = layer.getBoundingClientRect();
    if (!e || !s) { fc = null; return; }
    const b = e.getBoundingClientRect();
    if (b.width < 20) { fc = null; return; }
    fc = { x: (b.left - lr.left + b.width / 2 - ox) / s, y: (b.top - lr.top + b.height / 2 - oy) / s, r: Math.min(b.width, b.height) / 2 / s };
  }
  // behind the hero's text (on every screen size: at some widths the first rim's base runs behind the paragraph)
  const behindText = (x: number, y: number) => {
    const cx = ox + s * x, cy = oy + s * y;
    return avoid.some((b) => cx > b.x - 12 && cx < b.x + b.w + 12 && cy > b.y - 12 && cy < b.y + b.h + 12);
  };
  const glow = (img: HTMLCanvasElement, x: number, y: number, rx: number, a: number, ry = rx) => {
    if (a <= 0.004) return;
    ctx.globalAlpha = a > 1 ? 1 : a; ctx.drawImage(img, x - rx, y - ry, rx * 2, ry * 2);
  };
  const px = () => 1 / (s * k);
  // pulse head position along its rim (0..1) and strength at time t; -1 when no pulse is on the rim
  const pulseAt = (p: { ph: number }, t: number) => {
    const q = (frac((t - p.ph) / PULSE) * PULSE) / TRAVEL;
    if (q <= 0 || q >= 1) return { f: -1, a: 0 };
    const e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; // ease in-out
    return { f: -0.04 + 1.1 * e, a: Math.min(smooth(q / 0.12), smooth((1 - q) / 0.14)) };
  };

  const draw = (t: number, A: number) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(k * s, 0, 0, k * s, k * (ox - cl), k * oy);
    ctx.globalCompositeOperation = 'lighter';
    const P = phone ? 0.75 : 1;
    const heads = pulses.map((p) => ({ ...pulseAt(p, t), rim: p.rim }));

    // 1. warm light breathing on the wall (top right) and over the ribbons' bend
    glow(WARM, 1530, 110, 230, A * P * (0.06 + 0.05 * (0.5 - 0.5 * Math.cos(TAU * t / 8))), 170);
    glow(WARM, 880, 420, 200, A * P * (0.04 + 0.04 * (0.5 - 0.5 * Math.cos(TAU * (t - 2.5) / 9))), 190);

    // 1b. drifting haze in the light (very faint, large, slow)
    for (const hz of haze) {
      const q = frac((t + hz.off) / hz.dur);
      glow(WARM, hz.x + hz.dx * q, hz.y + hz.dy * q, hz.rx, A * P * hz.a * bell(q), hz.ry);
    }

    // 1c. aura behind the coin: soft light rays turning slowly (one turn in 120 s), breathing
    if (fc) {
      const br = 0.5 - 0.5 * Math.cos(TAU * t / 6.5);
      ctx.save(); ctx.translate(fc.x, fc.y); ctx.rotate((TAU * t) / 120);
      const R = fc.r * 2.1;
      ctx.globalAlpha = A * P * (0.32 + 0.16 * br); ctx.drawImage(RAYS, -R, -R, R * 2, R * 2);
      ctx.rotate((-TAU * t) / 60); // a second, fainter set turning the other way: the rays shimmer as they cross
      ctx.globalAlpha = A * P * (0.14 + 0.1 * (1 - br)); ctx.drawImage(RAYS, -R * 0.85, -R * 0.85, R * 1.7, R * 1.7);
      ctx.restore();
      glow(WARM, fc.x, fc.y, fc.r * 1.35, A * P * (0.07 + 0.05 * br));
    }

    // 1d. satin light gliding slowly along each ribbon's brushed face (below its rim), half a cycle after its rim pulse
    ctx.lineCap = 'butt';
    faces.forEach((face, i) => {
      const q = (frac((t - pulses[i].ph - PULSE / 2) / PULSE) * PULSE) / 8; // 8 s of each 11 s
      if (q <= 0 || q >= 1) return;
      const c = -0.2 + 1.4 * q, half = 0.2, N = 14, env = bell(q);
      for (let j = 0; j < N; j++) {
        const f0 = c - half + (2 * half * j) / N, f1 = f0 + (2 * half) / N;
        if (f1 < 0 || f0 > 1) continue;
        const [x0, y0] = face.at(Math.max(0, f0)), [x1, y1] = face.at(Math.min(1, f1));
        const w = bell((j + 0.5) / N);
        const dim = behindText(x1, y1) ? 0.25 : 1;
        ctx.globalAlpha = A * P * env * w * w * 0.12 * dim; ctx.strokeStyle = 'rgb(255,238,212)'; ctx.lineWidth = 24;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
    });

    // 2. a faint sheen breathing along each rim (thin warm line exactly on the drawn rim)
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    rims.forEach((rim, i) => {
      const a = A * P * (0.05 + 0.06 * (0.5 - 0.5 * Math.cos(TAU * (t / 7 + i * 0.31))));
      ctx.globalAlpha = a; ctx.strokeStyle = 'rgb(255,214,150)'; ctx.lineWidth = Math.max(1.1, px() * 1.3);
      ctx.stroke(rimPaths[i]);
    });

    // 3. light pulses gliding along the rims: a lit stretch of rim with a soft tail, a bright head, and its
    //    reflection on the floor while it is low
    ctx.lineCap = 'butt'; // flat ends: overlapping round caps would add bright beads along the lit stretch
    for (const h of heads) {
      if (h.f < 0 || h.a < 0.004) continue;
      const a = A * P * h.a, TAIL = 0.3, N = 16;
      // the lit stretch: short strokes fading toward the tail
      for (let j = 0; j < N; j++) {
        const f0 = h.f - (TAIL * (j + 1)) / N, f1 = h.f - (TAIL * j) / N;
        if (f1 < 0 || f0 > 1) continue;
        const [x0, y0] = h.rim.at(Math.max(0, f0)), [x1, y1] = h.rim.at(Math.min(1, f1));
        const q = 1 - j / N;
        const dim = behindText(x1, y1) ? 0.22 : 1;
        ctx.globalAlpha = Math.min(1, a * 1.05 * q * q) * dim; ctx.strokeStyle = 'rgb(255,230,178)'; ctx.lineWidth = Math.max(1.6, px() * 1.8) * (0.55 + 0.75 * q);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        if (j % 2 === 0) glow(GOLD, x1, y1, 7 + 8 * q, a * 0.42 * q * dim);
      }
      if (h.f >= 0 && h.f <= 1) {
        const [hx, hy] = h.rim.at(h.f), dh = behindText(hx, hy) ? 0.22 : 1;
        glow(WARM, hx, hy, 60, a * 0.32 * dh, 40); glow(GOLD, hx, hy, 16, a * 0.85 * dh); glow(CREAM, hx, hy, 4.4, a * dh);
        // reflection on the floor: mirrored about the floor line, dimmer and stretched, only while the head is low
        const ry = 2 * ACCT_FLOOR - hy, near = smooth(1 - (ACCT_FLOOR - hy) / 260);
        if (near > 0.01) glow(GOLD, hx, ry, 9, a * 0.3 * near, 26);
      }
    }
    // 3b. tiny sparks shed by each pulse head: born every 0.08 s where the head was, drifting off and falling
    pulses.forEach((p, ri) => {
      if (heads[ri].f < 0) return;
      for (let j = 0; j < 12; j++) {
        const n = Math.floor(t / 0.08) - j, ts = n * 0.08, age = t - ts;
        if (age > 0.95) continue;
        const h0 = pulseAt(p, ts);
        if (h0.f < 0 || h0.f > 1) continue;
        const [x0, y0] = p.rim.at(h0.f), sd = n * 3 + ri * 1000;
        const ang = -Math.PI * (0.15 + 0.75 * hash(sd)), sp = 18 + 34 * hash(sd + 1);
        const x = x0 + Math.cos(ang) * sp * age - 10 * age, y = y0 + Math.sin(ang) * sp * age + 26 * age * age;
        if (behindText(x, y)) continue;
        const a = A * P * h0.a * Math.pow(1 - age / 0.95, 2) * (0.5 + 0.5 * hash(sd + 2));
        glow(GOLD, x, y, 2.6, a * 0.5); glow(CREAM, x, y, 0.9 + 0.6 * hash(sd + 3), a);
      }
    });

    // 4. the light spots on the rims: breathing, flaring when a pulse passes (with a star glint)
    spots.forEach((sp, i) => {
      const h = heads[sp.ri];
      const near = h.f >= -0.1 ? Math.exp(-Math.pow((h.f - sp.f) / 0.05, 2)) * h.a : 0;
      const breathe = 0.5 - 0.5 * Math.cos(TAU * (t / (5.5 + hash(i) * 2) + hash(i + 3)));
      glow(GOLD, sp.x, sp.y, 26, A * P * sp.b * (0.07 + 0.07 * breathe + 0.45 * near), 16);
      glow(CREAM, sp.x, sp.y, 4, A * P * sp.b * (0.15 + 0.15 * breathe + 0.6 * near));
      if (near > 0.05 && !behindText(sp.x, sp.y)) {
        const v = near * near, size = 22 + 8 * hash(i + 9);
        ctx.save(); ctx.translate(sp.x, sp.y); ctx.rotate(0.3 * (h.f - sp.f) / 0.05);
        ctx.globalAlpha = A * P * v * 0.85; ctx.drawImage(STAR, -size * v, -size * v, size * 2 * v, size * 2 * v);
        ctx.restore();
      }
    });

    // 5. floor reflections: a slow shimmer, brighter while a pulse passes above
    REFLECTIONS.forEach(([x, y, b], i) => {
      let lift = 0;
      for (const h of heads) if (h.f >= 0 && h.f <= 1) { const [hx] = h.rim.at(h.f); lift = Math.max(lift, Math.exp(-Math.pow((hx - x) / 90, 2)) * h.a); }
      const sh = 0.5 + 0.3 * Math.sin(TAU * t / (4.3 + i * 0.7) + i) + 0.2 * Math.sin(TAU * t / (1.9 + i * 0.3) + i * 2);
      glow(WARM, x, y, 34, A * P * (b / 135) * (0.05 + 0.05 * sh + 0.18 * lift), 70);
    });

    // 6. gold motes drifting up along the ribbons; a few large soft bokeh discs
    for (const m of motes) {
      const q = frac((t + m.off) / m.dur);
      const x = m.x + m.dx * q + 5 * Math.sin(TAU * (q * 1.4 + m.off)), y = m.y + m.dy * q;
      if (behindText(x, y)) continue;
      const a = A * P * m.a * Math.pow(bell(q), 1.2) * (0.72 + 0.28 * Math.sin(TAU * (t / m.tw + m.off)));
      glow(GOLD, x, y, m.r * 2.6, a * 0.5); glow(CREAM, x, y, m.r * 0.9, a * 0.75);
    }
    for (const d of discs) {
      const q = frac((t + d.off) / d.dur);
      const x = d.x + d.dx * q, y = d.y + d.dy * q;
      if (behindText(x, y)) continue;
      glow(BOKEH, x, y, d.r, A * P * d.a * Math.pow(bell(q), 1.5));
    }
    ctx.globalAlpha = 1;
  };

  // ---- clock and loop: starts immediately with its own clock from 0 (max 50 ms per frame), fade-in 1.2 s
  let raf = 0, last = 0, clock = 0, born = -1, visible = true, running = false;
  // Render on the display clock; bounded decorative buffers preserve the frame budget on phones.
  const frame = (now: number) => {
    raf = 0;
    if (!running) return;
    if (born < 0) { born = 0; clock = 0; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now; clock += dt;
    if (opts.focus && now - focusAt > 250) { focusAt = now; measureFocus(); }
    if (W && H) draw(clock, smooth(clock / 1.2));
    raf = requestAnimationFrame(frame);
  };
  const update = () => {
    const run = visible && !document.hidden && !reduce.matches;
    if (run && !running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
    if (!run && running) { running = false; cancelAnimationFrame(raf); raf = 0; }
    if (reduce.matches) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); }
  };
  const ro = new ResizeObserver(() => { measure(); if (!running && born >= 0 && W && H && !reduce.matches) draw(clock, smooth(clock / 1.2)); });
  ro.observe(layer);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }, { rootMargin: '80px 0px' });
  io.observe(layer);
  const onPhone = () => measure();
  phoneQ.addEventListener?.('change', onPhone);
  document.addEventListener('visibilitychange', update);
  reduce.addEventListener?.('change', update);
  const later = [setTimeout(measure, 1500), setTimeout(measure, 4000)];
  measure(); update();
  return () => {
    running = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); later.forEach(clearTimeout);
    document.removeEventListener('visibilitychange', update);
    reduce.removeEventListener?.('change', update);
    phoneQ.removeEventListener?.('change', onPhone);
    cv.remove();
    delete layer.dataset.fxaCanvas;
  };
}

/** The hero's coin (both sites use the captured class names). */
export function accountFocus(section: Element): () => Element | null {
  return () => section.querySelector('[class*="__vector3dImg"]');
}

/** The hero's text column (both sites use the captured class names). */
export function accountAvoid(section: Element): () => Element[] {
  return () => Array.from(section.querySelectorAll('[class*="__leftrightAlignment"] > *'));
}
