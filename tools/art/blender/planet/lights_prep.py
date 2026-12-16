# Dec 16 (Pat: sparse lights, some go dark, done right like from space): turn Pat's Earth
# night-lights map into the globe's emissive lights.png. Blacks crushed (the upload carries a
# faint land silhouette that would lift whole continents), gamma, then regional sparsifying —
# Europe x0.08, East Asia x0.18, NA east x0.25, Arabia/India x0.30, overall dim — so it reads
# last bastions, not modern Earth. Bone-white only: gold means pickups. Run in the folder
# holding alb.png/inf.png; render2.py picks lights.png up as night-side emission.
import numpy as np
from PIL import Image, ImageFilter

SRC = 'art/gen/bioarmour/planet_lights_pat_2026-12-16.jpg'
src = Image.open(SRC).convert('RGB').resize((2816, 1408), Image.LANCZOS)
lum = np.asarray(src).astype(float).max(2) / 255
y = np.clip((lum - 0.12) / 0.88, 0, 1) ** 1.6
H, W = y.shape
factor = np.ones_like(y)

def region(lon0, lon1, lat0, lat1, f):
    m = np.zeros_like(y)
    m[int((90 - lat1) / 180 * H):int((90 - lat0) / 180 * H),
      int((lon0 + 180) / 360 * W):int((lon1 + 180) / 360 * W)] = 1
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8))
                   .filter(ImageFilter.GaussianBlur(28))).astype(float) / 255
    return 1 - (1 - f) * m

for args in [(-10, 40, 35, 70, 0.08), (100, 145, 20, 50, 0.18),
             (-100, -60, 25, 50, 0.25), (35, 90, 5, 35, 0.30)]:
    factor *= region(*args)
y *= factor * 0.55
B = 48  # close the left/right seam like prep.py
for i in range(B):
    t = (i + 1) / (B + 1)
    m = (y[:, -1 - i] + y[:, i]) / 2
    y[:, -1 - i] = y[:, -1 - i] * t + m * (1 - t)
    y[:, i] = y[:, i] * t + m * (1 - t)
bone = np.array([0.94, 0.92, 0.86])
Image.fromarray((np.clip(y[..., None] * bone, 0, 1) * 255).astype(np.uint8)).save('lights.png')
print('lights.png energy', y.mean(), 'max', y.max())
