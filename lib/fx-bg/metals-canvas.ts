// Metals page hero: the whole animation layer over the owner's precious-metals artwork, drawn on ONE canvas.
// Shared by the rebuild (components/backgrounds/MetalsHeroBackdrop.tsx) and the local reference site
// (scripts/build-metals-extras.mjs transpiles this file + metals-geometry.ts to hashgraphvc-local/fx-bg/metals/).
//
// Why a canvas (2026-11-25, owner: "again glitch", "some parts make mistakes"): the earlier layer was a full-hero SVG
// with ~100 CSS-animated elements (opacity, stroke-dashoffset). Edge re-rasterises that SVG every frame on the main
// thread: measured ~200 ms of main-thread work per second (style recalc + paint + layerize), the page dropped to
// 30 fps at 1440x900 @2x. Its gold candle overlay came from a blurry detection, so the gold blocks sat half off the
// candles and lit no wicks, and its comet was a white straight line cutting across the chart. Here:
//   - one clock drives everything (nothing drifts apart; the clock advances at most 50 ms per frame, so a hitch
//     never makes anything jump); every effect fades to zero before it repeats (no pops at a loop restart);
//   - the candles are the SAME geometry the 8K picture draws (lib/fx-bg/metals-geometry.ts, written by
//     scripts/remaster-metals-8k.py), so the light sits exactly on each body and wick;
//   - it draws at the screen's real pixel density (vector-sharp, capped at ~12 MP of canvas), ~1-2 ms per frame;
//   - paused off screen and in hidden tabs; prefers-reduced-motion: not started (the still picture shows).
//
// Layers (all warm gold light, additive; nothing sweeps across the background):
//   warm glow breathing on the lit panels and on the floor; bevel edges catching the light in turn, each with a
//   highlight gliding slowly along the polished edge and its reflection on the floor; sparks running down an edge
//   into the floor (soft landing pool + reflection); star glints on the edges; a gold light wave along the floor
//   chart with a soft glow riding the price line; a live candle forming at the chart's tip with a dashed last-price
//   line; drifting light: fine gold motes and a few large soft bokeh discs.
import { ART_W, ART_H, BEVELS, CANDLES, CANDLE_BODY_W } from './metals-geometry';

/** Picture tiers: CSS (styles/fx-metals-hero.css) picks the file; on phones (<= 768 px) the picture is only the art
 *  from x = PHONE_X0, so the canvas must map the same window. */
export const METALS_PHONE = '(max-width: 768px)';
export const METALS_PHONE_X0 = 960;

type Pt = [number, number];
const TAU = Math.PI * 2;
const FLOOR_Y = 588; // where the panels meet the reflective floor (art px)
const frac = (v: number) => v - Math.floor(v);
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => { const x = clamp01(v); return x * x * (3 - 2 * x); };
const bell = (q: number) => Math.sin(Math.PI * clamp01(q)); // 0 -> 1 -> 0, smooth at both ends of a cycle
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
/** soft wide glow (for the big warm light pools) */
function pool(rgb: string, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!; const r = size / 2;
  const grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, `rgba(${rgb},1)`); grd.addColorStop(0.5, `rgba(${rgb},.36)`); grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  return c;
}
/** vertical light streak along a bevel edge: gaussian across, bright in the upper-middle, fading at both ends */
function streak() {
  const c = document.createElement('canvas'); c.width = 32; c.height = 256;
  const g = c.getContext('2d')!;
  const img = g.createImageData(32, 256);
  for (let y = 0; y < 256; y++) {
    const v = y / 255, along = v < 0.3 ? smooth(v / 0.3) : 1 - smooth((v - 0.3) / 0.7) * 0.85;
    const end = smooth((1 - v) / 0.12);
    for (let x = 0; x < 32; x++) {
      const d = (x - 15.5) / 15.5, a = Math.exp(-d * d * 9) * along * end;
      const i = (y * 32 + x) * 4;
      img.data[i] = 255; img.data[i + 1] = 222; img.data[i + 2] = 160; img.data[i + 3] = Math.round(a * 255);
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}
/** four-point star with a soft core (drawn at 256 px: stays crisp at 2x on big screens) */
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
/** bokeh disc: flat soft body with a slightly brighter rim */
function bokeh() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!; const r = S / 2;
  const grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, 'rgba(255,214,150,.55)'); grd.addColorStop(0.72, 'rgba(255,214,150,.62)');
  grd.addColorStop(0.86, 'rgba(255,226,175,.8)'); grd.addColorStop(1, 'rgba(255,214,150,0)');
  g.fillStyle = grd; g.fillRect(0, 0, S, S);
  return c;
}

