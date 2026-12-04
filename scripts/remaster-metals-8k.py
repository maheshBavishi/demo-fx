"""Metals hero: 8K remaster of the owner's artwork (design/fx-bg-metals/metals-source.png, 1654x951).

The source is a soft 1654 px picture with smeared AI texture and blurry 1 px candles, so a plain upscale only gives a
bigger blur. This script rebuilds it at 7680x4416 (8K width, the artwork's own 1654:951 aspect):

  1. the faint floor candles are detected and painted out of the source (inpainting);
  2. the panels are cleaned into vertical brushed metal (smeared swirls -> vertical streaks; vertical bevel edges are
     unaffected by a vertical blur), then upscaled with Lanczos in 32-bit float;
  3. bevel edges are re-sharpened at 8K (horizontal unsharp mask clipped to the local range: crisp, no halos);
  4. real 8K brushed-metal grain is added where the panels are lit (fine vertical streaks, generated at 8K);
  5. the candles are drawn again, crisply and anti-aliased at 8K, from the detected geometry (bodies + 1 px wicks);
  6. written as a 16-bit PNG master (no banding in the dark gradients).

It also writes lib/fx-bg/metals-geometry.ts (candle + bevel geometry in source pixels), which the live layer
(lib/fx-bg/metals-scene.ts) uses, so the animated lights sit exactly on the drawn candles and edges.

Then `node scripts/build-metals-background.mjs` makes the AVIF/WebP sizes for both sites.
Usage (from fxlyf-next-source):  python scripts/remaster-metals-8k.py      (numpy + opencv-python; ~1 GB RAM, ~1 min)
"""
import json
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'design' / 'fx-bg-metals' / 'metals-source.png'
OUT = ROOT / 'design' / 'fx-bg-metals' / 'metals-8k.png'
GEO = ROOT / 'lib' / 'fx-bg' / 'metals-geometry.ts'
W8 = 7680
SW, SH = 1654, 951
S = W8 / SW
H8 = round(SH * S)  # 4416

# Bevel edges between the metal panels (x, top, bottom, brightness 0-255), detected on the picture (2026-11-25).
BEVELS = [
    [731, 245, 476, 14], [781, 182, 599, 38], [829, 270, 596, 24], [883, 266, 581, 31], [938, 154, 599, 51],
    [992, 153, 592, 66], [1046, 154, 585, 85], [1101, 132, 593, 120], [1159, 125, 597, 143], [1223, 115, 590, 153],
    [1286, 95, 576, 156], [1357, 62, 562, 161], [1428, 173, 576, 128], [1503, 40, 299, 92], [1564, 193, 587, 133],
    [1630, 151, 559, 120],
]

src = cv2.imread(str(SRC), cv2.IMREAD_COLOR).astype(np.float32)
assert src.shape[:2] == (SH, SW), src.shape
grey = src.mean(axis=2)

# ---- 1. candles: detect, then paint out ----
Y0, Y1, X0, X1 = 640, 860, 740, 1600
reg = grey[Y0:Y1, X0:X1]
bgm = cv2.medianBlur(np.clip(reg, 0, 255).astype(np.uint8), 21).astype(np.float32)
diff = reg - bgm
n, lab, st, _ = cv2.connectedComponentsWithStats((diff > 3.0).astype(np.uint8), 8)
candles = []
for i in range(1, n):
    x, y, w, h, a = (int(v) for v in st[i])
    comp = lab == i
    if a < 30 or float(diff[comp].mean()) < 6 or h < 12 or y + Y0 < 668:
        continue
    sub = (lab[y:y + h, x:x + w] == i) * diff[y:y + h, x:x + w]
    widths = (sub > 3).sum(axis=1)
    colsum = sub.sum(axis=0)
    cx = x + float((colsum * np.arange(w)).sum() / colsum.sum())
    rows = np.where(widths >= max(3, 0.6 * widths.max()))[0]
    bt, bb = int(rows.min()), int(rows.max()) + 1
    bright = float(diff[y + bt:y + bb, max(0, int(cx) - 3):int(cx) + 4].mean())
    candles.append([round(cx + X0, 1), bt + y + Y0, bb + y + Y0, y + Y0, y + h + Y0, round(bright, 1)])
