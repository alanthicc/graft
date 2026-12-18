# Diver v1 banks that turn (Pat's play note Dec 18: "more turn of the model in these banking frames. They look very
# flat compared to the old model and dont lean left or right nearly as much as the old ones did"). There is no model
# to re-render here, so this turns the neutral painted frame itself: the sprite gets a height field from its own
# shape (the spine and head stand high, the swept wings are thin), and each bank rolls it about the flight axis:
# x' = x cos(a) + z sin(a), so the spine slides toward the bank and the wings fore-shorten, with the shading turned
# by the same roll against the top-left light. Gaps the roll opens are the hull's side, in its own darkened edge.
#   python3 tools/godot/diver_bank.py [--preview out.png]   (reads tools/godot/src/bio_dv_k3_flat.png,
#   writes godot/art/bio_dv_k0..6.png; run tools/godot/make_looks.py after for the other looks)
import os, sys
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'godot', 'src', 'bio_dv_k3_flat.png')
OUT = os.path.join(ROOT, 'godot', 'art')
ANGLES = [-42, -28, -14, 0, 14, 28, 42]   # k0..k6, k3 level (the old bio_ff_k banks lean about this far)
PERSP = 0.28
ZMAX = 11.0                                # art pixels the spine stands above the wing roots
LIGHT = np.array([-0.55, -0.7, 0.62]); LIGHT = LIGHT / np.linalg.norm(LIGHT)

def dist_in(m, cap):
    d = np.zeros(m.shape, float); cur = m.copy()
    for k in range(1, cap + 1):
        d[cur] = k
        p = np.pad(cur, 1)
        cur = cur & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
        if not cur.any(): break
    return d

def blur(h, n):
    for _ in range(n):
        p = np.pad(h, 1, mode='edge')
        h = (p[:-2, :-2] + p[:-2, 1:-1] + p[:-2, 2:] + p[1:-1, :-2] + p[1:-1, 1:-1] + p[1:-1, 2:] + p[2:, :-2] + p[2:, 1:-1] + p[2:, 2:]) / 9.0
    return h

def bank(src, deg):
    H, W = src.shape[:2]
    m = src[..., 3] > 0
    d = dist_in(m, 14)
    z = blur(np.clip(d / 14.0, 0, 1) ** 0.8 * ZMAX, 2) * m
    gy, gx = np.gradient(blur(z, 1))
    n = np.dstack([-gx, -gy, np.ones_like(z)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    a = np.radians(deg)
    # shading: the same normals rolled by the bank, compared with the level frame, so k3 keeps its paint
    lam0 = np.clip((n * LIGHT).sum(2), 0, 1)
    nr = np.dstack([n[..., 0] * np.cos(a) + n[..., 2] * np.sin(a), n[..., 1], -n[..., 0] * np.sin(a) + n[..., 2] * np.cos(a)])
    lam = np.clip((nr * LIGHT).sum(2), 0, 1)
    sh = np.clip(1.0 + 1.1 * (lam - lam0), 0.55, 1.3)
    cx = (W - 1) / 2.0
    out = np.zeros_like(src); zb = np.full((H, W), -1e9); filled = np.zeros((H, W), bool)
    ys, xs = np.nonzero(m)
    # each source pixel lands where the roll puts it; splat a 2-wide span so stretched spots don't leave holes
    for y, x in zip(ys, xs):
        depth = -(x - cx) * np.sin(a) + z[y, x] * np.cos(a)
        # a little perspective: the wing rolling up toward you reads bigger than the one rolling away
        xx = ((x - cx) * np.cos(a) + z[y, x] * np.sin(a)) * (1.0 + PERSP * depth / 40.0) + cx
        for xi in (int(np.floor(xx)), int(np.floor(xx + 0.5))):
            if 0 <= xi < W and depth > zb[y, xi]:
                zb[y, xi] = depth
                c = src[y, x].astype(float)
                c[:3] = np.clip(c[:3] * sh[y, x], 0, 255)
                out[y, xi] = c; filled[y, xi] = True
    # the roll uncovers the hull's side: holes inside a row's span take a darkened copy of the nearest edge pixel
    for y in range(H):
        xs_ = np.nonzero(filled[y])[0]
        if len(xs_) < 2: continue
        for x in range(xs_.min(), xs_.max() + 1):
            if filled[y, x]: continue
            l = xs_[xs_ < x]; r = xs_[xs_ > x]
            if not len(l) or not len(r): continue
            if r.min() - l.max() > 4: continue   # a real gap between wing and body, not a hole
            near = l.max() if x - l.max() <= r.min() - x else r.min()
            c = out[y, near].astype(float); c[:3] *= 0.62
            out[y, x] = c
    return out.astype(np.uint8)

def main():
    src = np.array(Image.open(SRC).convert('RGBA'))
    frames = [bank(src, a) if a else src.copy() for a in ANGLES]
    pv = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    if pv:
        H, W = src.shape[:2]
        z = 3
        sheet = Image.new('RGBA', (W * z * 7, H * z), (18, 16, 26, 255))
        for i, f in enumerate(frames):
            sheet.alpha_composite(Image.fromarray(f).resize((W * z, H * z), Image.NEAREST), (i * W * z, 0))
        sheet.save(pv)
        return frames
    for i, f in enumerate(frames): Image.fromarray(f, 'RGBA').save(os.path.join(OUT, 'bio_dv_k%d.png' % i))
    return frames

if __name__ == '__main__': main()
