// Small drawing kit for the canvas hero layers (lib/fx-bg/partner-canvas.ts): easing helpers and pre-drawn light
// sprites (soft glow, wide pool, four-point star, bokeh disc, light rays). Copied from lib/fx-bg/account-canvas.ts,
// which keeps its own copy. The local site gets a transpiled copy (scripts/build-partner-extras.mjs).

export type Pt = [number, number];
export const TAU = Math.PI * 2;
export const frac = (v: number) => v - Math.floor(v);
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (v: number) => { const x = clamp01(v); return x * x * (3 - 2 * x); };
export const bell = (q: number) => Math.sin(Math.PI * clamp01(q));
export function hash(n: number) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

export function sprite(rgb: string, size = 64, core = 0.55) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!; const r = size / 2;
  const grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, `rgba(${rgb},1)`); grd.addColorStop(0.22, `rgba(${rgb},${core})`);
  grd.addColorStop(0.55, `rgba(${rgb},${core * 0.22})`); grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  return c;
}
export function pool(rgb: string, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d')!; const r = size / 2;
  const grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, `rgba(${rgb},1)`); grd.addColorStop(0.5, `rgba(${rgb},.36)`); grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  return c;
}
export function star() {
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
export function bokeh() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!; const r = S / 2;
  const grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, 'rgba(255,214,150,.55)'); grd.addColorStop(0.72, 'rgba(255,214,150,.62)');
  grd.addColorStop(0.86, 'rgba(255,226,175,.8)'); grd.addColorStop(1, 'rgba(255,214,150,0)');
  g.fillStyle = grd; g.fillRect(0, 0, S, S);
  return c;
}

/** soft light rays for the aura behind the coin (drawn once; rotated slowly) */
export function rays() {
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

