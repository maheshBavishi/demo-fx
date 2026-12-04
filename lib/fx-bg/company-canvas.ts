// Company page hero: the animation over the owner's faceted-graphite artwork (design/fx-bg-company/company-source.png,
// fxlyf-company-background-8k.zip, 2026-11-26), drawn on ONE canvas like the Forex hero (lib/fx-bg/forex-canvas.ts):
// one clock, every loop fades to zero before it restarts, at most 50 ms of clock per frame (hitches never jump),
// drawn at the screen's pixel density (capped at 12 MP), paused off screen / in hidden tabs, one still frame under
// prefers-reduced-motion. Shared by the rebuild (components/backgrounds/CompanyHeroBackground.tsx) and the local
// reference site (scripts/build-company-extras.mjs copies it to hashgraphvc-local/fx-bg/company/company-canvas.js).
//
// What moves (all in the artwork's coordinates, 1672x941, so it stays on the picture at any screen shape):
//   - light runners: a bright head with a long emerald tail runs along each lit edge of the artwork in turn (the
//     edges were measured on the picture: least-squares lines through the brightest ridge pixels); the edge lights up
//     behind it and fades; a star flare at the top-right corner where the runs start;
//   - the lit edges breathe (soft glow strokes);
//   - emerald haze drifting inside the green plane (soft light clipped to the plane);
//   - the wet floor: its green reflections shimmer, and each runner is mirrored on the floor as a soft streak;
//   - glints that flash along the edges, and emerald motes floating up through the light;
//   - a very slow camera drift, applied to the picture too (same clock), so picture and light never separate.
// No pointer parallax (owner, 2026-11-25: the background must not follow the mouse).

export const COMPANY_ART_W = 1672, COMPANY_ART_H = 941;
/** Same queries in CompanyHeroBackground.tsx (<picture>) and the local company-hero.css / .js. Only screens over
 *  ~3600 device px wide get the 8K file; phones get a right-hand slice. */
export const COMPANY_TIERS = {
  portrait: '(max-width: 540px)',
  q8k: '(min-width: 3600px), (min-width: 1800px) and (min-resolution: 2dppx), (min-width: 2400px) and (min-resolution: 1.5dppx)',
  q4k: '(min-width: 2001px), (min-resolution: 1.5dppx)',
} as const;
export const COMPANY_PICTURE = '/fx-bg/company/company-bg';
/** where the picture sits in the hero (object-position): the emerald plane and the floor stay in view */
export const COMPANY_POS = { x: 0.7, y: 0.85 };
/** the phone slice: right-hand part of the artwork, aspect .62 (scripts/build-company-background.mjs) */
const SLICE_W = COMPANY_ART_H * 0.62;

type Pt = [number, number];
// lit edges as paths in the direction the light runs (measured; scripts/build-company-background.mjs EDGES)
const RUNS: ReadonlyArray<{ pts: Pt[]; delay: number; dur: number; s: number }> = [
  { pts: [[1659.8, 2.9], [1637.2, 37.6], [1516, 359]], delay: 0, dur: 2.6, s: 1 },        // corner diagonal, downwards
  { pts: [[1631.8, 47.5], [1236.3, 250.6]], delay: 1.1, dur: 3.2, s: 0.8 },              // top of the emerald plane
  { pts: [[835.2, 518.6], [1147.1, 655.7]], delay: 4.4, dur: 2.9, s: 1 },                // lower-left lit edge
  { pts: [[1668.5, 384.8], [1529.4, 481.2]], delay: 6.3, dur: 2.0, s: 0.9 },             // right edge
  { pts: [[1136.5, 121.5], [856.4, 404.4]], delay: 8.0, dur: 3.0, s: 0.5 },              // graphite fold
];
const RUN_CYCLE = 12;
const CORNER: Pt = [1637.2, 37.6];
// the emerald plane (for the haze), measured corners of the facet
const PLANE: Pt[] = [[838, 520], [1112, 150], [1634, 44], [1516, 359], [1556, 790], [1292, 722]];
const FLOOR_Y = 806; // floor line under the plane (runner reflections mirror about it)
const REFLECTIONS: ReadonlyArray<readonly [number, number, number, number]> = [
  // x, y, width, strength: the floor's green highlights
  [1382, 824, 120, 1], [1300, 836, 70, 0.6], [1196, 852, 90, 0.7], [1470, 840, 60, 0.5], [1560, 822, 50, 0.45],
];

