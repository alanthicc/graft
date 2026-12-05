# crisp(): shrink pixel art keeping its ink lines (used for the Pike's jet; see pike.py)
import sys, numpy as np
from PIL import Image
sys.path.insert(0,'/home/claude/graft/tools/art/spire/gemini'); from clean import shrink
def crisp(a, k, ink_t=0.3, ink_l=40):
    """downsample pixel art keeping its ink lines: a target pixel with enough dark ink under it becomes ink, the
    rest is the average of the non-ink pixels under it snapped to the picture's palette"""
    H, W = a.shape[:2]; h, w = round(H * k), round(W * k)
    f = a.astype(float); op = f[..., 3] > 0; lum = f[..., :3].mean(-1); ink = op & (lum < ink_l)
    out = np.zeros((h, w, 4), np.uint8)
    pal = np.unique(a[op & ~ink][:, :3].astype(int) // 4 * 4, axis=0)
    for y in range(h):
        y0, y1 = y / k, (y + 1) / k
        for x in range(w):
            x0, x1 = x / k, (x + 1) / k
            ys = slice(int(y0), max(int(y0) + 1, int(np.ceil(y1)))); xs = slice(int(x0), max(int(x0) + 1, int(np.ceil(x1))))
            o = op[ys, xs]
            if o.mean() < 0.5: continue
            i = ink[ys, xs]
            if i.sum() >= ink_t * o.sum(): out[y, x] = (14, 18, 26, 255); continue
            m = o & ~i; c = f[ys, xs][m][:, :3].mean(0)
            out[y, x, :3] = pal[((pal - c) ** 2).sum(1).argmin()]; out[y, x, 3] = 255
    op2 = out[..., 3] > 0; p = np.pad(op2, 1); ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~op2
    out[ring] = (14, 18, 26, 255)
    return out