# two faint ones at the far left (below the detection threshold)
candles += [[754.0, 791, 797, 786, 803, 5.5], [769.0, 784, 797, 778, 801, 6.0]]
candles.sort()
for c in candles:  # dojis: at least 2.5 px of body
    if c[2] - c[1] < 2.5:
        m = (c[1] + c[2]) / 2
        c[1], c[2] = m - 1.25, m + 1.25
print(len(candles), 'candles')

mask = np.zeros((SH, SW), np.uint8)
mask[Y0:Y1, X0:X1] = ((diff > 2.2) & (np.arange(Y1 - Y0)[:, None] + Y0 >= 668)).astype(np.uint8) * 255
for cx, bt, bb, wt, wb, _ in candles:
    cv2.rectangle(mask, (int(cx - 7), int(bt - 2)), (int(cx + 7), int(bb + 2)), 255, -1)
    cv2.rectangle(mask, (int(cx - 2), int(wt - 3)), (int(cx + 2), int(wb + 3)), 255, -1)
mask = cv2.dilate(mask, np.ones((3, 3), np.uint8))
clean = np.dstack([cv2.inpaint(np.clip(src[:, :, k], 0, 255).astype(np.uint8), mask, 6, cv2.INPAINT_TELEA) for k in range(3)]).astype(np.float32)
# inpaint is 8-bit: keep the original pixels outside the mask, soften the filled area a little
fill = cv2.GaussianBlur(clean, (0, 0), 2.0)
mk = cv2.GaussianBlur(mask.astype(np.float32) / 255, (0, 0), 1.5)[:, :, None]
src = src * (1 - mk) + fill * mk

# ---- 2. brushed panels: vertical blur where the panels are (not on the floor) ----
yy = np.arange(SH, dtype=np.float32)[:, None]
panel = np.clip((585 - yy) / 45, 0, 1)  # 1 above y=540, 0 below y=585 (the floor line)
panel = np.broadcast_to(panel, (SH, SW)).astype(np.float32)
vb = np.dstack([cv2.GaussianBlur(src[:, :, k], (1, 0), sigmaX=0.01, sigmaY=4.0) for k in range(3)])
floor = np.clip((yy - 560) / 30, 0, 1) * np.clip((720 - yy) / 40, 0, 1)
vb2 = np.dstack([cv2.GaussianBlur(src[:, :, k], (1, 0), sigmaX=0.01, sigmaY=1.6) for k in range(3)])
src = src * (1 - panel[:, :, None]) + vb * panel[:, :, None]
src = src * (1 - floor[:, :, None]) + vb2 * floor[:, :, None]
del vb, vb2

# ---- 4 (prepared). 8K brushed grain: fine vertical streaks ----
rs = np.random.default_rng(1654951)
def streaks(sy, sx):
    g = rs.standard_normal((H8, W8), dtype=np.float32)
    kx = cv2.getGaussianKernel(int(sx * 6) | 1, sx).astype(np.float32)
    ky = cv2.getGaussianKernel(int(sy * 6) | 1, sy).astype(np.float32)
    g = cv2.sepFilter2D(g, -1, kx, ky, borderType=cv2.BORDER_REFLECT)
    g /= g.std() + 1e-6
    return g
grain = streaks(48, 0.85)
grain *= 0.75
grain += 0.45 * streaks(9, 0.6)
grain /= grain.std()
panel8 = cv2.resize(panel, (W8, H8), interpolation=cv2.INTER_LINEAR)
xx = np.arange(W8, dtype=np.float32)[None, :] / S
panel8 *= np.clip((xx - 660) / 80, 0, 1)  # only on the panels (the left is plain black)
GRAIN = 0.055

