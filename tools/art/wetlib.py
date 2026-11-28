"""Wet bio-ship pixel art: every shape is a height field, so parts melt into each other.

Shapes are added to material layers (glossy shell, slick flesh, ribbed metal). render() takes the highest
layer at each pixel, works out normals from the combined height, and shades each material with its own ramp,
gloss and texture, plus crevice shadow, wet glints and an outline. 2 pixels per game unit.
"""
import numpy as np
from PIL import Image
PXS = 2
BAYER = np.array([[0.125, 0.625], [0.875, 0.375]])
def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)] + [255], np.uint8)
SHELL = [hexc(c) for c in ('07050b', '140d1a', '231629', '35223d', '4b3657', '6c5880', 'a596b8')]
FLESH = [hexc(c) for c in ('10030c', '260820', '420f34', '641a4c', '8c2862', 'b8447e', 'e078a6')]
METAL = [hexc(c) for c in ('07080d', '12151e', '1f2431', '333a4b', '4e586e', '7c879e', 'c3ccdc')]
VIOLET = [hexc(c) for c in ('2a0848', '5c1a9e', '9440e6', 'c690ff', 'f4e6ff')]
EYE = [hexc(c) for c in ('5a0a2a', 'b8124a', 'ff3d7a', 'ff9cc0', 'fff0f6')]
SPEC = {'shell': hexc('e6dcf2'), 'flesh': hexc('ffd0e6'), 'metal': hexc('eef2fa')}
OUT = hexc('050207')
RAMP = {'shell': SHELL, 'flesh': FLESH, 'metal': METAL}
GLOSS = {'shell': 0.955, 'flesh': 0.968, 'metal': 0.95}
def blur(a, n=1):
    for _ in range(n): a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
    return a
