#!/usr/bin/env python3
"""The Ossuary's bank (Pat, Dec 26: "I want the Ossuary banking done right ... good enough to look proper on all parts together").
One height map of her whole body, rolled about the flight axis to POSES steps each way. What comes out is not pictures but the MAP: for every
pixel of the tilted ship, which pixel of the level ship it shows and how the light changes there. Every hull layer (bone, muscle, tissue, seams,
damage, cracked faces, glow) is drawn through the same map, so they cannot come apart, and it is always a whole art pixel copied.
Guns, sockets and cannon arms are solid: the map is flat under them and they slide with it (the "g" shifts).
usage: python3 tools/godot/ossuary_bank.py; $GODOT --headless --path godot -s ../tools/godot/ossuary_bank_mesh.gd
writes /tmp/ossuary_bank.json (pixel runs, for the mesh step) and godot/data/ossuary_bank.json (heights and shifts for hit points and shots)"""
import json, os, sys
import numpy as np, cv2
from PIL import Image
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'godot', 'art')
I = lambda k: np.asarray(Image.open(os.path.join(A, k + '.png')).convert('RGBA'))
POSES, STEP = 20, 1.0         # one degree a step: nothing on her moves more than about a pixel between two
LIGHT = 1.2                   # how hard the light moves across her: a solid thing turning, not a picture squeezed
PAD = 24                      # room at the sides for a horn that swings out
S = 8                         # sub-samples along a row
GUNS = {"TL": (43.9, 98.4), "BL": (43.9, 165.9), "TR": (206.0, 98.4), "BR": (206.0, 165.9)}
ARMS = {"AL": (56.8, 215.9), "AR": (191.9, 215.9)}
FACES = [(95.5, 129.0, 15.5, 21.0, 9.0), (157.4, 129.0, 15.5, 21.0, 9.0), (126.1, 128.4, 14.0, 23.0, 12.0)]
base = I('bio_sw_b4'); H, W = base.shape[:2]
solid = np.zeros((H, W), bool); solid |= base[..., 3] > 100
for k in ('bio_b4', 'bio_os_F'): solid |= I(k)[..., 3] > 100
every = solid.copy()
for k in ('bio_sw_dmg', 'bio_sw_os_B', 'bio_sw_osd_B', 'bio_b4_glow', 'bio_os_seam_11', 'bio_b4_AL', 'bio_b4_AR'): every |= I(k)[..., 3] > 0

def smooth(a, s): return cv2.GaussianBlur(a.astype('f4'), (0, 0), s)
def heights():
    m = (base[..., 3] > 100).astype('u1'); b = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))) > 0
    cx = 126.0; hw = np.zeros(H, 'f4')
    for y in range(H):
        q = np.nonzero(b[y])[0]; hw[y] = max(abs(q - cx)) if len(q) else 0
    hw = cv2.GaussianBlur(np.maximum(hw, 14)[:, None], (1, 61), 0)[:, 0]
    hw[:112] = hw[112]      # horns and engine pods stand on the shoulders: they roll with them, whole
    X = np.clip((np.arange(W)[None] - cx) / hw[:, None], -1.35, 1.35)
    z = (1 - np.abs(X) ** 2.3) * (hw[:, None] * 0.35 + 30.0)      # a broad back, falling away at the shoulders and never into a cliff
    lum = base[..., :3].mean(2).astype('f4'); z = z + smooth(np.clip((lum - smooth(lum, 9)) / 60, -1, 1), 1.8) * 1.6 * m      # plates stand a little proud
    z = smooth(z, 1.2); yy, xx = np.mgrid[0:H, 0:W]
    for x, y in list(GUNS.values()) + list(ARMS.values()):      # a mount is a flat ring: the gun on it is solid
        d = np.hypot(xx - x, yy - y); f = z[d < 16].mean(); w = np.clip((38 - d) / 12, 0, 1); w = w * w * (3 - 2 * w); z = z * (1 - w) + f * w
    for x, y, rx, ry, h in FACES:      # each mask is a head: it turns
        q = 1 - ((xx - x) / rx) ** 2 - ((yy - y) / ry) ** 2; z = z + h * np.sqrt(np.clip(q, 0, 1))
    return smooth(z, 0.9), cx
Z, CX = heights()      # for the light only
def deep(side):      # where she really is, from the paintings (ossuary_depth.py): one map for a turn to the right (L: her left flank shows), one for the left
    z = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ossuary_depth.npz'))[side].astype('f4') / 8
    lum = base[..., :3].mean(2).astype('f4'); z = z + smooth(np.clip((lum - smooth(lum, 9)) / 60, -1, 1), 1.8) * 1.6
    yy, xx = np.mgrid[0:H, 0:W]
    for x, y in GUNS.values():
        d = np.hypot(xx - x, yy - y); f = z[d < 16].mean(); w = np.clip((38 - d) / 12, 0, 1); w = w * w * (3 - 2 * w); z = z * (1 - w) + f * w
    for x, y, rx, ry, h in FACES: z = z + .3 * h * np.sqrt(np.clip(1 - ((xx - x) / rx) ** 2 - ((yy - y) / ry) ** 2, 0, 1))
    return smooth(z, 1.6)
