// Forex page hero: the whole animation layer over the owner's world-map artwork, drawn on ONE canvas.
// Shared by the rebuild (components/backgrounds/ForexHeroBackground.tsx) and the local reference site
// (scripts/build-forex-extras.mjs transpiles this file + forex-art-data.ts to hashgraphvc-local/fx-bg/forex/).
//
// Why a canvas (2026-11-25, owner: "glitch" + "some parts make mistakes"): the earlier layer was a full-hero SVG
// with ~200 CSS-animated elements (stroke-dashoffset, SVG transforms). Chrome / Edge re-rasterise that whole SVG
// every frame on the main thread: measured in Edge 27-34 fps on desktop with 40+ frames over 50 ms in 6 s (58 fps
// with the SVG hidden). Its pieces also ran on separate CSS clocks that the animation saver paused one by one, and
// its candle overlay knew only 73 of the artwork's ~105 candles (the light jumped over gaps; the chart comet ran
// as a white zig-zag over empty chart). Here one clock drives everything, so nothing can drift apart; every loop
// fades to zero before it restarts (no pops); hitches never make it jump (the clock advances at most 50 ms per
// frame); it draws at the screen's real pixel density (vector-sharp up to ~12 MP of canvas) and costs ~1-2 ms
// per frame. Paused off screen and in hidden tabs; prefers-reduced-motion draws one still frame.
//
// Everything is placed in the artwork's coordinates (1654x951), mapped like the picture (right-anchored cover).
// The slow camera drift is applied here too, to the picture (same transform as the old CSS keyframes) and to the
// drawing, so they never separate. No pointer parallax (owner, 2026-11-25).
import { FOREX_CANDLES, FOREX_SPARKS } from './forex-art-data';

export const FOREX_ART_W = 1654, FOREX_ART_H = 951;

/** Which picture each screen gets (same queries in ForexHeroBackground.tsx and the local forex-hero.css / .js).
 *  The 8K file only goes to screens over ~3600 device px wide; phones get a right-hand slice. */
export const FOREX_TIERS = {
  narrow: '(max-width: 430px)',
  portrait: '(max-width: 540px)',
  q8k: '(min-width: 3600px), (min-width: 1800px) and (min-resolution: 2dppx), (min-width: 2400px) and (min-resolution: 1.5dppx)',
  q4k: '(min-width: 2001px), (min-resolution: 1.5dppx)',
} as const;
export const FOREX_PICTURE = '/fx-bg/forex/forex-bg';

// ---- artwork features
const ROUTES = [
  { d: 'M 600 374 Q 630 316 711 280 Q 857 209 1016 282', delay: 0 },
  { d: 'M 824 407 C 854 337 925 290 1016 282', delay: 1.4 },
  { d: 'M 1016 282 Q 1059 197 1166 180', delay: 6.5 },
  { d: 'M 1343 235 C 1392 194 1475 204 1530 260', delay: 3.2 },
  { d: 'M 1518 318 C 1585 355 1618 406 1572 483', delay: 5.1 },
];
const ROUTE_CYCLE = 9; // the America -> Europe pulse lands at 72 % (6.5 s); the Europe -> Asia leg leaves right then
const BEACONS: ReadonlyArray<readonly [number, number, number]> = [[711, 282, 1], [1164, 181, 1], [823, 407, .8], [1571, 482, .9], [1528, 260, .8], [599, 373, .6], [1016, 282, .55]];
// new links between cities where the page's currency artwork leaves the map visible (x1, y1, x2, y2, bow)
const LINKS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [665, 245, 775, 285, 0.32], [775, 285, 1165, 180, 0.22], [775, 285, 895, 485, 0.28], [710, 350, 855, 530, 0.3],
];
const LINK_CYCLE = 12;
// currency tags next to cities: pair, base price, decimals, city (x, y)
const TAGS: ReadonlyArray<readonly [string, number, number, number, number]> = [
  // USD/CAD tag removed 2026-12-02 (owner)
  ['USD/JPY', 151.42, 2, 1530, 260], ['AUD/USD', 0.6584, 4, 1572, 482],
];
const CLOCK0 = 3.2; // the clock starts here, so some lights are already under way when the layer fades in
const WAVE_CYCLE = 8, WAVE_START = 0.2, WAVE_SPAN = 3.0, LIVE_CYCLE = 7;
const GLYPHS = ['$', '€', '£', '¥', '$', '€', '£', '¥'];