out = np.empty((H8, W8, 3), np.uint16)
for k in range(3):
    up = cv2.resize(src[:, :, k], (W8, H8), interpolation=cv2.INTER_LANCZOS4)
    # ---- 3. crisp bevels: horizontal unsharp mask clipped to the local range (row strips; horizontal only) ----
    kx = cv2.getGaussianKernel(25, 3.2).astype(np.float32)
    one = np.ones((1, 1), np.float32)
    for r0 in range(0, H8, 552):
        r1 = min(H8, r0 + 552)
        a = up[r0:r1]
        blur = cv2.sepFilter2D(a, -1, kx, one, borderType=cv2.BORDER_REFLECT)
        sharp = a + 1.1 * (a - blur)
        lo = cv2.erode(a, np.ones((1, 11), np.uint8))
        hi = cv2.dilate(a, np.ones((1, 11), np.uint8))
        sharp = np.clip(sharp, lo, hi)
        p = panel8[r0:r1]
        a = a * (1 - p) + sharp * p
        # ---- 4. grain, relative to the light (invisible in the dark, brushed metal where lit) ----
        a *= 1 + GRAIN * grain[r0:r1] * p
        up[r0:r1] = a
    out[:, :, k] = np.clip(up * 257 + 0.5, 0, 65535).astype(np.uint16)
    del up
del grain

# ---- 5. candles, crisp at 8K: bodies (anti-aliased, 1/16 px) and 1 px wicks, a cool grey like the original ----
cy0, cy1, cx0, cx1 = int(650 * S), int(850 * S), int(730 * S), int(1580 * S)
body = np.zeros((cy1 - cy0, cx1 - cx0), np.float32)
wick = np.zeros_like(body)
SH4 = 16
def P(x, y):
    return (int(round((x * S - cx0) * SH4)), int(round((y * S - cy0) * SH4)))
BW = 8.6  # body width, source px
WW = 1.05  # wick width, source px
geo = []
for cx, bt, bb, wt, wb, br in candles:
    a = float(np.clip(br * 1.15, 6, 40))
    for img, (x0, y0, x1, y1), v in ((wick, (cx - WW / 2, wt, cx + WW / 2, wb), a * 0.55), (body, (cx - BW / 2, bt, cx + BW / 2, bb), a)):
        tmp = np.zeros_like(img)
        pts = np.array([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], np.int32)
        cv2.fillPoly(tmp, [pts], 1.0, cv2.LINE_AA, 4)
        np.maximum(img, tmp * v, out=img)
    geo.append([cx, round(bt, 2), round(bb, 2), wt, wb, round(a, 1)])
lay = np.maximum(body, wick)
tint = (0.98, 1.0, 1.04)  # B, G, R: the original candles are a neutral, slightly warm grey
for k in range(3):
    ch = out[cy0:cy1, cx0:cx1, k].astype(np.float32)
    ch += lay * tint[k] * 257 * 0.95
    out[cy0:cy1, cx0:cx1, k] = np.clip(ch, 0, 65535).astype(np.uint16)

cv2.imwrite(str(OUT), out, [cv2.IMWRITE_PNG_COMPRESSION, 6])
print('wrote', OUT, out.shape)

ts = f"""// GENERATED by scripts/remaster-metals-8k.py (do not edit by hand): geometry of the Metals hero artwork in the
// source picture's pixels (1654x951). The 8K picture draws these candles crisply; lib/fx-bg/metals-scene.ts lights
// exactly the same shapes, so the animated light always sits on the drawn candles and bevel edges.
export const ART_W = {SW};
export const ART_H = {SH};
/** bevel edges between the metal panels: x, top, bottom, brightness 0-255 */
export const BEVELS: ReadonlyArray<readonly [number, number, number, number]> = {json.dumps(BEVELS)};
/** floor chart candles, left to right: centre x, body top, body bottom, wick top, wick bottom, strength (grey levels) */
export const CANDLES: ReadonlyArray<readonly [number, number, number, number, number, number]> = {json.dumps(geo)};
export const CANDLE_BODY_W = {BW};
"""
GEO.write_text(ts, encoding='utf-8')
print('wrote', GEO)