const TAU = Math.PI * 2;
const frac = (v: number) => v - Math.floor(v);
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => { const x = clamp01(v); return x * x * (3 - 2 * x); };
const easeInOut = (v: number) => { const x = clamp01(v); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
function hash(n: number) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

class Polyline {
  pts: Pt[] = []; len = 0;
  constructor(raw: Pt[], n = 120) {
    const cum = [0];
    for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    this.len = cum[cum.length - 1] || 1;
    for (let k = 0, j = 0; k <= n; k++) {
      const target = (this.len * k) / n;
      while (j < raw.length - 2 && cum[j + 1] < target) j++;
      const f = (target - cum[j]) / ((cum[j + 1] - cum[j]) || 1);
      this.pts.push([raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f, raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f]);
    }
  }
  at(f: number): Pt {
    const n = this.pts.length - 1, x = clamp01(f) * n, i = Math.min(n - 1, Math.floor(x)), r = x - i;
    const a = this.pts[i], b = this.pts[i + 1];
    return [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r];
  }
}

function sprite(rgb: string, size = 64, core = 0.55) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!; const r = size / 2;
  const grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, `rgba(${rgb},1)`); grd.addColorStop(0.22, `rgba(${rgb},${core})`);
  grd.addColorStop(0.55, `rgba(${rgb},${core * 0.2})`); grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  return c;
}
// four-point star (corner flare, glints)
function star(size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!; const r = size / 2;
  g.globalCompositeOperation = 'lighter';
  for (const [w, h, a] of [[1, 0.035, 0.9], [0.035, 1, 0.9], [0.55, 0.02, 0.5], [0.02, 0.55, 0.5]] as const) {
    const grd = g.createRadialGradient(r, r, 0, r, r, r);
    grd.addColorStop(0, `rgba(235,255,240,${a})`); grd.addColorStop(0.35, `rgba(140,255,170,${a * 0.35})`); grd.addColorStop(1, 'rgba(80,220,120,0)');
    g.save(); g.translate(r, r); g.scale(w, h); g.translate(-r, -r); g.fillStyle = grd; g.fillRect(0, 0, size, size); g.restore();
  }
  const core = g.createRadialGradient(r, r, 0, r, r, r * 0.18);
  core.addColorStop(0, 'rgba(255,255,255,1)'); core.addColorStop(1, 'rgba(160,255,190,0)');
  g.fillStyle = core; g.fillRect(0, 0, size, size);
  return c;
}
// soft emerald haze texture (value-noise blobs), drawn once
function haze(size = 256, seed = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 26; i++) {
    const x = hash(seed * 31 + i) * size, y = hash(seed * 17 + i * 3) * size, r = size * (0.12 + hash(seed + i * 7) * 0.22);
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, `rgba(90,230,130,${0.10 + hash(i + seed * 5) * 0.12})`); grd.addColorStop(1, 'rgba(40,160,80,0)');
    g.fillStyle = grd; g.fillRect(0, 0, size, size);
  }
  // fade the whole texture out to a round edge: blobs cut off at the square border showed as straight light bands
  g.globalCompositeOperation = 'destination-in';
  const m = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.55, 'rgba(0,0,0,.85)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = m; g.fillRect(0, 0, size, size);
  return c;
}

type Box = { x: number; y: number; w: number; h: number };

export interface CompanyCanvasOptions { avoid?: () => Element[] }

