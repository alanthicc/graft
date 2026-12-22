"""The bullets of the written patterns (Pat, Dec 22 9:25 AM: "I dont think we are being creative enough with bullet
calligraphy"). Pink is ink: a petal (the full weight of the brush), a drop (its middle) and a bead (its lift). Red is
the blade: a long straight sliver. 16 headings, 2 frames, in the bullet sheet's own ramps, one art pixel = two texels.
usage: python3 tools/godot/ink_bullets.py"""
import json, os
import numpy as np
from PIL import Image
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'godot', 'art'); S = 8
PINK = [(58, 10, 34), (168, 62, 120), (232, 138, 182), (255, 196, 222), (255, 242, 248)]
RED = [(34, 0, 6), (146, 12, 28), (216, 32, 48), (255, 104, 108), (255, 236, 232)]
def width(kind, u):                                   # half width along the body, tail -1 .. nose 1
    if kind == 'petal': return np.where(np.abs(u) < 1, np.sin(np.pi * np.clip((u + 1) / 2, 0, 1) ** .82) ** .9, 0)
    if kind == 'drop': return np.where(np.abs(u) < 1, np.where(u > .35, np.sqrt(np.clip(1 - ((u - .35) / .65) ** 2, 0, 1)), np.clip((u + 1) / 1.35, 0, 1) ** 1.25), 0)
    if kind == 'bead': return np.sqrt(np.clip(1 - u * u, 0, 1))
    return np.where(np.abs(u) < 1, np.clip((1 - np.abs(u)) * 3.0, 0, 1), 0)
KIND = {'petal': (11.0, 5.2, PINK, 16), 'drop': (7.5, 3.4, PINK, 16), 'bead': (2.6, 2.6, PINK, 1), 'blade': (14.0, 2.1, RED, 16)}
man = json.load(open(os.path.join(A, 'manifest.json')))
for kind, (L, Wd, C, dirs) in KIND.items():
    n = int(2 * np.ceil(L + 2) + 1); c = n / 2
    yy, xx = (np.mgrid[0:n * S, 0:n * S] + .5) / S
    for d in range(dirs):
        a = d * 2 * np.pi / 16; ca, sa = np.cos(a), np.sin(a); x, y = xx - c, yy - c
        u = (x * ca + y * sa) / L; v = (-x * sa + y * ca) / Wd; w = width(kind, u)
        ins = (np.abs(v) <= w) & (w > .02)
        q = np.where(ins, v / np.maximum(w, .05), 0)
        nx, ny = -sa * q, ca * q                      # the side it leans to; light from the upper left, as the sheet
        lit = -(nx * .55 + ny * .83)
        cov = ins.reshape(n, S, n, S).mean((1, 3)); g = lambda z: np.where(cov > 0, (z * ins).reshape(n, S, n, S).mean((1, 3)) / np.maximum(cov, 1e-6), 0)
        body = cov >= .42; lm, um, qm = g(lit), g(u), g(np.abs(q))
        for f in range(3):                             # 2: the pulse passing through
            sh = np.full((n, n), 2); sh[lm > .28] = 3; sh[lm < -.38] = 1
            if kind == 'petal':
                sh[(qm < .30) & (um > -.55) & (um < .62)] = 3; sh[(qm < .24) & (um > -.10 + .14 * f) & (um < .50 + .1 * f)] = 4
                sh[(qm < .20) & (um < -.35)] = 1       # the vein at its root
            elif kind == 'drop': sh[(qm < .42) & (um > .05 + .12 * f) & (um < .72)] = 4
            elif kind == 'bead': sh[(qm < .5) & (lm > -.2)] = 4 if f else 3
            else: sh[(np.abs(um) < .82)] = np.where(lm > 0, 3, 2)[(np.abs(um) < .82)]; sh[(qm < .5) & (np.abs(um) < .42 + .16 * f)] = 4
            if f == 2: sh = np.minimum(sh + 1, 4); sh[(qm < .62) & (np.abs(um) < .72)] = 4
            im = np.zeros((n, n, 4), np.uint8)
            p = np.pad(body, 1); rim = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~body
            im[rim] = (*C[0], 255)
            for i in range(1, 5): im[body & (sh == i)] = (*C[i], 255)
            k = f'pb_{kind}{d}_{f}' if dirs > 1 else f'pb_{kind}_{f}'
            Image.fromarray(im).resize((n * 2, n * 2), 0).save(os.path.join(A, k + '.png')); man[k] = {'h': float(n), 'w': float(n)}
json.dump(man, open(os.path.join(A, 'manifest.json'), 'w'), sort_keys=True, separators=(',', ':'))