// ---- small helpers
type Pt = [number, number];
const TAU = Math.PI * 2;
const frac = (v: number) => v - Math.floor(v);
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => { const x = clamp01(v); return x * x * (3 - 2 * x); };
function bezierEase(x1: number, y1: number, x2: number, y2: number) {
  const bx = (t: number) => 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
  const by = (t: number) => 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
  return (x: number) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 18; i++) { t = (lo + hi) / 2; if (bx(t) < x) lo = t; else hi = t; }
    return by(t);
  };
}
const routeEase = bezierEase(0.42, 0, 0.3, 1), linkEase = bezierEase(0.45, 0, 0.3, 1);
function hash(n: number) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

/** A path (M / L / Q / C, absolute) resampled to evenly spaced points. */
class Polyline {
  pts: Pt[] = [];
  constructor(raw: Pt[], n = 160) {
    const cum = [0];
    for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    const total = cum[cum.length - 1] || 1;
    for (let k = 0, j = 0; k <= n; k++) {
      const target = (total * k) / n;
      while (j < raw.length - 2 && cum[j + 1] < target) j++;
      const f = (target - cum[j]) / ((cum[j + 1] - cum[j]) || 1);
      this.pts.push([raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f, raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f]);
    }
  }
  static fromPath(d: string) {
    const tk = d.match(/[MLQC]|-?\d*\.?\d+/g) || [];
    const raw: Pt[] = []; let i = 0, cur: Pt = [0, 0], cmd = 'M';
    const num = () => +tk[i++];
    while (i < tk.length) {
      if (/[MLQC]/.test(tk[i])) cmd = tk[i++];
      if (cmd === 'M' || cmd === 'L') { cur = [num(), num()]; raw.push(cur); }
      else if (cmd === 'Q') {
        const c: Pt = [num(), num()], e: Pt = [num(), num()], s = cur;
        for (let k = 1; k <= 40; k++) { const t = k / 40, u = 1 - t; raw.push([u * u * s[0] + 2 * u * t * c[0] + t * t * e[0], u * u * s[1] + 2 * u * t * c[1] + t * t * e[1]]); }
        cur = e;
      } else {
        const c1: Pt = [num(), num()], c2: Pt = [num(), num()], e: Pt = [num(), num()], s = cur;
        for (let k = 1; k <= 40; k++) {
          const t = k / 40, u = 1 - t;
          raw.push([u * u * u * s[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * e[0], u * u * u * s[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * e[1]]);
        }
        cur = e;
      }
    }
    return new Polyline(raw);
  }
  at(f: number): Pt {
    const n = this.pts.length - 1, x = clamp01(f) * n, i = Math.min(n - 1, Math.floor(x)), r = x - i;
    const a = this.pts[i], b = this.pts[i + 1];
    return [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r];
  }
}
function arcPath(x1: number, y1: number, x2: number, y2: number, lift: number) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy);
  let nx = dy / l, ny = -dx / l;
  if (ny > 0) { nx = -nx; ny = -ny; }
  return Polyline.fromPath(`M ${x1} ${y1} Q ${mx + nx * l * lift} ${my + ny * l * lift} ${x2} ${y2}`);
}

