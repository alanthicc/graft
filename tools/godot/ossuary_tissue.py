"""Bake the Ossuary's living-tissue loop (Living Battlefield, #17: one bounded living-material proof).

The wine muscle that its two flesh plates bare (bio_os_F where the hull layer bio_os_B leaves it open) gets a slow
pressure movement: peristaltic bands climbing the muscle columns plus three swells breathing out of step, shown as
shading only (the swell's lit upper side a little lighter, its underside and the troughs darker wine). Normal alpha,
no glow, nothing outside the tissue. Writes art/bio_os_tissue_00..15.png (the 242x331 hull canvas, transparent
elsewhere) and their manifest entries; the game crossfades them in a loop over the bared flesh (--noosstissue off).
Run from the repo root: python3 tools/godot/ossuary_tissue.py
"""
import json
import numpy as np
from PIL import Image
from scipy import ndimage

ART = 'godot/art'
N = 16
F = np.asarray(Image.open(f'{ART}/bio_os_F.png').convert('RGBA')).astype(float)
Bs = [np.asarray(Image.open(f'{ART}/{k}.png').convert('RGBA')).astype(float)[..., 3] for k in ('bio_os_B', 'bio_osd_B')]
r, g, b, a = (F[..., i] for i in range(4))
open_ = np.minimum(Bs[0], Bs[1]) < 100
tissue = (a > 200) & open_ & (r > g * 1.25) & (r > 40)
tissue = ndimage.binary_closing(tissue, structure=np.ones((3, 3)), iterations=2) & (a > 200) & open_
lab, n = ndimage.label(tissue)
sz = ndimage.sum(tissue, lab, range(1, n + 1))
tissue = np.isin(lab, 1 + np.nonzero(sz >= 200)[0])
# soft inner edge, so the shading never draws a hard outline round the flesh
edge = ndimage.distance_transform_edt(tissue)
mask = np.clip(edge / 3.0, 0.0, 1.0)
H, W = tissue.shape
yy, xx = np.mgrid[0:H, 0:W].astype(float)
ys, xs = np.nonzero(tissue)
cx, cy = xs.mean(), ys.mean()
SW = [((cx - 20, cy - 18), 22.0, 1, 0.0), ((cx + 21, cy - 12), 20.0, 2, 1.9), ((cx + 2, cy + 30), 24.0, 1, 3.6)]
man = json.load(open(f'{ART}/manifest.json'))
for i in range(N):
    t = i / N
    # bands climb the muscle columns once a loop, bending with the columns (x phase), plus the swells
    band = np.sin(2 * np.pi * (yy / 38.0 + t) + 0.9 * np.sin(xx / 17.0))
    sw = np.zeros_like(yy)
    for (sx, sy), rad, k, ph in SW:
        d2 = ((xx - sx) ** 2 + (yy - sy) ** 2) / (rad * rad)
        sw += np.exp(-d2 * 1.6) * np.cos(2 * np.pi * k * t + ph)
    P = 0.55 * band + 0.75 * sw
    P = ndimage.gaussian_filter(P, 1.2)
    gy, gx = np.gradient(P)
    S = -(gy * 0.9 + gx * 0.35) * 9.0            # light from above and a little left: a swell's top catches it
    light = np.clip(S, 0, 1) * 0.92 + np.clip(P, 0, 1) * 0.20   # Pat Dec 21 "make it stronger"
    dark = np.clip(-S, 0, 1) * 0.92 + np.clip(-P, 0, 1) * 0.30
    out = np.zeros((H, W, 4))
    lit = np.clip(F[..., :3] * 1.38 + np.array([24.0, 6.0, 8.0]), 0, 205)   # its own flesh, lifted (never a glow)
    deep = np.array([14.0, 2.0, 6.0])
    use_l = light >= dark
    out[..., :3] = np.where(use_l[..., None], lit, deep)
    out[..., 3] = np.where(use_l, light, dark) * mask * 255.0
    key = 'bio_os_tissue_%02d' % i
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA').save(f'{ART}/{key}.png')
    man[key] = {'w': float(W), 'h': float(H), 'px': 0.0, 'py': 0.0}
json.dump(man, open(f'{ART}/manifest.json', 'w'), sort_keys=True, separators=(',', ':'))
print('tissue px', int(tissue.sum()), 'frames', N)
