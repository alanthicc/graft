"""Bank frames that really turn (Pat, Dec 22 11:09 AM: "Do they need better ones? How do we achieve that?"). The level
frame's own pixels are laid over a rounded body with raised plates and rolled about the flight axis: the far side
drops out of sight, the near side swings up and shows its flank, light moves across. The paint and palette stay ours.
usage: python3 tools/godot/roll_bank.py KEY OUTDIR [--deg 38] [--depth .62] [--low N]   (reads godot/art/KEY_k3.png)"""
import os, sys
import numpy as np, cv2
from PIL import Image
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'godot', 'art'); av = sys.argv
opt = lambda k, d: float(av[av.index(k) + 1]) if k in av else d
key, out = av[1], av[2]; RELIEF = opt('--relief', 1.0); DEG, DEPTH, OPEN = opt('--deg', 38), opt('--depth', .62), int(opt('--low', 9)); S = 4
src = np.asarray(Image.open(os.path.join(A, key + '_k3.png')).convert('RGBA')).astype(np.float32); H, W = src.shape[:2]
m = src[..., 3] > 100
body = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (OPEN, OPEN))) > 0
ys, xs = np.nonzero(m); cx = (xs.min() + xs.max()) / 2
hw = np.zeros(H, np.float32)                                    # half width of the rounded body, row by row
for y in range(H):
    q = np.nonzero(body[y])[0]; hw[y] = max(abs(q - cx)) + .5 if len(q) else 0
hw = cv2.GaussianBlur(hw[:, None], (1, 25), 0)[:, 0]; R = hw.max()
xx, yy = np.meshgrid(np.arange(W), np.arange(H)); X = (xx - cx) / np.maximum(hw[:, None], 1)
z = np.sqrt(np.clip(1 - X * X, 0, 1)) * (hw[:, None] * .55 + R * .45) * DEPTH
# one smooth body: neighbouring rows must turn alike, or plate tips fray into hairs (Pat, Dec 22 11:52 AM)
bf = body.astype(np.float32); bz = lambda q, sg: cv2.GaussianBlur((q * bf).astype(np.float32), (0, 0), sg) / np.maximum(cv2.GaussianBlur(bf, (0, 0), sg), 1e-4)
z = bz(z, 5.0)
# raised plates, only well inside the outline and soft, so an edge never tears
lum = src[..., :3].mean(2); rel = cv2.GaussianBlur(np.clip((lum - cv2.GaussianBlur(lum, (0, 0), 6)) / 60, -1, 1), (0, 0), 1.4)
inside = np.clip((cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 3) - 2) / 5, 0, 1); z += (rel * RELIEF + 3.0 * np.exp(-(X * 4) ** 2)) * inside
# guns, legs and horns are rigid: each keeps the height of the spot it is mounted on, so it never leaves its mount
thin = (m & ~body).astype(np.uint8); nl, lab, st, _ = cv2.connectedComponentsWithStats(thin, connectivity=8); far = bz(z, 7.0)
for q in range(1, nl):
    w = lab == q; near = (cv2.dilate(w.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0) & body
    z[w] = z[near].mean() if near.any() else far[w].mean()
z = np.where(m, z, 0); z = cv2.GaussianBlur((z * m).astype(np.float32), (0, 0), 1.0) / np.maximum(cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.0), 1e-4)
z *= m
def up(a, i): return cv2.resize(a, (W * S, H * S), interpolation=i)
mb = np.maximum(cv2.GaussianBlur(m.astype(np.float32), (0, 0), .8), .05); Z = up(cv2.GaussianBlur(z.astype(np.float32), (0, 0), .8) / mb, cv2.INTER_LINEAR); C = up(src[..., :3], cv2.INTER_NEAREST); M = up(m.astype(np.uint8), cv2.INTER_NEAREST) > 0
gy, gx = np.gradient(cv2.GaussianBlur(Z, (0, 0), S * .9)); n = np.dstack([-gx, -gy, np.full_like(Z, 1 / S)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
L = np.array([-.42, -.55, .72]); L /= np.linalg.norm(L); l0 = np.clip((n * L).sum(2), 0, 1); YY, XX = np.nonzero(M); pal = src[m][:, :3]
os.makedirs(out, exist_ok=True)
for i, f in enumerate((-1, -.66, -.33, 0, .33, .66, 1)):
    if f == 0: Image.fromarray(src.astype(np.uint8)).save(f'{out}/{key}_k{i}.png'); continue
    a = np.radians(DEG * f); ca, sa = np.cos(a), np.sin(a)
    x3 = (XX / S - cx); z3 = Z[YY, XX] - R * DEPTH * .35
    X2 = x3 * ca + z3 * sa; D = -x3 * sa + z3 * ca; X2 = X2 * (1 + D / 420) + cx
    nr = n[YY, XX]; n2 = np.stack([nr[:, 0] * ca + nr[:, 2] * sa, nr[:, 1], -nr[:, 0] * sa + nr[:, 2] * ca], 1)
    sh = np.clip(1 + .75 * (np.clip(n2 @ L, 0, 1) - l0[YY, XX]), .62, 1.22); sh *= np.where(n2[:, 2] < .12, .7, 1)
    P = W + 24; buf = np.zeros((H * S, P * S, 3), np.float32); zb = np.full((H * S, P * S), -1e9, np.float32); order = np.argsort(D)
    col = C[YY, XX] * sh[:, None]; px = np.round((X2 + 12) * S).astype(int)
    for dx in (1, 0): 
        q = np.clip(px + dx, 0, P * S - 1)[order]; r = YY[order]; ok = D[order] > zb[r, q] - 1e8
        buf[r, q] = col[order]; zb[r, q] = D[order]
    cov = zb > -1e8; cov = cv2.morphologyEx(cov.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 5), np.uint8)) > 0
    hole = cov & (zb < -1e8); buf[hole] = cv2.blur(buf, (5, 1))[hole] * .7   # torn seams fill dark, like a crease
    c4 = cov.reshape(H, S, P, S).mean((1, 3)); sm = (buf * cov[..., None]).reshape(H, S, P, S, 3).mean((1, 3)) / np.maximum(c4, .01)[..., None]
    mid = buf[S // 2::S, S // 2::S]; okm = cov[S // 2::S, S // 2::S]; rgb = np.where(okm[..., None], mid * .65 + sm * .35, sm)
    al = c4 >= .5
    ap = np.pad(al, 1); u_, d_, l_, r_ = ap[:-2, 1:-1], ap[2:, 1:-1], ap[1:-1, :-2], ap[1:-1, 2:]
    solid = (al & (c4 >= .5)).astype(np.float32); al = (al & ~(~u_ & ~d_ & (l_ ^ r_))) | (~al & u_ & d_ & (l_ | r_))      # no single-pixel hairs or nicks along the edge
    new = al & (solid < .5); nb = cv2.blur(solid, (3, 3)); av_ = cv2.blur((rgb * solid[..., None]).astype(np.float32), (3, 3)) / np.maximum(nb, .01)[..., None]; rgb[new] = av_[new]
    k, lb, stt, _ = cv2.connectedComponentsWithStats(al.astype(np.uint8), connectivity=8)          # no stray specks
    for q in range(1, k):
        if stt[q, 4] < 8: al[lb == q] = False
    edge = al & ~(cv2.erode(al.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0); rgb[edge] = np.minimum(rgb[edge], rgb[edge] * .55 + 8)
    o = np.dstack([np.clip(rgb, 0, 255), al * 255.]).astype(np.uint8); Image.fromarray(o).save(f'{out}/{key}_k{i}.png')
