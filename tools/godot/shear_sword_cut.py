# ChatGPT's SHEAR T3 sword concept (branch chatgpt/shear-art-ab, docs/previews/2026-12-20/chatgpt-shear-t3-source.png)
# turned into a material strip the game samples into its own leaf silhouette (so the hit shape stays the drawn shape):
# trim to the blade, normalise each row to the blade's own width there (u -1..1 across, v 0 tip..1 base), keep its
# light as a stepped luminance (the game recolours it into SHEAR's ramp). Usage: shear_sword_cut.py SRC OUT
import sys
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(src).convert('RGBA')).astype(float) / 255.0
a = im[:, :, 3]
lum = (0.3 * im[:, :, 0] + 0.59 * im[:, :, 1] + 0.11 * im[:, :, 2]) * a
mask = a > 0.25
rows = np.where(mask.any(1))[0]
y0, y1 = rows.min(), rows.max()
W, H = 64, 256
mat = np.zeros((H, W))
for j in range(H):
    y = int(y0 + (y1 - y0) * j / (H - 1))
    xs = np.where(mask[y])[0]
    if len(xs) < 2:
        continue
    cx = (xs.min() + xs.max()) / 2.0
    hw = max(1.0, (xs.max() - xs.min()) / 2.0)
    for i in range(W):
        u = (i + 0.5) / W * 2.0 - 1.0
        x = int(round(cx + u * hw))
        x = min(max(x, 0), im.shape[1] - 1)
        mat[j, i] = lum[y, x]
mat = mat / max(1e-6, np.percentile(mat, 99.5))
mat = np.clip(mat, 0, 1)
# stepped: six bands, never a smooth ramp
mat = np.floor(mat * 6.0) / 6.0
Image.fromarray((mat * 255).astype(np.uint8), 'L').save(out)
print('material', out, mat.shape)