PALE = smooth(np.max([(np.hypot((np.mgrid[0:H, 0:W][1] - x) / rx, (np.mgrid[0:H, 0:W][0] - y) / ry) < 1.1) for x, y, rx, ry, _ in FACES], 0), 1.5)
DEEP = {1: deep('L'), -1: deep('R')}
gy, gx = np.gradient(smooth(Z, 1.4)); N = np.dstack([-gx, -gy, np.ones_like(Z)]); N /= np.linalg.norm(N, axis=2, keepdims=True)
L = np.array([-.42, -.55, .72]); L /= np.linalg.norm(L); L0 = np.clip(N @ L, 0, 1)

def where(x, z, a):
    return (x - CX) * np.cos(a) + z * np.sin(a) + CX, -(x - CX) * np.sin(a) + z * np.cos(a)
def pose(deg):
    a = np.radians(deg); Zd = DEEP[1 if deg > 0 else -1]; P = W + 2 * PAD; src = np.full((H, P), -1, int); sh = np.ones((H, P), 'f4'); area = cv2.dilate(every.astype('u1'), np.ones((3, 3), 'u1')) > 0
    n2 = np.stack([N[..., 0] * np.cos(a) + N[..., 2] * np.sin(a), N[..., 1], -N[..., 0] * np.sin(a) + N[..., 2] * np.cos(a)], 2)
    light = smooth(np.clip(1 + LIGHT * (np.clip(n2 @ L, 0, 1) - L0), .6, 1.25), 1.0); light = light * (1 - PALE) + np.clip(light, .9, 1.06) * PALE      # porcelain stays white
    for y in range(H):
        u = (np.arange(W * S) + .5) / S; zz = np.interp(u - .5, np.arange(W), Zd[y]); ok = area[y][np.minimum(u.astype(int), W - 1)]
        X, D = where(u - .5, zz, a); who = np.full(P * S, -1.0)
        px = np.round((X + .5 + PAD) * S - .5).astype(int); o = np.argsort(D); o = o[ok[o] & (px[o] >= 0) & (px[o] < P * S)]
        who[px[o]] = u[o]
        have = np.nonzero(who >= 0)[0]
        if not len(have): continue
        full = np.interp(np.arange(P * S), have, who[have], left=-1, right=-1)      # stretched skin: no holes inside the outline
        gap = np.diff(have)
        for q in np.nonzero(gap > 2.5 * S)[0]: full[have[q] + 1:have[q + 1]] = -1    # a real gap between two parts stays a gap
        mid = full[S // 2::S]; g = mid >= 0; src[y, g] = np.clip(mid[g].astype(int), 0, W - 1); sh[y, g] = light[y, src[y, g]]
    return src, sh
def runs(src, sh):
    out = []
    for y in range(H):
        x = 0
        while x < W + 2 * PAD:
            if src[y, x] < 0: x += 1; continue
            x0 = x
            while x + 1 < W + 2 * PAD and src[y, x + 1] == src[y, x] + 1 and x + 1 - x0 < 24: x += 1
            out.append([x0 - PAD, y, x - x0 + 1, int(src[y, x0]), round(float(sh[y, x0]), 3), round(float(sh[y, x]), 3)]); x += 1
    return out
if __name__ == '__main__':
    D = {"poses": POSES, "deg": STEP, "cell": 6, "cx": CX, "zr": [[round(float(v), 1) for v in r] for r in DEEP[1][::6, ::6]], "zl": [[round(float(v), 1) for v in r] for r in DEEP[-1][::6, ::6]], "g": {}}
    mesh = {}
    for p in [q for q in range(-POSES, POSES + 1) if q]:
        d = p * STEP; a = np.radians(d); src, sh = pose(d); mesh[str(p)] = runs(src, sh); g = {}
        for k, (x, y) in {**GUNS, **ARMS}.items():
            z = float(DEEP[1 if p > 0 else -1][int(y), int(x)]); g[k] = [round(float(where(x, z, a)[0] - x), 2), round(float(1 + LIGHT * (L @ [np.sin(a), 0, np.cos(a)] - L[2])), 3)]
        D["g"][str(p)] = g; print(p, len(mesh[str(p)]), {k: v[0] for k, v in g.items()})
        if '--look' in sys.argv: np.save(f'/tmp/osb_{p}.npy', src); np.save(f'/tmp/osl_{p}.npy', sh)
    json.dump(mesh, open('/tmp/ossuary_bank.json', 'w')); json.dump(D, open(os.path.join(A, '..', 'data', 'ossuary_bank.json'), 'w'), separators=(',', ':'))