export interface MetalsCanvasOptions {
  /** elements the layer dims behind (the hero's text on phones, where the art sits behind it) */
  avoid?: () => Element[];
}
type Box = { x: number; y: number; w: number; h: number };

/** Starts the canvas animation in the .fx-metals-bg layer (creates canvas.fx-metals-bg__canvas when missing).
 *  Returns a stop function. */
export function mountMetalsCanvas(layer: HTMLElement, opts: MetalsCanvasOptions = {}): () => void {
  if (layer.dataset.fxmCanvas) return () => {};
  let canvas = layer.querySelector<HTMLCanvasElement>('canvas.fx-metals-bg__canvas');
  if (!canvas) {
    canvas = document.createElement('canvas'); canvas.className = 'fx-metals-bg__canvas'; canvas.setAttribute('aria-hidden', 'true');
    layer.appendChild(canvas);
  }
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return () => {};
  layer.dataset.fxmCanvas = '1';
  const cv = canvas;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const phoneQ = window.matchMedia(METALS_PHONE);

  const GOLD = sprite('255,206,120'), CREAM = sprite('255,248,228', 64, 0.75), WARM = pool('255,190,105'), STREAK = streak(), STAR = star(), BOKEH = bokeh();

  // ---- the floor chart: candle centres, the price line, and where the light wave reaches each candle
  const centers: Pt[] = CANDLES.map(([x, bt, bb]) => [x, (bt + bb) / 2]);
  const line: Pt[] = centers.map((p, i) => {
    const a = centers[Math.max(0, i - 1)], b = centers[Math.min(centers.length - 1, i + 1)];
    return [p[0], (a[1] + 2 * p[1] + b[1]) / 4];
  });
  const cum = [0];
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const total = cum[cum.length - 1] || 1;
  const pos = cum.map((c) => c / total); // 0..1 along the chart
  const lineAt = (f: number): Pt => {
    const x = clamp01(f) * total;
    let i = 0; while (i < cum.length - 2 && cum[i + 1] < x) i++;
    const r = (x - cum[i]) / ((cum[i + 1] - cum[i]) || 1);
    return [line[i][0] + (line[i + 1][0] - line[i][0]) * r, line[i][1] + (line[i + 1][1] - line[i][1]) * r];
  };
  const tip = CANDLES[CANDLES.length - 1];
  const spacing = CANDLES.length > 5 ? (tip[0] - CANDLES[CANDLES.length - 6][0]) / 5 : 16;
  const live = { x: tip[0] + spacing, open: tip[1] }; // the chart ends in a rally: the last close is the body top
  const chartLeft = CANDLES[0]?.[0] ?? 750;
  const WAVE = 9.5, WAVE_SPAN = 4.2, WAVE_DELAY = 0.8; // s

  // ---- sparks (bevel index, phase), glint spots, drifting light
  const lit = BEVELS.map((b, i) => ({ i, b })).filter(({ b }) => b[3] >= 60 && b[2] - b[1] > 300);
  const DRIPS = [0, 2.1, 4.3, 6.2, 8.4].map((ph, j) => ({ b: lit[(j * 3 + 1) % lit.length].b, ph }));
  const DRIP = 10.5;
  const motes = Array.from({ length: 26 }, (_, i) => ({
    x: 760 + hash(i + 1) * 880, y: 240 + hash(i + 31) * 640, r: 0.9 + hash(i + 7) * 1.5, a: 0.3 + hash(i + 9) * 0.45,
    dx: (hash(i + 13) - 0.5) * 60, rise: 120 + hash(i + 41) * 90, dur: 12 + hash(i + 17) * 10, off: hash(i + 19) * 30, tw: 1.5 + hash(i + 23) * 2,
  }));
  const discs = Array.from({ length: 7 }, (_, i) => ({
    x: 1040 + hash(i + 101) * 590, y: 140 + hash(i + 131) * 470, r: 9 + hash(i + 107) * 14, a: 0.035 + hash(i + 109) * 0.04,
    dx: (hash(i + 113) - 0.5) * 50, dy: -(30 + hash(i + 141) * 50), dur: 22 + hash(i + 117) * 14, off: hash(i + 119) * 40,
  }));

  // ---- geometry: art px -> CSS px, mapped like the picture (right-anchored cover, vertically centred)
  let W = 0, H = 0, k = 1, s = 1, ox = 0, oy = 0, phone = false, avoid: Box[] = [];
  const measure = () => {
    const r = layer.getBoundingClientRect();
    W = r.width; H = r.height;
    if (!W || !H) return;
    phone = phoneQ.matches;
    const x0 = phone ? METALS_PHONE_X0 : 0, aw = ART_W - x0;
    const dpr = window.devicePixelRatio || 1;
    k = Math.min(dpr, 1.5, Math.sqrt(3e6 / (W * H)));
    const cw = Math.round(W * k), ch = Math.round(H * k);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    s = Math.max(W / aw, H / ART_H); ox = W - ART_W * s; oy = (H - ART_H * s) / 2;
    avoid = (opts.avoid?.() || []).map((e) => { const b = e.getBoundingClientRect(); return { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height }; })
      .filter((b) => b.w > 20 && b.h > 10);
  };
  const behindText = (x: number, y: number) => {
    if (!phone) return false;
    const cx = ox + s * x, cy = oy + s * y;
    return avoid.some((b) => cx > b.x - 12 && cx < b.x + b.w + 12 && cy > b.y - 12 && cy < b.y + b.h + 12);
  };

  const glow = (img: HTMLCanvasElement, x: number, y: number, rx: number, a: number, ry = rx) => {
    if (a <= 0.004) return;
    ctx.globalAlpha = a > 1 ? 1 : a; ctx.drawImage(img, x - rx, y - ry, rx * 2, ry * 2);
  };
  const px = () => 1 / (s * k); // one device pixel in art px

  const draw = (t: number, A: number) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(k * s, 0, 0, k * s, k * ox, k * oy);
    ctx.globalCompositeOperation = 'lighter';
    const P = phone ? 0.75 : 1; // the art sits behind the text on phones: a little calmer there

    // 1. warm light breathing on the lit panels and on the floor (7 s)
    const br = 0.5 - 0.5 * Math.cos((TAU * t) / 7);
    glow(WARM, 1270, 290, 250, A * P * (0.1 + 0.09 * br), 260);
    const br2 = 0.5 - 0.5 * Math.cos((TAU * (t - 1.2)) / 7);
    glow(WARM, 1225, 630, 380, A * P * (0.055 + 0.06 * br2), 80);

    // 2. bevel edges: each catches the light in turn (7.5 s), a highlight glides along it, mirrored on the floor
    BEVELS.forEach(([x, top, bottom, bright], i) => {
      const strength = 0.3 + 0.7 * Math.min(1, bright / 150);
      const e = Math.pow(0.5 - 0.5 * Math.cos(TAU * (t / 7.5 - i * 0.111)), 5);
      const len = bottom - top;
      glow(STREAK, x, top + len / 2, 5, A * P * e * strength * 0.75, len / 2);
      if (e > 0.02) { // crisp 1 px core line while lit
        ctx.globalAlpha = A * P * e * strength * 0.35; ctx.fillStyle = 'rgb(255,236,196)';
        const w = Math.max(0.7, px() * 1.2);
        ctx.fillRect(x - w / 2, top + len * 0.1, w, len * 0.8);
      }
      // the glint gliding along the polished edge (slow, never leaves the edge)
      if (bright >= 60) {
        const g = 0.5 + 0.42 * Math.sin(TAU * (t / (13 + hash(i) * 7) + hash(i + 3)));
        const gy = top + len * (0.12 + 0.6 * g);
        const ga = A * P * strength * (0.16 + 0.2 * Math.pow(0.5 + 0.5 * Math.sin(TAU * (t / 5.3 + hash(i + 5))), 3));
        glow(GOLD, x, gy, 4.5, ga, 22); glow(CREAM, x, gy, 1.6, ga * 0.9, 9);
      }
      // reflection on the floor: dimmer, softer, squashed
      if (bottom > FLOOR_Y - 30 && e > 0.02) glow(STREAK, x, FLOOR_Y + 48, 7, A * P * e * strength * 0.22, 50);
    });

    // 3. sparks down an edge into the floor: soft head + short trail, a pool of light where it lands, its reflection
    for (const d of DRIPS) {
      const [x, top, bottom] = d.b;
      const q = frac((t - d.ph) / DRIP);
      const fall = 0.3; // part of the cycle the spark falls
      if (q < fall) {
        const u = q / fall, ease = u * u * (1.6 - 0.6 * u);
        const y = top + (bottom - top) * ease, a = A * P * Math.min(smooth(u / 0.1), 1 - smooth((u - 0.9) / 0.1));
        for (let j = 6; j >= 1; j--) glow(GOLD, x, y - j * 7 * (0.3 + ease), 3.4, a * 0.16 * (1 - j / 7));
        glow(GOLD, x, y, 7, a * 0.55); glow(CREAM, x, y, 2.6, a);
        // its reflection rises from the floor as it falls
        const ry = 2 * FLOOR_Y - y;
        if (ry < FLOOR_Y + 120) glow(GOLD, x, ry, 5, a * 0.18 * smooth((ry - FLOOR_Y + 120) / 120), 9);
      }
      const p = (q - fall + 0.02) / 0.28;
      if (p > 0 && p < 1) {
        const a = A * P * (p < 0.12 ? smooth(p / 0.12) : 1 - smooth((p - 0.12) / 0.88));
        glow(WARM, x, bottom + 6, 14 + 34 * p, a * 0.5, 4 + 7 * p);
        glow(CREAM, x, bottom + 5, 5 + 6 * p, a * 0.55, 1.8 + 1.5 * p);
      }
    }

    // 4. star glints: one about every 1.7 s somewhere on a lit edge, 1.3 s each
    for (let j = -1; j <= 0; j++) {
      const n = Math.floor(t / 1.7) + j, q = (t - n * 1.7) / 1.3;
      if (q <= 0 || q >= 1) continue;
      const b = lit[Math.floor(hash(n + 0.5) * lit.length)].b, [x, top, bottom] = b;
      const y = top + (bottom - top) * (0.08 + 0.55 * hash(n + 0.77));
      if (behindText(x, y)) continue;
      const v = Math.pow(bell(q), 2), size = 15 + 14 * hash(n + 0.31);
      ctx.save(); ctx.translate(x, y); ctx.rotate(0.35 * (q - 0.5));
      ctx.globalAlpha = A * P * v * 0.9; ctx.drawImage(STAR, -size * v, -size * v, size * 2 * v, size * 2 * v);
      ctx.restore();
    }

    // 5. floor chart: a gold light wave along the candles (exact geometry of the drawn candles), a soft glow riding
    //    the price line with it
    // the clock starts at 0 when the layer starts fading in: the first wave starts at the chart's left end WAVE_DELAY
    // later (2026-11-26: it used to start at 2.4 s, so the first wave appeared half way along the chart)
    const tw = frac((t - WAVE_DELAY) / WAVE) * WAVE, f = tw / WAVE_SPAN; // head position 0..1 while 0 < tw < SPAN
    const head = -0.08 + 1.16 * f;
    if (f < 1.6) {
      const hw = CANDLE_BODY_W / 2;
      CANDLES.forEach(([x, bt, bb, wt, wb], i) => {
        const dlt = head - pos[i];
        if (dlt < -0.05 || dlt > 0.4) return;
        const a = A * P * (dlt < 0 ? smooth((dlt + 0.05) / 0.05) : Math.exp(-dlt / 0.11)) * 0.8;
        if (a < 0.01) return;
        ctx.globalAlpha = a * 0.5; ctx.fillStyle = 'rgb(255,196,96)';
        ctx.fillRect(x - hw, bt, hw * 2, Math.max(bb - bt, 1));
        const w = Math.max(1.05, px());
        ctx.fillRect(x - w / 2, wt, w, wb - wt);
        glow(GOLD, x, (bt + bb) / 2, 8 + (bb - bt) * 0.4, a * 0.4);
      });
      if (f > 0 && f < 1) {
        const [hx, hy] = lineAt(head), a = A * P * Math.min(smooth(f / 0.06), smooth((1 - f) / 0.08));
        glow(GOLD, hx, hy, 18, a * 0.3, 12); glow(CREAM, hx, hy, 3, a * 0.7);
      }
    }

    // 6. the live candle at the chart's tip: it ticks continuously around its open (a smooth, never-repeating price
    //    walk made of slow incommensurate waves); its wicks follow the recent high / low. It never fades out and
    //    re-appears (2026-11-26: the 7 s candles vanished at each close, which read as a glitch).
    {
      const walk = (v: number) => 0.55 * Math.sin(v * 0.83 + 0.4) + 0.3 * Math.sin(v * 1.97 + 1.3) + 0.15 * Math.sin(v * 4.1 + 2.1);
      const cur = live.open - 3.2 - 7.5 * walk(t); // mostly above the open (the chart ends in a rally): up candle
      let hi = Math.min(cur, live.open), lo = Math.max(cur, live.open);
      for (let j = 1; j <= 12; j++) { const v = live.open - 3.2 - 7.5 * walk(t - j * 0.25); if (v < hi) hi = v; if (v > lo) lo = v; }
      const a = A * P;
      // gold when above the open, silver below, blended over +-1.5 px (no colour flip from one frame to the next);
      // as faint as the drawn candles next to it, so it reads as part of the chart, not as a separate light
      const m = smooth((live.open - cur + 1.5) / 3), hw = CANDLE_BODY_W / 2;
      const mix = (g: number, s: number) => Math.round(s + (g - s) * m);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.3 * a; ctx.fillStyle = `rgb(${mix(214, 150)},${mix(178, 154)},${mix(104, 164)})`;
      const w = Math.max(1.05, px());
      ctx.fillRect(live.x - w / 2, hi - 2.5, w, lo - hi + 5);
      ctx.fillRect(live.x - hw, Math.min(cur, live.open), hw * 2, Math.max(1, Math.abs(cur - live.open)));
      ctx.globalCompositeOperation = 'lighter';
      glow(GOLD, live.x, cur, 9, a * (0.06 + 0.08 * m));
      const pulse = 0.5 + 0.5 * Math.sin(TAU * t / 1.6);
      glow(CREAM, live.x + hw + 6, cur, 1.8 + 0.8 * pulse, a * (0.3 + 0.3 * pulse));
      // dashed last-price line across the chart
      const grd = ctx.createLinearGradient(chartLeft, 0, live.x, 0);
      grd.addColorStop(0, 'rgba(255,206,120,0)'); grd.addColorStop(0.7, 'rgba(255,206,120,.3)'); grd.addColorStop(1, 'rgba(255,214,140,.65)');
      ctx.globalAlpha = 0.45 * a; ctx.strokeStyle = grd; ctx.lineWidth = Math.max(0.8, px()); ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(chartLeft, cur); ctx.lineTo(live.x - hw - 2, cur); ctx.stroke(); ctx.setLineDash([]);
    }

    // 7. drifting light: fine gold motes rising slowly, a few large soft bokeh discs far in front
    for (const m of motes) {
      const q = frac((t + m.off) / m.dur);
      const x = m.x + m.dx * q + 6 * Math.sin(TAU * (q * 1.3 + m.off)), y = m.y - m.rise * q;
      if (behindText(x, y)) continue;
      const a = A * P * m.a * Math.pow(bell(q), 1.2) * (0.72 + 0.28 * Math.sin(TAU * (t / m.tw + m.off)));
      glow(GOLD, x, y, m.r * 2.6, a * 0.55); glow(CREAM, x, y, m.r * 0.9, a * 0.8);
    }
    for (const d of discs) {
      const q = frac((t + d.off) / d.dur);
      const x = d.x + d.dx * q, y = d.y + d.dy * q;
      if (behindText(x, y)) continue;
      glow(BOKEH, x, y, d.r, A * P * d.a * Math.pow(bell(q), 1.5));
    }
    ctx.globalAlpha = 1;
  };

  // ---- clock and loop: own clock, at most 50 ms per frame (hitches never make anything jump)
  // Start-up (2026-11-26, owner: "in starting part coming some animation problems in candle"): right after mounting,
  // the page is still loading (Edge: frames 170-830 ms apart for ~1 s), so the first wave crawled and jumped. The layer
  // now waits, invisible and with its clock stopped, until 10 frames in a row arrive smoothly (or 4 s at most), then
  // starts at clock 0 and fades in over 1.2 s.
  let raf = 0, last = 0, clock = 0, born = -1, visible = true, running = false;
  // Render on the display clock; bounded decorative buffers preserve the frame budget on phones.
  const frame = (now: number) => {
    raf = 0;
    if (!running) return;
    if (born < 0) { born = 0; clock = 0; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now; clock += dt;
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
  // the hero's text settles (load reveal) after mount: measure what to dim behind again
  const later = [setTimeout(measure, 1500), setTimeout(measure, 4000)];
  measure(); update();
  return () => {
    running = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); later.forEach(clearTimeout);
    document.removeEventListener('visibilitychange', update);
    reduce.removeEventListener?.('change', update);
    phoneQ.removeEventListener?.('change', onPhone);
    cv.remove();
    delete layer.dataset.fxmCanvas;
  };
}

/** The hero's text column (both sites use the captured class names). */
export function metalsAvoid(section: Element): () => Element[] {
  return () => Array.from(section.querySelectorAll('[class*="__textContent"] > *'));
}
