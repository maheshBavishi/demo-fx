"""Account Types hero: 8K remaster of the owner's artwork (design/fx-bg-account/account-source.png, 1670x941, from
fxlyf-account-types-background-8k.zip, 2026-11-26: graphite ribbons with gold rims, warm light, a reflective floor).

The zip's own "8K" file is a plain Lanczos upscale (its README says so): a bigger blur. This script rebuilds the
picture at 7680x4328 (8K width, the artwork's own 1670:941 aspect):

  1. Lanczos upscale in 32-bit float;
  2. edges re-sharpened at 8K (unsharp mask clipped to the local min/max: the gold rims become crisp, no halos),
     weighted by edge strength so flat areas and noise are left alone;
  3. real 8K brushed-metal grain on the ribbons and the wall, running ALONG the ribbons (streaks follow the rims'
     direction, which turns from steep near the floor to shallow at the right), relative to the light;
  4. written as a 16-bit PNG master (no banding in the dark gradients).

It also traces the three gold rims, the light hot spots on them and the floor reflections, and writes
lib/fx-bg/account-geometry.ts, which the live layer (lib/fx-bg/account-canvas.ts) uses, so light runs exactly on the
rims of the picture.

Then `node scripts/build-account-background.mjs` makes the AVIF/WebP sizes for both sites.
Usage (from fxlyf-next-source):  python scripts/remaster-account-8k.py      (numpy + opencv-python; ~1 GB RAM)
"""
import json
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'design' / 'fx-bg-account' / 'account-source.png'
OUT = ROOT / 'design' / 'fx-bg-account' / 'account-8k.png'
GEO = ROOT / 'lib' / 'fx-bg' / 'account-geometry.ts'
W8 = 7680
src = cv2.imread(str(SRC), cv2.IMREAD_COLOR).astype(np.float32)
SH, SW = src.shape[:2]
S = W8 / SW
H8 = round(SH * S)
FLOOR = 578  # where the ribbons meet the floor (source px)

# ---- geometry: the gold rims (ridge tracker from the right edge down to the floor) ----
Bc, Gc, Rc = src[..., 0], src[..., 1], src[..., 2]
L = (Rc + Gc + Bc) / 3
ridge = cv2.GaussianBlur(L, (0, 0), 0.8) - cv2.GaussianBlur(L, (0, 0), 3.5)
gold = np.clip(ridge, 0, None) * (0.4 + np.clip((Rc - Bc) / 25, 0, 1.5))

def sample(x, y):
    xi, yi = int(round(x)), int(round(y))
    return gold[yi, xi] if 0 <= xi < SW and 0 <= yi < SH else 0

def track(x, y, dx, dy):
    pts, weak = [(x, y)], 0
    n = np.hypot(dx, dy); dx, dy = dx / n, dy / n
    for _ in range(3000):
        nx, ny = x + dx * 2, y + dy * 2
        px, py = -dy, dx
        best, bo = -1.0, 0.0
        for o in np.arange(-3, 3.01, 0.5):
            v = sample(nx + px * o, ny + py * o)
            if v > best: best, bo = v, o
        nx, ny = nx + px * bo, ny + py * bo
        weak = weak + 1 if best < 1.5 else 0
        if weak > 12 or ny >= FLOOR or nx < 5 or ny < 2: break
        m = np.hypot(nx - x, ny - y)
        dx, dy = 0.8 * dx + 0.2 * (nx - x) / m, 0.8 * dy + 0.2 * (ny - y) / m
        m = np.hypot(dx, dy); dx, dy = dx / m, dy / m
        x, y = nx, ny
        pts.append((x, y))
    return pts[: max(1, len(pts) - weak)]

col = gold[:, SW - 6]
starts = [y for y in range(3, SH - 3) if col[y] == col[y - 3:y + 4].max() and col[y] > 4]
rims = [p for p in (track(SW - 6, y0, -1, 0.35) for y0 in starts) if len(p) > 200]
# each rim from the floor (start) to the right edge, smoothed and resampled every ~6 px
def resample(pts, step=6.0):
    a = np.array(pts[::-1], np.float32)
    k = 7
    sm = np.array([a[max(0, i - k):i + k + 1].mean(0) for i in range(len(a))])
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(sm, axis=0).T))]
    t = np.arange(0, d[-1], step)
    return np.c_[np.interp(t, d, sm[:, 0]), np.interp(t, d, sm[:, 1])].round(1).tolist()
rims = [resample(p) for p in rims]
print(len(rims), 'rims', [len(r) for r in rims])
Lb = cv2.GaussianBlur(L, (0, 0), 9)
pk = (Lb == cv2.dilate(Lb, np.ones((61, 61)))) & (Lb > 140)
hot = sorted([[int(x), int(y), int(Lb[y, x])] for y, x in zip(*np.where(pk)) if y < FLOOR])
fl = cv2.GaussianBlur(L, (0, 0), 14)
band = fl[600:720]
pk2 = (band == cv2.dilate(band, np.ones((41, 81)))) & (band > 30)
refl = sorted([[int(x), int(y) + 600, int(band[y, x])] for y, x in zip(*np.where(pk2))])
print('hot spots', hot, 'floor reflections', refl)

