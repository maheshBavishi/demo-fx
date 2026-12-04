// Partners (Introducing Broker) hero: the animation layer over the owner's artwork (champagne light beams and caustic
// reflections on dark graphite; fxlyf-partner-background-8k.zip, 2026-11-27), drawn on ONE canvas.
// Shared by the rebuild (components/backgrounds/PartnerHeroBackdrop.tsx) and the local reference site
// (scripts/build-partner-extras.mjs transpiles this file + partner-geometry.ts + glow-kit.ts to
// hashgraphvc-local/fx-bg/partner-bg/).
//
// Same rules as the Account Types / Metals / Forex canvases: one clock (max 50 ms per frame, a hitch never makes
// anything jump); it starts on the first visible frame with a soft light fade;
// every effect fades out before it repeats; light runs exactly on the picture's beams (lib/fx-bg/partner-geometry.ts,
// found on the artwork by scripts/remaster-partner-8k.py); real pixel density (<= 2x, <= 12 MP); additive champagne
// light; nothing follows the mouse; paused off screen and in hidden tabs; not started under reduced motion.
//
// Layers: the light source at the top right breathing, with soft rays fanning out of it; a slow caustic shimmer on
// every beam (light through glass); light gliding along the beams (a soft streak with a tail, one beam at a time
// in turn); the bright crossings twinkling, with star glints; an aura of slowly turning light rays and a warm halo
// behind the pyramid; champagne motes drifting up through the light; a few large soft bokeh discs.
import { BEAMS, PARTNER_W, PARTNER_H } from './partner-geometry';
import { RIBBONS, SPOTS } from './partner-ribbons';
import { TAU, frac, smooth, bell, hash, sprite, pool, star, bokeh, rays } from './glow-kit';

/** Phones (<= 768 px) get a slice of the art from x = PARTNER_PHONE_X0, in the lower PARTNER_PHONE_HF of the hero,
 *  placed at PARTNER_PHONE_AX; styles/fx-partner-bg.css uses the same numbers for the picture. */
export const PARTNER_PHONE = '(max-width: 768px)';
export const PARTNER_PHONE_X0 = 760;
export const PARTNER_PHONE_AX = 0.7;
export const PARTNER_PHONE_HF = 0.6;
const SOURCE: [number, number] = [1552, 157]; // the light source (top right)

export interface PartnerCanvasOptions {
  /** elements the layer dims behind (the hero's text) */
  avoid?: () => Element[];
  /** the hero's centre-piece (the pyramid): an aura of slowly turning light rays shines behind it */
  focus?: () => Element | null;
}
type Box = { x: number; y: number; w: number; h: number };

