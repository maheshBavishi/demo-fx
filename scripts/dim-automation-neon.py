"""Dim the green neon backdrop of the blog 'automation' banner to 30 % (owner request 2026-12-02).
Coins + basket stay untouched. Source: design/blog-automation/automation-source.webp (owner's 1825x862 photo).
Usage: python scripts/dim-automation-neon.py <out.png> [mask-preview.png]"""
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

import os
SRC = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'design', 'blog-automation', 'automation-source.webp')
KEEP = 0.30      # neon opacity after the edit
RAMP = (0.5, 3.0)   # px from the object where dimming fades in (keeps rim lights and their spill)

im = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32) / 255
H, W, _ = im.shape
r, g, b = im[..., 0], im[..., 1], im[..., 2]
mx, mn = im.max(-1), im.min(-1)
lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)

tint = g - np.maximum(r, b)                          # lime tint (neon beams/bars are strongly lime, even their hot core)
neutral = (sat < 0.30) & (lum > 0.17) & (tint < 0.10) & (g - b < 0.14)  # silver coins, grey basket edges (beam hot core is yellow-white: g-b big)
dark = (lum < 0.28) & (tint < 0.08)  # dim lime bars (e.g. under the basket, inside the handle loop) are NOT basket
# the two horizontal beams have a white-hot core that reads as "silver": walk each beam row in from both
# picture edges and take every bright pixel up to the first darker one (the basket edge) out of the silver set
beam = np.zeros((H, W), bool)
for y in range(H):
    if np.median(lum[y, 150:500]) > 0.7 or np.median(lum[y, 1350:1700]) > 0.7:
        row = lum[y] > 0.6
        x = 500
        while x < W and row[x]: x += 1
        beam[y, :x] = True
        x = 1350
        while x > 0 and row[x]: x -= 1
        beam[y, x + 1:] = True
neutral &= ~beam
dark_core = ndi.binary_opening(dark, structure=np.ones((15, 15), bool))  # basket body/ribs, coin faces (not bar gaps)

# outline of the coins + basket = convex hull of the clean silver/grey pixels of each group (everything outside is backdrop)
from scipy.spatial import ConvexHull
solid = ndi.binary_opening(neutral, structure=np.ones((3, 3), bool))
lab, n = ndi.label(solid)
sizes = ndi.sum(solid, lab, range(1, n + 1))
solid = np.isin(lab, 1 + np.flatnonzero(sizes >= 150))
hull_img = Image.new('L', (W, H), 0)
d = ImageDraw.Draw(hull_img)
EXTRA = {1: [(1236, 515), (1228, 560), (1000, 752), (900, 752)]}   # basket foot: dark ribs, no silver to hull on
taken = np.zeros_like(solid)
for k, (x0, y0, x1, y1) in enumerate([(700, 40, 950, 268),       # bitcoin
                                      (575, 110, 1275, 640),     # basket + coins inside it
                                      (440, 560, 1010, 830)]):   # coins spilled at the bottom + basket foot
    ys, xs = np.nonzero(solid[y0:y1, x0:x1] & ~taken[y0:y1, x0:x1])
    pts = np.concatenate([np.stack([xs + x0, ys + y0], 1), np.array(EXTRA.get(k, []), int).reshape(-1, 2)])
    hv = ConvexHull(pts)
    poly = [tuple(map(float, pts[i])) for i in hv.vertices]
    d.polygon(poly, fill=255)
    if k == 0: btc_poly = poly
    if k == 0:  # keep the bitcoin's pixels out of the basket hull
        one = Image.new('L', (W, H), 0); ImageDraw.Draw(one).polygon(poly, fill=255)
        taken = ndi.binary_dilation(np.asarray(one) > 0, iterations=3)