# ---- 1. upscale + 2. edge sharpening + 3. grain, per channel ----
# grain direction field: the rims' tangent angle as a function of x (steep near the floor, shallow at the right)
mid = np.array(rims[len(rims) // 2])
ang_x = np.arctan2(np.gradient(mid[:, 1]), np.gradient(mid[:, 0]))  # radians, negative = rising to the right
xs8 = np.arange(W8, dtype=np.float32) / S
angle_col = np.interp(xs8, mid[:, 0], ang_x, left=ang_x[0], right=ang_x[-1]).astype(np.float32)
H4, W4 = H8 // 2, W8 // 2
rs = np.random.default_rng(1670941)
noise = rs.standard_normal((H4, W4), dtype=np.float32)
BINS = np.linspace(angle_col.min(), angle_col.max(), 6)
streak_bins = []
for th in BINS:
    k = np.zeros((41, 41), np.float32)
    c, s_ = np.cos(th), np.sin(th)
    for t in np.linspace(-20, 20, 161):
        k[int(round(20 + s_ * t)), int(round(20 + c * t))] += np.exp(-(t / 11) ** 2)
    k /= k.sum()
    g = cv2.filter2D(noise, -1, k, borderType=cv2.BORDER_REFLECT)
    streak_bins.append(g / (g.std() + 1e-6))
del noise
# blend the bins by each column's angle (at 4K), then upscale the grain field to 8K
a4 = cv2.resize(angle_col[None, :], (W4, 1), interpolation=cv2.INTER_LINEAR)[0]
pos = np.interp(a4, BINS, np.arange(len(BINS)))
grain4 = np.zeros((H4, W4), np.float32)
for i, g in enumerate(streak_bins):
    w = np.clip(1 - np.abs(pos - i), 0, 1)[None, :]
    grain4 += g * w
del streak_bins
grain4 += 0.35 * rs.standard_normal((H4, W4), dtype=np.float32)  # a little fine tooth
grain4 /= grain4.std()
grain = cv2.resize(grain4, (W8, H8), interpolation=cv2.INTER_CUBIC)
del grain4
yy8 = (np.arange(H8, dtype=np.float32) / S)[:, None]
wall = np.clip((FLOOR + 6 - yy8) / 18, 0, 1)  # grain on the ribbons and wall, not on the floor
GRAIN = 0.05

Lup = cv2.resize(L, (W8, H8), interpolation=cv2.INTER_LANCZOS4)
gx = cv2.Sobel(Lup, cv2.CV_32F, 1, 0, ksize=3); gy = cv2.Sobel(Lup, cv2.CV_32F, 0, 1, ksize=3)
edge = np.clip(np.hypot(gx, gy) / 6.0, 0, 1)  # strong edges (rims) -> 1
del gx, gy, Lup
edge = cv2.GaussianBlur(edge, (0, 0), 2.0)

out = np.empty((H8, W8, 3), np.uint16)
ker = np.ones((7, 7), np.uint8)
for ch in range(3):
    up = cv2.resize(src[:, :, ch], (W8, H8), interpolation=cv2.INTER_LANCZOS4)
    res = np.empty_like(up)
    for r0 in range(0, H8, 540):  # row strips with 24 px of context above and below
        a0, a1 = max(0, r0 - 24), min(H8, r0 + 540 + 24)
        a = up[a0:a1]
        blur = cv2.GaussianBlur(a, (0, 0), 3.4)
        sharp = a + 1.15 * (a - blur)
        sharp = np.clip(sharp, cv2.erode(a, ker), cv2.dilate(a, ker))
        e = edge[a0:a1]
        a = a * (1 - e) + sharp * e
        a *= 1 + GRAIN * grain[a0:a1] * wall[a0:a1]
        res[r0:min(H8, r0 + 540)] = a[r0 - a0:r0 - a0 + min(540, H8 - r0)]
    out[:, :, ch] = np.clip(res * 257 + 0.5, 0, 65535).astype(np.uint16)
    del up, res
cv2.imwrite(str(OUT), out, [cv2.IMWRITE_PNG_COMPRESSION, 6])
print('wrote', OUT, out.shape)

ts = f"""// GENERATED by scripts/remaster-account-8k.py (do not edit by hand): geometry of the Account Types hero artwork
// in the source picture's pixels ({SW}x{SH}). lib/fx-bg/account-canvas.ts runs its light exactly along these rims.
export const ACCT_W = {SW};
export const ACCT_H = {SH};
export const ACCT_FLOOR = {FLOOR};
/** the gold rims of the three ribbons, each from the floor (first point) to the right edge, every ~6 px */
export const RIMS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = {json.dumps(rims)};
/** light hot spots on the rims: x, y, brightness (0-255) */
export const HOTSPOTS: ReadonlyArray<readonly [number, number, number]> = {json.dumps(hot)};
/** warm reflections on the floor: x, y, brightness */
export const REFLECTIONS: ReadonlyArray<readonly [number, number, number]> = {json.dumps(refl)};
"""
GEO.write_text(ts, encoding='utf-8')
print('wrote', GEO)