// glow sprite: radial light, drawn additively
function sprite(rgb: string, size = 64, core = 0.55) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!; const r = size / 2;
  const grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, `rgba(${rgb},1)`); grd.addColorStop(0.22, `rgba(${rgb},${core})`);
  grd.addColorStop(0.55, `rgba(${rgb},${core * 0.22})`); grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  return c;
}
function glyphSprite(ch: string, font: string) {
  const c = document.createElement('canvas'); c.width = c.height = 192;
  const g = c.getContext('2d')!;
  g.font = `600 118px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const grd = g.createLinearGradient(0, 40, 0, 150);
  grd.addColorStop(0, 'rgba(236,255,170,1)'); grd.addColorStop(1, 'rgba(150,220,80,1)');
  g.shadowColor = 'rgba(190,255,90,.9)'; g.shadowBlur = 26; g.fillStyle = grd;
  g.fillText(ch, 96, 100); g.shadowBlur = 0; g.fillText(ch, 96, 100);
  return c;
}

type Box = { x: number; y: number; w: number; h: number };
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export interface ForexCanvasOptions {
  /** elements the layer must keep clear of (hero text, the currency picture and its cards) */
  avoid?: () => Element[];
}

/** Starts the canvas animation in a .fxf layer (needs .fxf__media with the picture and a canvas.fxf__canvas,
 *  created when missing). Returns a stop function. */
export function mountForexCanvas(layer: HTMLElement, opts: ForexCanvasOptions = {}): () => void {
  const media = layer.querySelector<HTMLElement>('.fxf__media');
  let canvas = layer.querySelector<HTMLCanvasElement>('canvas.fxf__canvas');
  if (!canvas) {
    canvas = document.createElement('canvas'); canvas.className = 'fxf__canvas'; canvas.setAttribute('aria-hidden', 'true');
    (media?.parentElement || layer).insertBefore(canvas, media?.nextSibling || null);
  }
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx || layer.dataset.fxfCanvas) return () => {};
  layer.dataset.fxfCanvas = '1';
  const cv = canvas;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const font = getComputedStyle(layer.closest('section') || document.body).fontFamily || 'system-ui, sans-serif';

  // assets
  const LIME = sprite('216,243,92'), GOLD = sprite('255,214,120'), CREAM = sprite('255,251,227', 64, 0.75), GREEN = sprite('120,235,140');
  const glyphs = GLYPHS.map((g) => glyphSprite(g, 'Georgia, "Times New Roman", serif'));
  const routes = ROUTES.map((r) => ({ line: Polyline.fromPath(r.d), delay: r.delay }));
  const links = LINKS.map(([x1, y1, x2, y2, lift], i) => ({ line: arcPath(x1, y1, x2, y2, lift), a: [x1, y1] as Pt, b: [x2, y2] as Pt, delay: (i * LINK_CYCLE) / LINKS.length }));
  // candles: the light wave reaches each one by distance along the chart's price line
  const centers: Pt[] = FOREX_CANDLES.map(([x, y, w, h]) => [x + w / 2, y + h / 2]);
  const smoothC: Pt[] = centers.map((p, i) => {
    const a = centers[Math.max(0, i - 1)], b = centers[Math.min(centers.length - 1, i + 1)];
    return [p[0], (a[1] + 2 * p[1] + b[1]) / 4];
  });
  const chart = new Polyline(smoothC, 400);
  const cum = [0];
  for (let i = 1; i < smoothC.length; i++) cum.push(cum[i - 1] + Math.hypot(smoothC[i][0] - smoothC[i - 1][0], smoothC[i][1] - smoothC[i - 1][1]));
  const total = cum[cum.length - 1] || 1;
  const candleDelay = cum.map((c) => WAVE_START + (WAVE_SPAN * c) / total);
  // the live candle forms right of the last one
  const last = FOREX_CANDLES[FOREX_CANDLES.length - 1];
  const gap = FOREX_CANDLES.length > 4 ? Math.min(12, Math.max(7, (last[0] - FOREX_CANDLES[FOREX_CANDLES.length - 5][0]) / 4)) : 9;
  const live = { x: last[0] + gap, w: Math.max(4, last[2]), open: last[7] ? last[1] + last[3] : last[1] };
  const chartLeft = FOREX_CANDLES[0]?.[0] ?? 580;
  const dust = Array.from({ length: 18 }, (_, i) => ({
    x: 620 + hash(i + 1) * 1020, y: 260 + hash(i + 31) * 690, r: 1 + hash(i + 7) * 1.8, a: 0.25 + hash(i + 9) * 0.4,
    dx: (hash(i + 13) - 0.5) * 70, dur: 11 + hash(i + 17) * 9, off: hash(i + 19) * 20,
  }));
  const symbols = GLYPHS.map((_, i) => ({
    x: 700 + ((i * 0.618 + hash(i + 3) * 0.3) % 1) * 930, y: 640 + hash(i + 5) * 120, size: 34 + hash(i + 11) * 30,
    dur: 26 + hash(i + 23) * 16, off: hash(i + 29) * 40, rot: (hash(i + 37) - 0.5) * 0.2, img: glyphs[i],
  }));

  // geometry (CSS px) and the boxes to keep clear
  let W = 0, H = 0, k = 1, s = 1, ox = 0, oy = 0;
  let avoid: Box[] = [];
  let tagPlace: Array<readonly [number, number, number] | null> = [];
  const TAG_H = 20, TAG_SMALL = () => `600 9.5px ${font}`, TAG_BIG = () => `700 11px ${font}`;
  const measure = () => {
    const r = layer.getBoundingClientRect();
    W = r.width; H = r.height;
    if (!W || !H) return;
    const dpr = window.devicePixelRatio || 1;
    k = Math.min(dpr, 1.5, Math.sqrt(3e6 / (W * H)));
    const cw = Math.round(W * k), ch = Math.round(H * k);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    s = Math.max(W / FOREX_ART_W, H / FOREX_ART_H); ox = W - FOREX_ART_W * s; oy = (H - FOREX_ART_H * s) / 2;
    avoid = (opts.avoid?.() || []).map((e) => { const b = e.getBoundingClientRect(); return { x: b.left - r.left - 8, y: b.top - r.top - 8, w: b.width + 16, h: b.height + 16 }; }).filter((b) => b.w > 20 && b.h > 20);
    // tag places: right-above, left-above, right-below, left-below the city (undrifted layout)
    tagPlace = TAGS.map(([pair, base, dec, cx2, cy2]) => {
      const w = Math.ceil(26 + tw(pair, TAG_SMALL()) + 5 + tw(base.toFixed(dec).replace(/\d/g, '8'), TAG_BIG()) + 4 + tw('▲', TAG_SMALL()));
      const x = ox + cx2 * s, y = oy + cy2 * s;
      for (const [dx, dy] of [[10, -TAG_H - 9], [-10 - w, -TAG_H - 9], [10, 9], [-10 - w, 9]]) {
        const box = { x: x + dx - 6, y: y + dy - 6, w: w + 12, h: TAG_H + 12 }; // room for the drift
        if (box.x > 4 && box.y > 4 && box.x + box.w < W - 4 && box.y + box.h < H - 4 && !avoid.some((b) => overlaps(box, b))) return [dx, dy, w] as const;
      }
      return null;
    });
    drawn = false;
  };

  // drift: the old CSS keyframes (44 s, alternate, scale 1 -> 1.055, translate -0.8 % / -0.6 %, origin 72 % 46 %)
  let D = 1, TX = 0, TY = 0; // art -> CSS px: x' = TX + D * x
  const setDrift = (t: number, still: boolean) => {
    // starts at exactly 0 (the clock starts at CLOCK0): the layer takes over from the still picture without a shift
    const e = still ? 0 : 0.5 - 0.5 * Math.cos((TAU * (t - CLOCK0)) / 88);
    const d = 1 + 0.055 * e, tx = -0.008 * W * e, ty = -0.006 * H * e, Ox = 0.72 * W, Oy = 0.46 * H;
    D = d * s; TX = Ox + d * (ox + tx - Ox); TY = Oy + d * (oy + ty - Oy);
    if (media) media.style.transform = e ? `scale(${d.toFixed(5)}) translate3d(${(-0.8 * e).toFixed(4)}%, ${(-0.6 * e).toFixed(4)}%, 0)` : '';
  };
  const toCss = (x: number, y: number): Pt => [TX + D * x, TY + D * y];
  const inAvoid = (x: number, y: number, pad = 0) => {
    const [cx, cy] = toCss(x, y);
    return avoid.some((b) => cx > b.x - pad && cx < b.x + b.w + pad && cy > b.y - pad && cy < b.y + b.h + pad);
  };

  const glow = (img: HTMLCanvasElement, x: number, y: number, r: number, a: number) => {
    if (a <= 0.004) return;
    ctx.globalAlpha = a > 1 ? 1 : a; ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  };
  // a comet: bright head and a fading tail along a line, head at fraction f
  const comet = (line: Polyline, f: number, a: number, head: number, tailLen: number, img = CREAM, tailImg = LIME) => {
    if (a <= 0.004) return;
    const n = 14;
    for (let i = n; i >= 1; i--) {
      const ff = f - (tailLen * i) / n; if (ff < 0) continue;
      const [x, y] = line.at(ff), q = 1 - i / (n + 1);
      glow(tailImg, x, y, head * (0.45 + 0.55 * q), a * 0.42 * q * q);
    }
    const [x, y] = line.at(f);
    glow(LIME, x, y, head * 2.1, a * 0.35); glow(img, x, y, head, a);
  };

  const fmt = (v: number, dec: number) => v.toFixed(dec);
  const tagPrice = (i: number, n: number) => {
    const base = TAGS[i][1];
    return base * (1 + 0.0011 * Math.sin(n * 1.7 + i * 2) + 0.0006 * Math.sin(n * 0.53 + i) + 0.00035 * Math.sin(n * 3.1 + i * 5));
  };
  const textW = new Map<string, number>();
  const tw = (str: string, f: string) => { const key = f + str; let v = textW.get(key); if (v === undefined) { ctx.font = f; v = ctx.measureText(str).width; textW.set(key, v); } return v; };

  // ---- one frame
  let drawn = false;
  const draw = (t: number, still: boolean, fadeIn: number) => {
    setDrift(t, still);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(k * D, 0, 0, k * D, k * TX, k * TY);
    ctx.globalCompositeOperation = 'lighter';
    const A = fadeIn;

    // twinkling map dots
    FOREX_SPARKS.forEach(([x, y], i) => {
      const per = 3.2 + hash(i) * 4.3, ph = hash(i + 50);
      const v = still ? 0.35 : Math.pow(0.5 - 0.5 * Math.cos(TAU * (t / per + ph)), 3);
      const dim = inAvoid(x, y) ? 0.35 : 1;
      glow(LIME, x, y, 3.2 + v * 2.2, A * dim * (0.06 + 0.8 * v));
      if (v > 0.6) glow(CREAM, x, y, 1.6, A * dim * (v - 0.6) * 1.8);
    });

    // data streams along the artwork's routes: fine dots flowing, fading at both ends
    ctx.fillStyle = 'rgb(216,243,92)';
    for (const r of routes) {
      for (let j = 0; j < 30; j++) {
        const f = frac(j / 30 + (still ? 0 : t / 42));
        const [x, y] = r.line.at(f);
        const a = 0.3 * Math.sin(Math.PI * f) * A;
        if (a < 0.01) continue;
        ctx.globalAlpha = a; ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
      }
    }

    if (!still) {
      // route comets (one chain, 9 s) and the flash where each lands
      for (const r of routes) {
        const p = frac((t - r.delay) / ROUTE_CYCLE);
        if (p < 0.72) {
          const a = A * Math.min(smooth(p / 0.08), smooth((0.72 - p) / 0.06));
          comet(r.line, routeEase(p / 0.72), a, 5, 0.16);
        }
        if (p > 0.66 && p < 0.94) {
          const q = (p - 0.66) / 0.28; const [x, y] = r.line.at(1);
          const a = q < 0.25 ? smooth(q / 0.25) : 1 - smooth((q - 0.25) / 0.75);
          glow(GOLD, x, y, 8 + 26 * q, A * 0.85 * a); glow(CREAM, x, y, 4 + 6 * q, A * a);
        }
      }
      // new links: the arc draws itself, a light runs it, the arriving city pings, the arc retracts
      ctx.lineCap = 'round';
      for (const l of links) {
        const p = frac((t - l.delay) / LINK_CYCLE);
        let from = 0, to = 0, a = 0;
        if (p < 0.22) { to = linkEase(p / 0.22); a = smooth(p / 0.05); }
        else if (p < 0.6) { to = 1; a = 1; }
        else if (p < 0.78) { const q = (p - 0.6) / 0.18; from = linkEase(q); to = 1; a = 1 - smooth((q - 0.5) / 0.5); }
        if (a > 0.004 && to > from) {
          ctx.globalAlpha = 0.55 * a * A; ctx.strokeStyle = 'rgb(214,245,106)'; ctx.lineWidth = 1.1;
          ctx.beginPath();
          const steps = 48;
          for (let j = 0; j <= steps; j++) { const [x, y] = l.line.at(from + ((to - from) * j) / steps); if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
          ctx.stroke();
        }
        if (p > 0.22 && p < 0.47) {
          const q = (p - 0.22) / 0.25;
          comet(l.line, linkEase(q), A * Math.min(smooth(q / 0.1), smooth((1 - q) / 0.1)), 3.6, 0.12);
        }
        if (p > 0.45 && p < 0.65) {
          const q = (p - 0.45) / 0.2, a2 = Math.min(smooth(q / 0.15), 1 - smooth((q - 0.15) / 0.85));
          ctx.globalAlpha = 0.85 * a2 * A; ctx.strokeStyle = 'rgb(233,239,122)'; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.arc(l.b[0], l.b[1], 3 + 15 * q, 0, TAU); ctx.stroke();
          glow(GOLD, l.b[0], l.b[1], 10, A * 0.7 * a2);
        }
        const na = A * (0.18 + 0.5 * a);
        glow(LIME, l.a[0], l.a[1], 4, na * 0.6); glow(LIME, l.b[0], l.b[1], 4, na * 0.6);
      }
    }

    // city beacons: steady core breathing, two rings breathing out (each ring fades in, so no ring pops in at
    // full strength when its loop restarts)
    BEACONS.forEach(([x, y, sc], i) => {
      const ph = frac(t / 3.6 + i * 0.147);
      const breathe = still ? 0.5 : 0.5 - 0.5 * Math.cos(TAU * ph);
      glow(GOLD, x, y, (10 + 6 * breathe) * sc, A * (0.35 + 0.25 * breathe));
      glow(CREAM, x, y, (3.2 + 1.2 * breathe) * sc, A * 0.95);
      if (still) return;
      for (const kk of [0, 0.5]) {
        const q = frac(ph + kk);
        const a = Math.min(smooth(q / 0.12), 1 - smooth((q - 0.12) / 0.88)) * 0.6;
        if (a < 0.01) continue;
        ctx.globalAlpha = a * A; ctx.strokeStyle = 'rgb(233,239,122)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.arc(x, y, (2.5 + 20 * (1 - Math.pow(1 - q, 2.2))) * sc, 0, TAU); ctx.stroke();
      }
    });

    // candle light wave (every candle of the chart, measured on the picture) and the comet riding the price line
    if (!still) {
      const tc = frac(t / WAVE_CYCLE) * WAVE_CYCLE;
      FOREX_CANDLES.forEach(([x, y, w, h, wx, wt, wb, warm], i) => {
        const u = tc - candleDelay[i];
        if (u <= 0 || u > 1.8) return;
        const a = A * (u < 0.22 ? smooth(u / 0.22) : 1 - smooth((u - 0.22) / 1.58)) * 0.75;
        if (a < 0.01) return;
        ctx.globalAlpha = a * 0.55; ctx.fillStyle = warm ? 'rgb(255,190,90)' : 'rgb(150,255,120)';
        ctx.fillRect(x, y, w, h); ctx.fillRect(wx, wt, 1, wb - wt);
        glow(warm ? GOLD : GREEN, x + w / 2, y + h / 2, 7 + h * 0.35, a * 0.45);
      });
      const f = (tc - WAVE_START) / WAVE_SPAN;
      if (f > 0 && f < 1) comet(chart, f, A * Math.min(smooth(f / 0.04), smooth((1 - f) / 0.06)), 4, 0.05, CREAM, GREEN);
    }

    // the live candle forming at the end of the chart, and the current-price line
    {
      const n = Math.floor(t / LIVE_CYCLE), q = still ? 0.72 : frac(t / LIVE_CYCLE);
      const trend = (hash(n) - 0.35) * 26, wob = 2 + hash(n + 7) * 4;
      const price = (v: number) => live.open - trend * v - wob * Math.sin(v * Math.PI * (2 + hash(n + 3) * 3)) * (1 - v * 0.5);
      let hi = live.open, lo = live.open;
      for (let j = 0; j <= 16; j++) { const v = price((q * j) / 16); if (v < hi) hi = v; if (v > lo) lo = v; }
      const cur = price(q), env = still ? 1 : Math.min(smooth(q / 0.06), smooth((1 - q) / 0.06));
      const up = cur <= live.open;
      const a = A * env;
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.9 * a; ctx.fillStyle = up ? 'rgb(84,214,110)' : 'rgb(236,150,70)';
      ctx.fillRect(live.x + Math.floor(live.w / 2), hi - 2, 1, lo - hi + 4);
      ctx.fillRect(live.x, Math.min(cur, live.open), live.w, Math.max(1, Math.abs(cur - live.open)));
      ctx.globalCompositeOperation = 'lighter';
      glow(up ? GREEN : GOLD, live.x + live.w / 2, cur, 9, a * 0.55);
      // price line: dashed, fading out to the left
      const grd = ctx.createLinearGradient(chartLeft, 0, live.x, 0);
      grd.addColorStop(0, 'rgba(216,243,92,0)'); grd.addColorStop(0.7, 'rgba(216,243,92,.35)'); grd.addColorStop(1, 'rgba(216,243,92,.7)');
      ctx.globalAlpha = 0.6 * a; ctx.strokeStyle = grd; ctx.lineWidth = 0.8; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(chartLeft, cur); ctx.lineTo(live.x - 2, cur); ctx.stroke(); ctx.setLineDash([]);
      liveTag = { y: cur, price: 1.08 + (720 - cur) * 0.00011, up, a };
    }

    // dust motes
    if (!still) for (const d of dust) {
      const q = frac((t + d.off) / d.dur), a = A * d.a * Math.min(smooth(q / 0.15), smooth((1 - q) / 0.15));
      glow(LIME, d.x + d.dx * q, d.y - 150 * q, d.r * 2.4, a * 0.6);
    }

    // floating currency symbols: rise slowly from the chart into the map, very faint, quieter behind the text
    if (!still) {
      ctx.globalCompositeOperation = 'lighter';
      for (const m of symbols) {
        const q = frac((t + m.off) / m.dur), x = m.x + Math.sin(q * TAU * 0.8 + m.off) * 16, y = m.y - 330 * q;
        let a = A * 0.14 * Math.pow(Math.sin(Math.PI * q), 1.6);
        if (inAvoid(x, y, 30)) a *= 0.2;
        if (a < 0.004) continue;
        ctx.save(); ctx.translate(x, y); ctx.rotate(m.rot * Math.sin(q * TAU)); ctx.globalAlpha = a;
        ctx.drawImage(m.img, -m.size / 2, -m.size / 2, m.size, m.size); ctx.restore();
      }
    }

    // currency tags next to cities (CSS px, crisp text). Each tag takes the first of four places around its city that
    // keeps clear of the hero's text, picture and cards (chosen when the layout is measured, so it never hops);
    // where none fits, the tag is not shown.
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    TAGS.forEach(([pair, , dec, cx2, cy2], i) => {
      const place = tagPlace[i];
      if (!place) return;
      const per = 1.3 + i * 0.27, n = Math.floor((still ? 3 : t) / per + i * 3);
      const p = tagPrice(i, n), prev = tagPrice(i, n - 1);
      const flash = still ? 0 : Math.exp(-(frac(t / per + i * 3) * per) / 0.35);
      const upTick = p >= prev;
      const [x, y] = toCss(cx2, cy2);
      const bx = Math.round((x + place[0]) * k) / k, by = Math.round((y + place[1]) * k) / k, w = place[2], h = TAG_H;
      ctx.globalAlpha = 0.8 * A;
      ctx.fillStyle = 'rgba(6,16,10,.74)'; ctx.strokeStyle = 'rgba(190,255,120,.26)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(bx + 0.5, by + 0.5, w - 1, h - 1, 6); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = A;
      ctx.fillStyle = '#c6f36b'; ctx.beginPath(); ctx.arc(bx + 8, by + h / 2, 2, 0, TAU); ctx.fill();
      ctx.textBaseline = 'middle';
      ctx.font = TAG_SMALL(); ctx.fillStyle = 'rgba(225,238,225,.72)'; ctx.fillText(pair, bx + 14, by + h / 2 + 0.5);
      const px = bx + 14 + tw(pair, TAG_SMALL()) + 5;
      ctx.font = TAG_BIG(); ctx.fillStyle = upTick ? `rgb(${Math.round(225 - 60 * flash)},255,${Math.round(214 - 80 * flash)})` : `rgb(255,${Math.round(240 - 90 * flash)},${Math.round(214 - 110 * flash)})`;
      const str = fmt(p, dec); ctx.fillText(str, px, by + h / 2 + 0.5);
      ctx.font = TAG_SMALL(); ctx.fillStyle = upTick ? '#7ee08a' : '#ff8a7a';
      ctx.fillText(upTick ? '▲' : '▼', px + tw(str, TAG_BIG()) + 4, by + h / 2 + 0.5);
    });
    // the live candle's price tag, just left of the candle, on its price line
    if (liveTag && liveTag.a > 0.01) {
      const [lx, y] = toCss(live.x, liveTag.y);
      const str = liveTag.price.toFixed(4), f = TAG_BIG(), w = tw(str, f) + 12, bx = Math.round((lx - 6 - w) * k) / k, by = Math.round((y - 8.5) * k) / k;
      const box = { x: bx, y: by, w, h: 17 };
      if (!avoid.some((b) => overlaps(box, b)) && by > 4 && by < H - 21 && bx > 4) {
        ctx.globalAlpha = 0.9 * liveTag.a;
        ctx.fillStyle = liveTag.up ? 'rgba(40,128,64,.9)' : 'rgba(160,90,38,.9)';
        ctx.beginPath(); ctx.roundRect(bx, by, w, 17, 4); ctx.fill();
        ctx.globalAlpha = liveTag.a; ctx.fillStyle = '#f4ffe8'; ctx.font = f; ctx.textBaseline = 'middle'; ctx.fillText(str, bx + 6, by + 9);
      }
    }
    ctx.globalAlpha = 1;
    drawn = true;
  };
  let liveTag: { y: number; price: number; up: boolean; a: number } | null = null;

  // ---- clock and loop: own clock, at most 50 ms per frame (hitches never make anything jump)
  let raf = 0, lastNow = 0, clock = CLOCK0, born = -1, visible = true, running = false;
  // Render on the display clock; bounded decorative buffers preserve the frame budget on phones.
  const frame = (now: number) => {
    raf = 0;
    if (!running) return;
    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0;
    lastNow = now; clock += dt;
    if (born < 0) born = clock;
    if (W && H) draw(clock, false, smooth((clock - born) / 1.2));
    raf = requestAnimationFrame(frame);
  };
  const update = () => {
    const run = visible && !document.hidden && !reduce.matches;
    if (run && !running) { running = true; lastNow = 0; raf = requestAnimationFrame(frame); }
    if (!run && running) { running = false; cancelAnimationFrame(raf); raf = 0; }
    if (reduce.matches && W && H && !drawn) draw(0, true, 1);
  };
  const ro = new ResizeObserver(() => { measure(); if (reduce.matches) draw(0, true, 1); else if (!running && W && H) draw(clock, false, 1); });
  ro.observe(layer);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }, { rootMargin: '80px 0px' });
  io.observe(layer);
  document.addEventListener('visibilitychange', update);
  const onReduce = () => { drawn = false; if (media) media.style.transform = ''; update(); };
  reduce.addEventListener?.('change', onReduce);
  // the hero's text and picture settle (load reveal) after mount: measure what to keep clear of again
  const later = [setTimeout(measure, 1500), setTimeout(measure, 4000)];
  measure(); update();
  return () => {
    running = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); later.forEach(clearTimeout);
    document.removeEventListener('visibilitychange', update);
    reduce.removeEventListener?.('change', onReduce);
    delete layer.dataset.fxfCanvas;
  };
}

/** The hero's text column and currency picture (both sites use the captured class names). */
export function forexAvoid(section: Element): () => Element[] {
  return () => Array.from(section.querySelectorAll('[class*="__textContent"] > *, [class*="__imgWrapper"], [class*="__floatingCard"]'));
}
