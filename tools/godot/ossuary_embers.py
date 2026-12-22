#!/usr/bin/env python3
"""Ossuary sockets (Pat's note Dec 21 7:29 PM: more intense, with dripping embers; he picked this look at 7:45 PM).
Writes bio_os_molten_00..07, the churning molten pool in a socket whose gun is gone (26 px, a loop), and its manifest
rows. Own colours only: never pickup gold, never bullet pink. The drips are drawn in startOssuaryMid.gd.
  python3 tools/godot/ossuary_embers.py"""
import json, math, os
import numpy as np, cv2
from PIL import Image
A = os.path.join(os.path.dirname(__file__), "../../godot/art/")
N = 8
RAMP = np.array([[46, 10, 8], [96, 20, 10], [158, 38, 12], [216, 68, 18], [250, 112, 36], [255, 164, 84], [255, 214, 158]], float)
def ramp(h): return RAMP[np.clip((h * len(RAMP)).astype(int), 0, len(RAMP) - 1)]
rng = np.random.default_rng(2112)
def noise(h, w, s):
    n = rng.random((h // s + 3, w // s + 3)).astype(np.float32)
    return cv2.resize(n, (w + 2 * s, h + 2 * s), interpolation=cv2.INTER_CUBIC)[s:s + h, s:s + w]
def save(k, a, dims):
    Image.fromarray(a.astype(np.uint8), "RGBA").save(A + k + ".png")
    dims[k] = {"h": float(a.shape[0]), "px": 0.0, "py": 0.0, "w": float(a.shape[1])}
mf = A + "manifest.json"; dims = json.load(open(mf))
S = 26; c = (S - 1) / 2; y, x = np.mgrid[0:S, 0:S]; r = np.hypot(x - c, y - c) / c
n1, n2 = noise(S, S, 5), noise(S, S, 5)
for i in range(N):
    t = 2 * math.pi * i / N
    churn = 0.5 + 0.25 * np.sin(n1 * 11 + t) + 0.25 * np.sin(n2 * 11 - t + 1.7)
    heat = np.clip(1.02 - 0.95 * r ** 1.5 + 0.55 * (churn - 0.5) + 0.10 * (y - c) / c, 0, 0.99)
    o = np.zeros((S, S, 4)); o[..., :3] = ramp(heat); o[..., 3] = np.where(r + 0.22 * (n1 - 0.5) < 0.92, np.clip(heat * 5, 0.0, 1) * 255, 0)
    save("bio_os_molten_%02d" % i, o, dims)
# cooling (Pat, Dec 22 5:41 PM): five steps from molten to cinder, dark crust closing over it with the heat left in the cracks
COOL = np.array([[16, 11, 11], [34, 20, 18], [74, 24, 18], [150, 40, 18], [226, 92, 28], [255, 176, 84], [255, 236, 190]], float)
def cramp(v):
    v = np.clip(v, 0, 0.999) * 6; i = v.astype(int); f = (v - i)[..., None]; return COOL[i] * (1 - f) + COOL[i + 1] * f
cells, fine = np.abs(noise(S, S, 5) - 0.5) * 2, noise(S, S, 2)
for L in range(1, 6):
    k = L / 5.0
    for i in range(N):
        t = 2 * math.pi * i / N
        churn = 0.5 + 0.25 * np.sin(n1 * 11 + t) + 0.25 * np.sin(n2 * 11 - t + 1.7)
        heat = np.clip(1.02 - 0.95 * r ** 1.5 + 0.55 * (churn - 0.5) + 0.10 * (y - c) / c, 0, 0.99)
        crack = np.clip(1 - cells * (2.2 + 3.2 * k), 0, 1) * (0.9 + 0.1 * np.sin(t + n1 * 9))
        v = (1 - k) * heat * 0.92 + k * (0.10 + 0.14 * fine) + crack * (0.62 - 0.34 * k) * (0.45 + 0.55 * np.clip(1 - r, 0, 1)) * min(1, k * 2.5)
        o = np.zeros((S, S, 4)); o[..., :3] = cramp(v); o[..., 3] = np.where(r + 0.22 * (n1 - 0.5) < 0.92, 255, 0)
        save("bio_os_cool%d_%02d" % (L, i), o, dims)
json.dump(dims, open(mf, "w"), separators=(",", ":"), sort_keys=True)