hull = ndi.binary_dilation(np.asarray(hull_img) > 0, iterations=4)
obj = (neutral | dark_core) & hull
obj = ndi.binary_opening(obj, structure=np.ones((3, 3), bool))           # drop single stray pixels
# whole discs of the free-standing coins, so their lime rim lights stay at 100 %
discs = Image.new('L', (W, H), 0); dd = ImageDraw.Draw(discs)
dd.polygon(btc_poly, fill=255)
obj |= ndi.binary_dilation(np.asarray(discs) > 0, iterations=1)
discs = Image.new('L', (W, H), 0); dd = ImageDraw.Draw(discs)
for (x0, y0, x1, y1) in [(445, 668, 645, 835), (650, 645, 840, 830)]:   # bottom ETH, bottom USDT (thick lime-lit edge below the face)
    ys, xs = np.nonzero(solid[y0:y1, x0:x1]); pts = np.stack([xs + x0, ys + y0], 1)
    poly = [tuple(map(float, pts[i])) for i in ConvexHull(pts).vertices]
    for dy in range(0, 27, 2):                       # extrude the face down by the coin's thickness
        dd.polygon([(x, y + dy) for x, y in poly], fill=255)
obj |= ndi.binary_dilation(np.asarray(discs) > 0, iterations=6) & (lum > 0.10)  # + the lime outer ring
obj |= ndi.binary_dilation(obj, iterations=2) & hull                     # thin rim lights hugging the silver

dist = ndi.distance_transform_edt(~obj)
t = np.clip((dist - RAMP[0]) / (RAMP[1] - RAMP[0]), 0, 1)
m = t * t * (3 - 2 * t)                                  # 0 = object, 1 = backdrop
m = ndi.gaussian_filter(m, 0.8)
# a white-hot beam core scaled to 30 % would turn grey; let it keep the lime of the neon instead
white = np.clip((mn - 0.45) / 0.45, 0, 1) * ((g >= b - 0.02) | ndi.binary_dilation(beam, iterations=3))
lime = np.stack([0.70 * mx, mx, 0.16 * mx], -1)
src = im + (lime - im) * (0.65 * white * m)[..., None]
out = src * (1 - (1 - KEEP) * m)[..., None]
Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)).save(sys.argv[1])
if len(sys.argv) > 2 and not sys.argv[2].startswith('--'):
    prev = im.copy(); prev[..., 0] = np.maximum(prev[..., 0], (1 - m) * 0.9) ; prev[..., 2] = np.maximum(prev[..., 2], (1 - m) * 0.9)
    Image.fromarray((prev * 255).astype(np.uint8)).save(sys.argv[2])
print('ok', W, H, 'object px', int(obj.sum()))
if len(sys.argv) > 3 and '--cutout' not in sys.argv:
    for (x, y) in [(575, 392), (585, 392), (1250, 392), (1262, 462)]:
        print((x, y), 'neutral', neutral[y, x], 'dark_core', dark_core[y, x], 'hull', hull[y, x], 'obj', obj[y, x], 'dist', round(float(dist[y, x]), 1), 'm', round(float(m[y, x]), 2), 'rgb', (im[y, x] * 255).astype(int))
    viz = np.zeros((H, W, 3), np.uint8); viz[neutral] = (255, 0, 255); viz[dark_core] = (0, 120, 255); viz[~hull] //= 3
    viz[~hull & ~neutral & ~dark_core] = (40, 40, 40)
    Image.fromarray(viz).crop((540, 330, 720, 500)).resize((540, 510), Image.NEAREST).save(sys.argv[3])

# --cutout <out.png>: coins + basket only, backdrop removed. Own matte: solid silhouette with holes filled,
# except holes that show the neon (handle opening, gaps between the coins and the basket)
if '--cutout' in sys.argv:
    cut = sys.argv[sys.argv.index('--cutout') + 1]
    limeish = ((g - np.maximum(r, b)) > 0.25 * g) & (g > 0.03)
    bar = limeish & (lum > 0.18)                       # lit neon, as seen through openings
    core = m < 0.5                                     # the kept area of the dimming matte
    filled = ndi.binary_fill_holes(core)
    holes, nh = ndi.label(filled & ~core)
    opened = 0
    for k in range(1, nh + 1):
        h = holes == k
        if h.sum() > 120 and bar[h].mean() > 0.30:
            filled[h] = False; opened += 1
    lab, n = ndi.label(filled); sizes = ndi.sum(filled, lab, range(1, n + 1))
    sil = np.isin(lab, 1 + np.flatnonzero(sizes >= 300))   # drop stray specks
    alpha = ndi.gaussian_filter(sil.astype(np.float32), 0.7)
    rgba = np.concatenate([im, alpha[..., None]], -1)
    Image.fromarray((np.clip(rgba, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(cut)
    print('cutout', cut, 'holes', nh, 'opened', opened)