export function mountPartnerCanvas(layer: HTMLElement, opts: PartnerCanvasOptions = {}): () => void {
  if (layer.dataset.fxpCanvas) return () => {};
  let canvas = layer.querySelector<HTMLCanvasElement>('canvas.fx-partner-bg__canvas');
  if (!canvas) {
    canvas = document.createElement('canvas'); canvas.className = 'fx-partner-bg__canvas'; canvas.setAttribute('aria-hidden', 'true');
    layer.appendChild(canvas);
  }
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return () => {};
  layer.dataset.fxpCanvas = '1';
  const cv = canvas;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const phoneQ = window.matchMedia(PARTNER_PHONE);

  const GOLD = sprite('255,210,140'), CREAM = sprite('255,248,232', 64, 0.75), WARM = pool('255,200,135');
  const STAR = star(), BOKEH = bokeh(), RAYS = rays();
  // The light paths are the artwork's own ribbons (lib/fx-bg/partner-ribbons.ts, traced as curves on the picture by
  // scripts/trace-partner-ribbons.mjs). 2026-11-28: the first version ran its light on 14 short STRAIGHT segments
  // (several near-duplicates), so the streaks and the shimmer cut across the curved ribbons and over dark ground.
  // Only the steep straight beams from partner-geometry.ts are kept (the beam through the light source is straight).
  type Path = { pts: Array<[number, number]>; cum: number[]; len: number; br: number };
  const mkPath = (raw: ReadonlyArray<ReadonlyArray<number>>, br: number): Path => {
    const pts = raw.map((p) => [p[0], p[1]] as [number, number]); const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, cum, len: cum[cum.length - 1] || 1, br };
  };
  const paths: Path[] = RIBBONS.map((r) => mkPath(r.pts, r.br / 200));
  const straight: Array<[number, number]> = [];
  for (const [x1, y1, x2, y2, br] of BEAMS) {
    if (Math.abs(y2 - y1) < Math.abs(x2 - x1) * 0.6) continue; // shallow ones are covered by the traced ribbons
    if (straight.some(([sx, sy]) => Math.hypot(sx - (x1 + x2) / 2, sy - (y1 + y2) / 2) < 40)) continue; // near-duplicate
    straight.push([(x1 + x2) / 2, (y1 + y2) / 2]);
    const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 4));
    paths.push(mkPath(Array.from({ length: n + 1 }, (_, i) => [x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]), br / 200));
  }
  const pathAt = (p: Path, f: number): [number, number] => {
    const d = Math.min(p.len, Math.max(0, f * p.len));
    let lo = 0, hi = p.cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p.cum[m] < d) lo = m; else hi = m; }
    const seg = p.cum[hi] - p.cum[lo] || 1, r = (d - p.cum[lo]) / seg;
    return [p.pts[lo][0] + (p.pts[hi][0] - p.pts[lo][0]) * r, p.pts[lo][1] + (p.pts[hi][1] - p.pts[lo][1]) * r];
  };
  // the glides visit the strongest paths in turn (long and bright first)
  const tour = paths.map((p, i) => ({ i, w: p.br * Math.min(1, p.len / 300) })).sort((a, b) => b.w - a.w).slice(0, 9).map((o) => o.i);
  const STREAK = 2.6; // s between glides; each glide lasts 1.7x that, so two overlap briefly
  const motes = Array.from({ length: 34 }, (_, i) => ({
    x: 760 + hash(i + 1) * 880, y: 180 + hash(i + 31) * 600, r: 0.9 + hash(i + 7) * 1.4, a: 0.28 + hash(i + 9) * 0.45,
    dx: -20 + hash(i + 13) * 40, dy: -(50 + hash(i + 41) * 80), dur: 13 + hash(i + 17) * 10, off: hash(i + 19) * 30, tw: 1.6 + hash(i + 23) * 2,
  }));
  const discs = Array.from({ length: 7 }, (_, i) => ({
    x: 1050 + hash(i + 101) * 580, y: 120 + hash(i + 131) * 520, r: 10 + hash(i + 107) * 14, a: 0.03 + hash(i + 109) * 0.035,
    dx: -30 + hash(i + 113) * 60, dy: -(20 + hash(i + 141) * 40), dur: 24 + hash(i + 117) * 14, off: hash(i + 119) * 40,
  }));
  // soft rays from the light source: long stretched glows (the first version filled hard-edged triangles)
  const fans = Array.from({ length: 6 }, (_, i) => ({ ang: Math.PI * (0.6 + 0.08 * i + 0.03 * hash(i + 301)), len: 360 + 260 * hash(i + 311), w: 9 + 10 * hash(i + 321), ph: hash(i + 331) }));
  // light flowing along the ribbons: fine champagne particles, a few per path
  const flow = paths.flatMap((p, i) => Array.from({ length: Math.max(3, Math.round(p.len / 45)) }, (_, j) => ({ p: i, off: hash(i * 31 + j), sp: 22 + 18 * hash(i * 7 + j * 3), r: 0.8 + 0.8 * hash(i + j * 11) })));
  const STAR_SPOTS = SPOTS.filter(([x, y]) => Math.hypot(x - SOURCE[0], y - SOURCE[1]) > 20);

  // ---- geometry: art px -> CSS px, like the picture (cover; right-aligned, or phone slice at the bottom)
  const ART_LEFT = 700; // nothing is drawn left of this art x: the canvas covers only the right part of the hero
  let W = 0, H = 0, k = 1, s = 1, ox = 0, oy = 0, cl = 0, avoid: Box[] = [];
  let fc: { x: number; y: number; r: number } | null = null;
  function measureFocus() {
    const e = opts.focus?.(); const lr = layer.getBoundingClientRect();
    if (!e || !s) { fc = null; return; }
    const b = e.getBoundingClientRect();
    if (b.width < 20) { fc = null; return; }
    fc = { x: (b.left - lr.left + b.width / 2 - ox) / s, y: (b.top - lr.top + b.height * 0.55 - oy) / s, r: Math.min(b.width, b.height) / 2 / s };
  }
  const measure = () => {
    const r = layer.getBoundingClientRect();
    W = r.width; H = r.height;
    if (!W || !H) return;
    const phone = phoneQ.matches;
    const x0 = phone ? PARTNER_PHONE_X0 : 0, aw = PARTNER_W - x0, ax = phone ? PARTNER_PHONE_AX : 1, hf = phone ? PARTNER_PHONE_HF : 1, ay = phone ? 1 : 0.5;
    s = Math.max(W / aw, (H * hf) / PARTNER_H);
    ox = (W - aw * s) * ax - x0 * s; oy = (H - PARTNER_H * s) * ay;
    cl = Math.max(0, Math.floor(ox + ART_LEFT * s));
    const vw = Math.max(1, W - cl);
    k = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(3e6 / (vw * H)));
    const cw = Math.round(vw * k), ch = Math.round(H * k);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    cv.style.left = `${cl}px`; cv.style.width = `${vw}px`;
    avoid = (opts.avoid?.() || []).map((e) => { const b = e.getBoundingClientRect(); return { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height }; })
      .filter((b) => b.w > 20 && b.h > 10);
    measureFocus();
  };
  const behindText = (x: number, y: number) => {
    const cx = ox + s * x, cy = oy + s * y;
    return avoid.some((b) => cx > b.x - 12 && cx < b.x + b.w + 12 && cy > b.y - 12 && cy < b.y + b.h + 12);
  };
  const glow = (img: HTMLCanvasElement, x: number, y: number, rx: number, a: number, ry = rx) => {
    if (a <= 0.004) return;
    ctx.globalAlpha = a > 1 ? 1 : a; ctx.drawImage(img, x - rx, y - ry, rx * 2, ry * 2);
  };

  const draw = (t: number, A: number) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(k * s, 0, 0, k * s, k * (ox - cl), k * oy);
    ctx.globalCompositeOperation = 'lighter';
    const P = phoneQ.matches ? 0.75 : 1;

    // 1. the light source breathing; soft rays fan out of it, each breathing on its own; every 9 s a soft ring of
    //    light opens out of it
    const sb = 0.5 - 0.5 * Math.cos(TAU * t / 7);
    glow(WARM, SOURCE[0], SOURCE[1], 150, A * P * (0.1 + 0.08 * sb), 120);
    glow(CREAM, SOURCE[0], SOURCE[1], 14, A * P * (0.25 + 0.2 * sb));
    for (const f of fans) {
      const v = 0.5 - 0.5 * Math.cos(TAU * (t / 9 + f.ph)), ang = f.ang + 0.02 * Math.sin(TAU * (t / 17 + f.ph));
      ctx.save(); ctx.translate(SOURCE[0], SOURCE[1]); ctx.rotate(ang);
      ctx.globalAlpha = A * P * (0.05 + 0.07 * v); ctx.drawImage(GOLD, 0, -f.w, f.len, f.w * 2);
      ctx.restore();
    }
    {
      const q = frac(t / 9);
      // a soft halo swelling out of the source and fading (a stroked ring read as a hard circle outline)
      if (q < 0.5) {
        const e = q / 0.5, a = A * P * 0.16 * Math.pow(Math.sin(Math.PI * e), 1.5) * (1 - 0.5 * e);
        glow(WARM, SOURCE[0], SOURCE[1], 40 + 170 * e, a, (40 + 170 * e) * 0.8);
      }
    }
    // lens ghosts on the line from the light source through the pyramid, breathing with the source
    if (fc) {
      const gx = fc.x - SOURCE[0], gy = fc.y - SOURCE[1];
      const ghosts: Array<[number, number, number]> = [[0.32, 7, 0.05], [0.55, 13, 0.04], [0.78, 5, 0.06], [1.22, 18, 0.03]];
      ghosts.forEach(([f, r, a], i) => {
        glow(BOKEH, SOURCE[0] + gx * f, SOURCE[1] + gy * f, r, A * P * a * (0.6 + 0.6 * sb) * (0.8 + 0.2 * Math.sin(t * 0.7 + i)));
      });
    }

    // 2. aura behind the pyramid: soft light rays turning slowly (two sets, opposite ways), a warm halo. It follows
    //    the floating pyramid every frame (it was re-measured 4x a second, so it moved in steps)
    if (fc) {
      const br = 0.5 - 0.5 * Math.cos(TAU * t / 6.5);
      ctx.save(); ctx.translate(fc.x, fc.y); ctx.rotate((TAU * t) / 120);
      const R = fc.r * 2.1;
      ctx.globalAlpha = A * P * (0.24 + 0.12 * br); ctx.drawImage(RAYS, -R, -R, R * 2, R * 2);
      ctx.rotate((-TAU * t) / 60);
      ctx.globalAlpha = A * P * (0.1 + 0.08 * (1 - br)); ctx.drawImage(RAYS, -R * 0.85, -R * 0.85, R * 1.7, R * 1.7);
      ctx.restore();
      glow(WARM, fc.x, fc.y, fc.r * 1.35, A * P * (0.07 + 0.05 * br));
    }

    // 3. caustic shimmer: bright waves travel along every ribbon, like light through moving glass
    paths.forEach((p, i) => {
      const step = 11, n = Math.floor(p.len / step), dir = i % 2 ? 1 : -1, wl = 90 + 50 * hash(i + 5), sp = 26 + 14 * hash(i + 9);
      for (let j = 0; j <= n; j++) {
        const d = j * step, edge = Math.min(1, d / 40, (p.len - d) / 40);
        const w = Math.pow(0.5 + 0.5 * Math.sin(TAU * ((d * dir + t * sp) / wl) + i), 3);
        const a = A * P * p.br * 0.16 * w * edge;
        if (a < 0.006) continue;
        const [x, y] = pathAt(p, d / p.len);
        glow(GOLD, x, y, 9, behindText(x, y) ? a * 0.25 : a, 5);
      }
    });

    // 4. light gliding along the ribbons, one after another (alternating direction): a bright head with a soft tail
    //    that follows the curve
    for (let j = -1; j <= 0; j++) {
      const n = Math.floor(t / STREAK) + j, q = (t - n * STREAK) / (STREAK * 1.7);
      if (q <= 0 || q >= 1 || !tour.length) continue;
      const p = paths[tour[((n % tour.length) + tour.length) % tour.length]];
      const fwd = n % 2 === 0, e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
      const env = Math.min(smooth(q / 0.15), smooth((1 - q) / 0.2)), a = A * P * env * (0.6 + 0.5 * p.br);
      const head = -0.08 + 1.16 * e, TAIL = Math.min(0.45, 140 / p.len), N = 16;
      const at = (f: number) => pathAt(p, fwd ? f : 1 - f);
      for (let i = N; i >= 1; i--) {
        const f = head - (TAIL * i) / N; if (f < 0 || f > 1) continue;
        const [x, y] = at(f), w = 1 - i / (N + 1), dim = behindText(x, y) ? 0.22 : 1;
        glow(GOLD, x, y, 4 + 5 * w, a * 0.5 * w * w * dim, 3 + 3 * w);
      }
      if (head >= 0 && head <= 1) {
        const [hx, hy] = at(head), dh = behindText(hx, hy) ? 0.22 : 1;
        glow(WARM, hx, hy, 46, a * 0.28 * dh, 30); glow(GOLD, hx, hy, 12, a * 0.75 * dh); glow(CREAM, hx, hy, 3.6, a * dh);
      }
    }

    // 5. champagne particles flowing along the ribbons, fading at their ends
    for (const f of flow) {
      const p = paths[f.p], q = frac(f.off + (t * f.sp) / p.len);
      const a = A * P * p.br * 0.55 * Math.pow(bell(q), 1.5);
      if (a < 0.01) continue;
      const [x, y] = pathAt(p, f.p % 2 ? q : 1 - q);
      if (behindText(x, y)) continue;
      glow(CREAM, x, y, f.r * 1.6, a); glow(GOLD, x, y, f.r * 4, a * 0.35);
    }

    // 6. the bright spots of the picture (real crossings and hot spots) twinkling; a star glint on one of them about
    //    every 1.6 s (the first version also glinted at points on dark ground)
    STAR_SPOTS.forEach(([x, y, b], i) => {
      const v = Math.pow(0.5 - 0.5 * Math.cos(TAU * (t / (3.5 + hash(i) * 3) + hash(i + 3))), 2);
      glow(GOLD, x, y, 22, A * P * (b / 230) * (0.05 + 0.12 * v), 14);
      glow(CREAM, x, y, 3, A * P * (b / 230) * (0.12 + 0.35 * v));
    });
    for (let j = -1; j <= 0; j++) {
      const n = Math.floor(t / 1.6) + j, q = (t - n * 1.6) / 1.3;
      if (q <= 0 || q >= 1 || !STAR_SPOTS.length) continue;
      const [x, y] = STAR_SPOTS[Math.floor(hash(n + 0.5) * STAR_SPOTS.length)];
      if (behindText(x, y)) continue;
      const v = Math.pow(bell(q), 2), size = 18 + 12 * hash(n + 0.31);
      ctx.save(); ctx.translate(x, y); ctx.rotate(0.35 * (q - 0.5));
      ctx.globalAlpha = A * P * v * 0.85; ctx.drawImage(STAR, -size * v, -size * v, size * 2 * v, size * 2 * v);
      ctx.restore();
    }

    // 7. champagne motes drifting up through the light; a few large soft bokeh discs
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
    if (opts.focus) measureFocus(); // every frame: the pyramid floats, and the aura must move with it smoothly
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
    delete layer.dataset.fxpCanvas;
  };
}

/** The hero's pyramid (both sites use the captured class names). */
export function partnerFocus(section: Element): () => Element | null {
  return () => section.querySelector('[class*="__centerImageWrapper"] img');
}
/** The hero's text: badge, headline, text, buttons. */
export function partnerAvoid(section: Element): () => Element[] {
  return () => Array.from(section.querySelectorAll('[class*="__heroInner"] > [class*="__badge"], [class*="__heroInner"] > h1, [class*="__heroInner"] > p, [class*="__buttonCenter"]'));
}
