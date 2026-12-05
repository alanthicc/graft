# Cut the pustule's four frames out of Pat's Gemini sheet (Dec 5: design 1 of three, "usuable?").
# Usage: python3 tools/art/s4/pustule_cut.py art/gen/s4_pustule_gemini.png art/pixel
# The sheet is four frames in a row on black: at rest, swollen, bursting, drained. Keys out the black, finds each
# frame's body, crops all four to one square around their own centres (bursting specks kept) and saves s4_pus0..3
# at 2x game size, adding them to manifest.json.
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd

src, out = sys.argv[1], sys.argv[2]
GS = 36                                   # game units across the whole frame (Dec 5 Pat: a little bigger)
A = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
Hh, Ww = A.shape[:2]
lum = A @ [0.3, 0.59, 0.11]
alpha = np.clip((lum - 16) / 22, 0, 1)
cols, cen, size = [], [], 0
for i in range(4):
    x0, x1 = i * Ww // 4, (i + 1) * Ww // 4
    m = alpha[:, x0:x1] > 0.5
    lab, n = nd.label(nd.binary_opening(m, iterations=2))
    big = 1 + np.argmax(nd.sum(np.ones_like(lab), lab, range(1, n + 1)))
    ys, xs = np.nonzero(lab == big)
    cen.append(((ys.min() + ys.max()) / 2, x0 + (xs.min() + xs.max()) / 2))
    size = max(size, ys.max() - ys.min(), xs.max() - xs.min())
S = int(size * 1.12) // 2 * 2
man = json.load(open(f'{out}/manifest.json'))
for i, (cy, cx) in enumerate(cen):
    y0, x0 = int(cy - S / 2), int(cx - S / 2)
    c = np.zeros((S, S, 3), np.float32); a = np.zeros((S, S), np.float32)
    ys, xs = slice(max(0, y0), min(Hh, y0 + S)), slice(max(0, x0), min(Ww, x0 + S))
    c[ys.start - y0:ys.stop - y0, xs.start - x0:xs.stop - x0] = A[ys, xs]
    a[ys.start - y0:ys.stop - y0, xs.start - x0:xs.stop - x0] = alpha[ys, xs]
    pm = np.dstack([c * a[..., None], a * 255])
    im = Image.fromarray(np.clip(pm, 0, 255).astype(np.uint8), 'RGBA').resize((GS * 2, GS * 2), Image.LANCZOS)
    q = np.asarray(im).astype(np.float32); aa = q[..., 3:4] / 255
    q[..., :3] = np.where(aa > 0.01, q[..., :3] / np.maximum(aa, 0.01), 0)
    q[..., 3] = np.where(q[..., 3] > 100, 255, 0)
    # Dec 5 Pat: "too bright ... since they are on the surface and we are flying above like we did with the tanks":
    # duller and darker, the ivory sunk toward the flesh's own dim red, so it reads as down on the ground
    l = (q[..., :3] @ [0.3, 0.59, 0.11])[..., None]
    q[..., :3] = q[..., :3] * 0.55 + l * 0.25
    q[..., :3] *= np.array([1.0, 0.76, 0.72])
    q[..., :3] *= 0.62
    Image.fromarray(np.clip(q, 0, 255).astype(np.uint8), 'RGBA').save(f'{out}/s4_pus{i}.png', optimize=True)
    man[f's4_pus{i}'] = {'w': GS, 'h': GS}
json.dump(man, open(f'{out}/manifest.json', 'w'), indent=1)
print('square', S, 'centres', [(round(y), round(x)) for y, x in cen])
