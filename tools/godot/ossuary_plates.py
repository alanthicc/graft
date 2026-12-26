#!/usr/bin/env python3
"""The Ossuary's armour coming off (Pat, Dec 26: "Armor battle damage pops off in an unimpressive manner"). Until now the two great chest
plates never came off at all: the hull picture was swapped in one frame. This cuts the plates out of her own painted art, cracks each great
one in two along a jagged line, and turns every piece over in 3D as it falls: the painted face, a raw dark back, and an edge you can see.
Out: art/bio_os_ch_<piece>.png, a strip of N square frames each, and their sizes in the manifest. Then run make_looks.py.
    python3 tools/godot/ossuary_plates.py"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); A = os.path.join(R, "godot", "art"); N = 24
L = lambda k: np.asarray(Image.open(os.path.join(A, k + ".png")).convert("RGBA")).astype(float)
b, d = L("bio_sw_b4"), L("bio_sw_dmg")
lum = b[..., :3].mean(-1); sat = b[..., :3].max(-1) - b[..., :3].min(-1)
H, W = lum.shape; yy, xx = np.mgrid[:H, :W]
m = (np.abs(b - d).max(-1) > 40) & (lum > 78) & (sat < 60) & (yy > 168) & (yy < 280)
m = nd.binary_closing(m, iterations=2)
lab, n = nd.label(m); size = nd.sum(m, lab, range(1, n + 1))
halves = {}
for s, side in (("L", xx < 126), ("R", xx >= 126)):
    best = max(range(1, n + 1), key=lambda i: (size[i - 1] if side[lab == i].mean() > 0.5 else 0))
    g = (lab == best) & side
    halves[s] = nd.binary_dilation(g, iterations=1) & (b[..., 3] > 0) & side      # its dark painted outline goes with it
pieces = {}
rng = np.random.default_rng(26)
for s, g in halves.items():
    ys, xs = np.where(g); x0, x1 = xs.min(), xs.max(); mid = ys.min() + 0.46 * (ys.max() - ys.min())
    jag = np.interp(np.arange(W), np.linspace(x0, x1, 7), mid + rng.uniform(-9, 9, 7) + np.linspace(-7, 7, 7) * (1 if s == "L" else -1))
    pieces[s + "a"] = (b, g & (yy < jag[None, :])); pieces[s + "b"] = (b, g & (yy >= jag[None, :]))
for k in ("p0", "p1"):
    p = L("bio_osd_" + k)
    for s, side in (("L", xx < 126), ("R", xx >= 126)): pieces[k + s] = (p, (p[..., 3] > 100) & side)

def turn(img, mask, name, k):
    ys, xs = np.where(mask); cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    S = int(np.ceil(np.hypot(np.ptp(xs) + 1, np.ptp(ys) + 1))) + 6; S += S % 2
    r = np.random.default_rng(k + 5); ax = np.array([r.uniform(0.5, 1), r.uniform(-0.6, 0.6), 0.55 * r.choice([-1, 1])]); ax /= np.linalg.norm(ax)
    out = np.zeros((S, S * N, 4), np.uint8); depth = 5
    light = np.array([-0.45, -0.75, 0.6]); light /= np.linalg.norm(light)
    j, i = np.mgrid[:S, :S]; j = j - (S - 1) / 2; i = i - (S - 1) / 2
    for f in range(N):
        t = 2 * np.pi * f / N; K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])
        M = np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
        nz = M[:, 2]; front = nz[2] > 0
        det = M[0, 0] * M[1, 1] - M[0, 1] * M[1, 0]
        if abs(det) < 0.09: det = 0.09 * (1 if det >= 0 else -1)
        lit = 0.55 + 0.6 * max(0.0, float((nz if front else -nz) @ light))
        fr = np.zeros((S, S, 4))
        order = range(depth) if front else range(depth - 1, -1, -1)      # slices, far to near
        for q, z in enumerate(order):
            zc = z - (depth - 1) / 2; u = i - M[0, 2] * zc; v = j - M[1, 2] * zc
            X = (M[1, 1] * u - M[0, 1] * v) / det; Y = (-M[1, 0] * u + M[0, 0] * v) / det
            xi = np.round(X + cx).astype(int); yi = np.round(Y + cy).astype(int)
            ok = (xi >= 0) & (xi < W) & (yi >= 0) & (yi < H); hit = np.zeros((S, S), bool); hit[ok] = mask[yi[ok], xi[ok]]
            if q == depth - 1:
                c = img[np.clip(yi, 0, H - 1), np.clip(xi, 0, W - 1), :3]
                if front: c = np.clip(c * (lit + 0.18), 0, 236)
                else:
                    g = c.mean(-1, keepdims=True); c = (g * np.array([0.40, 0.27, 0.23]) + np.array([12, 5, 5])) * (0.7 + 0.5 * lit)      # the raw side that was against the flesh
            else: c = np.broadcast_to(np.array([92, 78, 68.]) * (0.45 + 0.13 * q) * (0.7 + 0.4 * lit), (S, S, 3))
            fr[hit, :3] = c[hit]; fr[hit, 3] = 255
        out[:, f * S:(f + 1) * S] = fr.astype(np.uint8)
    Image.fromarray(out).save(os.path.join(A, name + ".png"))
    return S, cx, cy
man = os.path.join(A, "manifest.json"); raw = open(man).read(); Mf = json.loads(raw); D = Mf.get("sprites", Mf); at = {}
for k, (name, (img, mask)) in enumerate(pieces.items()):
    S, cx, cy = turn(img, mask, "bio_os_ch_" + name, k)
    D["bio_os_ch_" + name] = {"h": float(S), "px": 0.0, "py": 0.0, "w": float(S * N)}
    print('"%s": [%.1f, %.1f, %d],' % (name, cx, cy, S), int(mask.sum()), "px")
json.dump(Mf, open(man, "w"), **({"indent": 2} if '\n  "' in raw else dict(separators=(",", ":"))))