/** Starts the canvas animation in a .fxc layer (needs .fxc__media with the picture and canvas.fxc__canvas). */
export function mountCompanyCanvas(layer: HTMLElement, opts: CompanyCanvasOptions = {}): () => void {
  const media = layer.querySelector<HTMLElement>('.fxc__media');
  const cv = layer.querySelector<HTMLCanvasElement>('canvas.fxc__canvas');
  const ctx = cv?.getContext('2d', { alpha: true });
  if (!cv || !ctx || layer.dataset.fxcCanvas) return () => {};
  layer.dataset.fxcCanvas = '1';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const phone = window.matchMedia(COMPANY_TIERS.portrait);

  const MINT = sprite('225,255,235', 64, 0.8), EMERALD = sprite('70,230,120'), DEEP = sprite('40,190,90', 64, 0.4), STAR = star();
  const HAZE = [haze(256, 1), haze(256, 2)];
  const runs = RUNS.map((r) => ({ ...r, line: new Polyline(r.pts) }));
  const glints = Array.from({ length: 9 }, (_, i) => ({ run: i % runs.length, f: 0.15 + hash(i + 3) * 0.7, per: 5 + hash(i + 11) * 6, off: hash(i + 19) * 10 }));
  const motes = Array.from({ length: 34 }, (_, i) => ({
    x: 820 + hash(i + 1) * 840, y: 160 + hash(i + 41) * 700, r: 0.8 + hash(i + 7) * 1.6, a: 0.25 + hash(i + 9) * 0.5,
    dx: (hash(i + 13) - 0.5) * 60, rise: 90 + hash(i + 15) * 120, dur: 12 + hash(i + 17) * 12, off: hash(i + 19) * 30,
  }));
  const blobs = Array.from({ length: 6 }, (_, i) => ({
    cx: 1150 + hash(i + 2) * 380, cy: 260 + hash(i + 4) * 380, r: 170 + hash(i + 6) * 170, ax: 60 + hash(i + 8) * 80,
    ay: 30 + hash(i + 10) * 50, per: 26 + hash(i + 12) * 20, ph: hash(i + 14) * TAU, img: HAZE[i % 2], a: 0.5 + hash(i + 16) * 0.4,
  }));

  // geometry
  let W = 0, H = 0, k = 1, s = 1, ox = 0, oy = 0, avoid: Box[] = [];
  const measure = () => {
    const r = layer.getBoundingClientRect();
    W = r.width; H = r.height;
    if (!W || !H) return;
    k = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(3e6 / (W * H)));
    const cw = Math.round(W * k), ch = Math.round(H * k);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    // the picture: full artwork at COMPANY_POS, or on phones the right-hand slice at 100% 50%
    const slice = phone.matches, ax0 = slice ? COMPANY_ART_W - SLICE_W : 0, aw = slice ? SLICE_W : COMPANY_ART_W;
    const px = slice ? 1 : COMPANY_POS.x, py = slice ? 0.5 : COMPANY_POS.y;
    s = Math.max(W / aw, H / COMPANY_ART_H); ox = (W - aw * s) * px - ax0 * s; oy = (H - COMPANY_ART_H * s) * py;
    avoid = (opts.avoid?.() || []).map((e) => { const b = e.getBoundingClientRect(); return { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height }; }).filter((b) => b.w > 20 && b.h > 20);
  };
  // slow camera drift (88 s round trip, scale 1 -> 1.035), starting at exactly 0: no shift when the layer takes over
  let D = 1, TX = 0, TY = 0;
  const CLOCK0 = 2.6;
  const setDrift = (t: number, still: boolean) => {
    const e = still ? 0 : 0.5 - 0.5 * Math.cos((TAU * (t - CLOCK0)) / 88);
    const d = 1 + 0.035 * e, Ox = 0.7 * W, Oy = 0.55 * H, tx = -0.006 * W * e, ty = -0.004 * H * e;
    D = d * s; TX = Ox + d * (ox + tx - Ox); TY = Oy + d * (oy + ty - Oy);
    if (media) media.style.transform = e ? `scale(${d.toFixed(5)}) translate3d(${(-0.6 * e).toFixed(4)}%, ${(-0.4 * e).toFixed(4)}%, 0)` : '';
  };
  const inAvoid = (x: number, y: number) => { const cx = TX + D * x, cy = TY + D * y; return avoid.some((b) => cx > b.x && cx < b.x + b.w && cy > b.y && cy < b.y + b.h); };

  const glow = (img: HTMLCanvasElement, x: number, y: number, r: number, a: number, sx = 1, sy = 1) => {
    if (a <= 0.004) return;
    ctx.globalAlpha = a > 1 ? 1 : a; ctx.drawImage(img, x - r * sx, y - r * sy, 2 * r * sx, 2 * r * sy);
  };
  const strokeRun = (line: Polyline, from: number, to: number, width: number, color: string, a: number) => {
    if (a <= 0.004 || to <= from) return;
    ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath();
    const steps = Math.max(2, Math.ceil((to - from) * 40));
    for (let j = 0; j <= steps; j++) { const [x, y] = line.at(from + ((to - from) * j) / steps); if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke();
  };
  const planePath = () => { ctx.beginPath(); PLANE.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };

  const draw = (t: number, still: boolean, A: number) => {
    setDrift(t, still);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(k * D, 0, 0, k * D, k * TX, k * TY);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // emerald haze drifting inside the green plane
    ctx.save(); planePath(); ctx.clip();
    for (const b of blobs) {
      const q = still ? 0 : (TAU * t) / b.per + b.ph;
      const x = b.cx + Math.sin(q) * b.ax, y = b.cy + Math.cos(q * 0.8) * b.ay;
      const pulse = still ? 0.7 : 0.6 + 0.4 * Math.sin(q * 1.3 + 1);
      ctx.globalAlpha = A * 0.38 * b.a * pulse;
      ctx.drawImage(b.img, x - b.r, y - b.r, b.r * 2, b.r * 2);
    }
    ctx.restore();

    // lit edges breathing (three soft strokes), each a little out of step
    runs.forEach((r, i) => {
      const br = still ? 0.6 : 0.5 + 0.5 * Math.sin((TAU * t) / 7 + i * 1.3);
      const a = A * r.s * (0.1 + 0.12 * br);
      strokeRun(r.line, 0.04, 0.96, 9, 'rgba(60,220,110,1)', a * 0.35);
      strokeRun(r.line, 0.06, 0.94, 3.4, 'rgba(110,245,150,1)', a * 0.6);
      strokeRun(r.line, 0.08, 0.92, 1.1, 'rgba(220,255,230,1)', a * 0.9);
    });

    if (!still) {
      // light runners: head + long tail; the edge stays lit behind the head and fades
      for (const r of runs) {
        const p = frac((t - r.delay) / RUN_CYCLE) * RUN_CYCLE;
        if (p > r.dur + 1.6) continue;
        const f = easeInOut(p / r.dur);
        const env = Math.min(smooth(p / 0.25), 1 - smooth((p - r.dur) / 0.35)) * A * r.s;
        const afterglow = A * r.s * (p < r.dur ? 1 : 1 - smooth((p - r.dur) / 1.6));
        // lit trail
        strokeRun(r.line, Math.max(0, f - 0.5), f, 6, 'rgba(70,235,120,1)', afterglow * 0.16);
        strokeRun(r.line, Math.max(0, f - 0.3), f, 2, 'rgba(170,255,200,1)', afterglow * 0.42);
        if (env > 0.004) {
          const n = 16, tail = 0.22;
          for (let i = n; i >= 1; i--) {
            const ff = f - (tail * i) / n; if (ff < 0) continue;
            const [x, y] = r.line.at(ff), q = 1 - i / (n + 1);
            glow(EMERALD, x, y, 5 + 7 * q, env * 0.32 * q * q);
          }
          const [x, y] = r.line.at(f);
          glow(DEEP, x, y, 38, env * 0.35); glow(EMERALD, x, y, 16, env * 0.7); glow(MINT, x, y, 6, env);
          // its reflection on the wet floor: a soft vertical streak below the floor line
          if (y < FLOOR_Y) {
            const my = 2 * FLOOR_Y - y, fall = clamp01(1 - (my - FLOOR_Y) / 420);
            if (my < COMPANY_ART_H && fall > 0) glow(EMERALD, x, my, 22, env * 0.22 * fall, 0.55, 1.6);
          }
        }
      }
      // corner flare when the first runner leaves the top-right corner
      {
        const p = frac(t / RUN_CYCLE) * RUN_CYCLE;
        const a = p < 1.6 ? Math.min(smooth(p / 0.3), 1 - smooth((p - 0.3) / 1.3)) : 0;
        if (a > 0.004) { glow(DEEP, CORNER[0], CORNER[1], 70, A * a * 0.5); glow(STAR, CORNER[0], CORNER[1], 46 + 18 * a, A * a * 0.9); }
      }
      // glints along the edges
      for (const g of glints) {
        const q = frac((t + g.off) / g.per), a = q < 0.14 ? Math.sin((Math.PI * q) / 0.14) : 0;
        if (a <= 0.01) continue;
        const [x, y] = runs[g.run].line.at(g.f);
        glow(STAR, x, y, 14 + 10 * a, A * a * 0.75 * runs[g.run].s);
      }
      // motes floating up through the light
      for (const m of motes) {
        const q = frac((t + m.off) / m.dur), x = m.x + m.dx * q + Math.sin(q * TAU + m.off) * 6, y = m.y - m.rise * q;
        let a = A * m.a * Math.min(smooth(q / 0.2), smooth((1 - q) / 0.2));
        if (inAvoid(x, y)) a *= 0.25;
        const tw = 0.6 + 0.4 * Math.sin(t * 2.3 + m.off * 7);
        glow(EMERALD, x, y, m.r * 3, a * 0.5 * tw); glow(MINT, x, y, m.r, a * tw);
      }
    }

    // the floor's green reflections shimmer like a wet surface
    REFLECTIONS.forEach(([x, y, w, st], i) => {
      const a = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * (0.9 + i * 0.23) + i * 2.1) * Math.sin(t * 0.37 + i);
      glow(EMERALD, x, y, w * 0.5, A * st * (0.08 + 0.12 * a), 1, 0.16);
      if (!still) for (let j = 0; j < 3; j++) {
        const sx = x + Math.sin(t * 0.6 + i * 3 + j * 2.4) * w * 0.35, sy = y + (j - 1) * 4 + Math.sin(t * 1.7 + j + i) * 1.5;
        const sa = 0.5 + 0.5 * Math.sin(t * (1.6 + j * 0.7) + i * 4 + j);
        glow(MINT, sx, sy, w * 0.16, A * st * 0.18 * sa * sa, 1, 0.12);
      }
    });

    ctx.globalAlpha = 1;
  };

  let raf = 0, lastNow = 0, clock = CLOCK0, born = -1, visible = true, running = false;
  // Render on the display clock; bounded decorative buffers preserve the frame budget on phones.
  const frame = (now: number) => {
    raf = 0;
    if (!running) return;
    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0;
    lastNow = now; clock += dt;
    if (born < 0) born = clock;
    if (W && H) draw(clock, false, smooth((clock - born) / 1.4));
    raf = requestAnimationFrame(frame);
  };
  const still = () => { if (W && H) draw(0, true, 1); };
  const update = () => {
    const run = visible && !document.hidden && !reduce.matches;
    if (run && !running) { running = true; lastNow = 0; raf = requestAnimationFrame(frame); }
    if (!run && running) { running = false; cancelAnimationFrame(raf); raf = 0; }
    if (reduce.matches) still();
  };
  const ro = new ResizeObserver(() => { measure(); if (reduce.matches) still(); });
  ro.observe(layer);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }, { rootMargin: '80px 0px' });
  io.observe(layer);
  document.addEventListener('visibilitychange', update);
  const onReduce = () => { if (media) media.style.transform = ''; update(); };
  reduce.addEventListener?.('change', onReduce);
  const later = [setTimeout(measure, 1500), setTimeout(measure, 4000)];
  measure(); update();
  return () => {
    running = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); later.forEach(clearTimeout);
    document.removeEventListener('visibilitychange', update); reduce.removeEventListener?.('change', onReduce);
    delete layer.dataset.fxcCanvas;
  };
}

/** The hero's text column (motes go quiet behind it). Both sites use the captured class names. */
export function companyAvoid(section: Element): () => Element[] {
  return () => Array.from(section.querySelectorAll('[class*="__textContent"] > *'));
}