def erode(m): return m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
def dilate(m): return m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
def bez(p0, p1, p2, n=14):
    t = np.linspace(0, 1, n)[:, None]; p0, p1, p2 = map(np.array, (p0, p1, p2))
    return list(map(tuple, (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2))
def mir(pts): return [(-x, y) for (x, y) in pts]

class Scene:
    def __init__(s, x0, y0, x1, y1, seed=1):
        s.x0, s.y0 = x0, y0
        s.W, s.H = int((x1 - x0) * PXS), int((y1 - y0) * PXS)
        ys, xs = np.mgrid[0:s.H, 0:s.W]
        s.X = x0 + (xs + 0.5) / PXS; s.Y = y0 + (ys + 0.5) / PXS
        s.bay = BAYER[ys % 2, xs % 2]
        s.layers = {}      # name -> (height, material)
        s.along = {}       # name -> coordinate along a tube, for metal ribs
        s.rng = np.random.default_rng(seed)
        s.img = np.zeros((s.H, s.W, 4), np.uint8); s.glow = np.zeros((s.H, s.W, 4), np.uint8)
        s.after = []
        s.rib_col, s.rib_col0 = FLESH[1], FLESH[0]
    def layer(s, name, mat):
        if name not in s.layers: s.layers[name] = [np.zeros((s.H, s.W)), mat]; s.along[name] = np.zeros((s.H, s.W))
        return s.layers[name]
    # ---- shapes ----
    def blob(s, name, cx, cy, rx, ry, h=2.4, rot=0.0, mat='flesh', k=0.35):
        L = s.layer(name, mat)
        c, sn = np.cos(rot), np.sin(rot); dx, dy = s.X - cx, s.Y - cy
        u, v = (dx * c + dy * sn) / rx, (-dx * sn + dy * c) / ry
        hh = np.sqrt(np.clip(1 - u * u - v * v, 0, None)) * h
        # smooth union so blobs melt together like flesh
        L[0] = k * np.log(np.exp(L[0] / k) + np.exp(hh / k) - 1 + 1e-9) if k else np.maximum(L[0], hh)
        L[0] = np.maximum(L[0], 0)
    def tube(s, name, pts, r0, r1=None, h=1.0, mat='shell', lift=0.0, flat=1.0):
        """a tapering rounded tube along a polyline; flat < 1 squashes it into a plate"""
        L = s.layer(name, mat); r1 = r0 if r1 is None else r1
        seg = np.hypot(np.diff([p[0] for p in pts]), np.diff([p[1] for p in pts])); tot = seg.sum() or 1
        acc = 0.0
        for (ax, ay), (bx, by), sl in zip(pts, pts[1:], seg):
            vx, vy = bx - ax, by - ay; L2 = vx * vx + vy * vy or 1e-9
            t = np.clip(((s.X - ax) * vx + (s.Y - ay) * vy) / L2, 0, 1)
            d = np.hypot(s.X - ax - t * vx, s.Y - ay - t * vy)
            g = (acc + t * sl) / tot; r = r0 + (r1 - r0) * g
            hh = np.where(d < r, np.sqrt(np.clip(r * r - d * d, 0, None)) * h * flat + lift, 0)
            win = hh > L[0]
            L[0] = np.where(win, hh, L[0]); s.along[name] = np.where(win, acc + t * sl, s.along[name])
            acc += sl
    def bumps(s, name, n, r=0.9, h=0.25, mask=None):
        L = s.layer(name, 'flesh'); m = L[0] > 0.3 if mask is None else mask
        ys, xs = np.nonzero(m)
        if not len(ys): return
        for i in s.rng.choice(len(ys), n):
            cx, cy = s.X[ys[i], xs[i]], s.Y[ys[i], xs[i]]
            d = np.hypot(s.X - cx, s.Y - cy) / r
            L[0] += np.where(d < 1, (1 - d * d) * h, 0) * (L[0] > 0)
    def carve(s, name, mask, depth):
        L = s.layers[name]; L[0] = np.where(mask & (L[0] > 0), np.maximum(L[0] - depth, 0.05), L[0])
    def ell(s, cx, cy, rx, ry, rot=0.0):
        c, sn = np.cos(rot), np.sin(rot); dx, dy = s.X - cx, s.Y - cy
        return ((dx * c + dy * sn) / rx) ** 2 + ((-dx * sn + dy * c) / ry) ** 2 <= 1
    # ---- things painted after shading ----
    def vent(s, cx, cy, rx, ry, rot=0.0, ribs=4, ramp=VIOLET):
        s.after.append(('vent', cx, cy, rx, ry, rot, ribs, ramp))
    def eye(s, cx, cy, r, ramp=EYE):
        s.after.append(('eye', cx, cy, r, ramp))
    # ---- render ----
    def render(s, light=(-0.5, -0.75, 0.6), order=None, ramps=None, vent_ramp=None):
        R_ = dict(RAMP, **(ramps or {}))
        names = order or list(s.layers)
        Hs = np.stack([s.layers[n][0] for n in names]); top = Hs.argmax(0); H = Hs.max(0)
        solid = H > 0.02
        Hb = blur(H, 1)
        gy, gx = np.gradient(Hb * PXS * 0.5)
        n = np.dstack([-gx, -gy, np.ones_like(H) * 0.55]); n /= np.linalg.norm(n, axis=2, keepdims=True)
        Lv = np.array(light, float); Lv /= np.linalg.norm(Lv)
        Hv = Lv + np.array([0, 0, 1.0]); Hv /= np.linalg.norm(Hv)
        diff = np.clip(n @ Lv, 0, 1); spec = n @ Hv
        ao = np.clip((blur(H, 6) - H) * 0.55, 0, 0.6)          # crevices between parts sink into shadow
        # seams where one layer stands over another
        seam = np.zeros_like(solid)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            seam |= (np.roll(top, dy, 0) != top) & (np.roll(H, dy, 0) > H + 0.35) & solid
        for i, nm in enumerate(names):
            mat = s.layers[nm][1]; m = solid & (top == i); ramp = R_[mat]
            d = diff * {'flesh': 0.8, 'shell': 1.05, 'metal': 0.8}[mat] - ao * (0.3 if mat == 'flesh' else 1) + (0.07 if mat == 'flesh' else 0)
            if mat == 'shell':   # cracked leathery chitin: darker cell edges
                d = d * 0.88 - s.crackle() * 0.3
            if mat == 'metal':   # ribbed: bands along the tube
                rib = (np.sin(s.along[nm] * 2.6) > 0.35); d = np.where(rib, d * 0.55, d + 0.08)
            idx = np.clip(np.floor(np.clip(d, 0, 1) * (len(ramp) - 1) + 0.5 + (s.bay - 0.5) * 0.6), 0, len(ramp) - 1).astype(int)
            s.img[m] = np.stack(ramp)[idx[m]]
            g = m & (spec > GLOSS[mat]) & (ao < (0.3 if mat == 'flesh' else 0.15))
            s.img[g] = SPEC[mat]
            s.img[m & (spec > GLOSS[mat] - 0.022) & ~g & (ao < 0.2)] = ramp[-2 if mat == 'flesh' else -1]
        s.img[seam] = OUT
        edge = solid & ~erode(solid)
        s.img[edge & (diff < 0.45)] = OUT
        s.solid = solid
        for a in s.after:
            if a[0] == 'vent': s._vent(*a[1:-1], vent_ramp or a[-1])
            else: s._eye(*a[1:])
        o = dilate(s.solid) & ~s.solid; s.img[o] = OUT; s.solid |= o
        return s
    def crackle(s):
        if hasattr(s, '_crk'): return s._crk
        pts = np.stack([s.rng.uniform(s.X.min(), s.X.max(), 260), s.rng.uniform(s.Y.min(), s.Y.max(), 260)], 1)
        d = np.sort(np.stack([np.hypot(s.X - x, s.Y - y) for x, y in pts]), 0)
        s._crk = ((d[1] - d[0]) < 0.32).astype(float); return s._crk
    def _vent(s, cx, cy, rx, ry, rot, ribs, ramp):
        c, sn = np.cos(rot), np.sin(rot); dx, dy = s.X - cx, s.Y - cy
        u, v = (dx * c + dy * sn) / rx, (-dx * sn + dy * c) / ry
        r = np.sqrt(u * u + v * v); m = r <= 1
        idx = np.clip(np.floor((1 - r) * len(ramp) * 1.15 + s.bay - 0.3), 0, len(ramp) - 1).astype(int)
        s.img[m] = np.stack(ramp)[idx[m]]
        ribm = m & (np.abs(np.sin(u * np.pi * ribs / 2 + 0.3)) < 0.28) & (r > 0.25)
        s.img[ribm] = s.rib_col
        s.img[m & ~erode(m)] = s.rib_col0
        g = r <= 1.8; gi = np.clip(np.floor((1 - r / 1.8) * 3 + s.bay), 0, 3).astype(int)
        s.glow[g, :3] = ramp[2][:3]; s.glow[g, 3] = np.maximum(s.glow[g, 3], np.array([0, 90, 170, 255], np.uint8)[gi[g]])
        s.solid |= m
    def _eye(s, cx, cy, r, ramp):
        d = np.hypot(s.X - cx, s.Y - cy) / r; m = d <= 1
        s.img[dilate(m) & ~m & s.solid] = OUT
        idx = np.clip(np.floor((1 - d) * len(ramp) + s.bay - 0.2), 0, len(ramp) - 1).astype(int)
        s.img[m] = np.stack(ramp)[idx[m]]
        s.img[m & (np.hypot(s.X - cx + r * 0.35, s.Y - cy + r * 0.35) < r * 0.3)] = ramp[-1]
        g = d <= 2.0; gi = np.clip(np.floor((1 - d / 2.0) * 3 + s.bay), 0, 3).astype(int)
        s.glow[g, :3] = ramp[2][:3]; s.glow[g, 3] = np.maximum(s.glow[g, 3], np.array([0, 90, 170, 255], np.uint8)[gi[g]])
        s.solid |= m
    def save(s, path, glow_path=None):
        Image.fromarray(s.img, 'RGBA').save(path)
        if glow_path is not None and s.glow[..., 3].any(): Image.fromarray(s.glow, 'RGBA').save(glow_path)

ORANGE = [hexc(c) for c in ('5a1404', 'b8360a', 'ff7a1e', 'ffc070', 'fff4e0')]
HOTFLESH = [hexc(c) for c in ('1a0404', '3e0a08', '6a1410', '9a2414', 'c84a1e', 'ec8238', 'ffc078')]
BONE = [hexc(c) for c in ('1a1820', '34323e', '54525e', '7a7884', 'a4a2ac', 'cccad2', 'f0eef4')]
def ring(cx, cy, r, a0=0, a1=2 * np.pi, n=40):
    t = np.linspace(a0, a1, n); return [(cx + r * np.cos(a), cy + r * np.sin(a)) for a in t]
