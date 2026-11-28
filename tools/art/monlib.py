"""Shared helpers for drawing GRAFT's flesh-and-metal monsters as pixel art, 2 pixels per game unit.

Flesh is modelled as metaballs: a field of soft ellipses whose surface is lit from the upper left, banded into a
short colour ramp with a 2x2 ordered dither between bands. Metal is drawn as flat polygons with bevelled edges and
rivets. Every sprite is built on a grid centred on the game origin, so parts can be placed and hinged in the game.
"""
import numpy as np
from PIL import Image, ImageDraw

PXS = 2
BAYER = np.array([[0.125, 0.625], [0.875, 0.375]])
def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)] + [255], np.uint8)

FLESH = [hexc(c) for c in ('170610', '2e0c1a', '4d1424', '74202f', 'a0343c', 'cc5a52', 'f0937c')]
WET = hexc('ffd8c8')
SINEW = [hexc(c) for c in ('2a0c18', '5a1a34', '8f3354', 'c45c80', 'f08fb0')]
METAL = [hexc(c) for c in ('0b0d14', '171c27', '252c3a', '3a4356', '58637a', '8592a8', 'c9d3e0')]
RUST = [hexc(c) for c in ('1a0e0a', '3a1c12', '5e2e1a', '8a4a26')]
BONE = [hexc(c) for c in ('3a3024', '6e6046', 'a8987a', 'd8cbb0', 'f6eedc')]
GLOW = [hexc(c) for c in ('7a0f30', 'd42a5c', 'ff5d8a', 'ffa8c4', 'fff0f5')]
OUT = hexc('0a0408')
RIM = hexc('c24a62')

class Canvas:
    def __init__(self, x0, y0, x1, y1):
        self.x0, self.y0 = x0, y0
        self.W, self.H = int((x1 - x0) * PXS), int((y1 - y0) * PXS)
        ys, xs = np.mgrid[0:self.H, 0:self.W]
        self.X = x0 + (xs + 0.5) / PXS; self.Y = y0 + (ys + 0.5) / PXS
        self.img = np.zeros((self.H, self.W, 4), np.uint8)
        self.glow = np.zeros((self.H, self.W, 4), np.uint8)
        self.bay = BAYER[ys % 2, xs % 2]
        self.solid = np.zeros((self.H, self.W), bool)
    def P(self, x, y): return ((x - self.x0) * PXS, (y - self.y0) * PXS)
    # ---- masks ----
    def poly(self, pts):
        im = Image.new('L', (self.W, self.H), 0); ImageDraw.Draw(im).polygon([self.P(*p) for p in pts], fill=255); return np.array(im) > 0
    def ell(self, cx, cy, rx, ry, rot=0):
        c, s = np.cos(rot), np.sin(rot); dx, dy = self.X - cx, self.Y - cy
        u, v = (dx * c + dy * s) / rx, (-dx * s + dy * c) / ry
        return u * u + v * v <= 1
    # ---- flesh ----
    def field(self, blobs):
        f = np.zeros((self.H, self.W))
        for b in blobs:
            cx, cy, rx, ry = b[:4]; rot = b[4] if len(b) > 4 else 0; w = b[5] if len(b) > 5 else 1
            c, s = np.cos(rot), np.sin(rot); dx, dy = self.X - cx, self.Y - cy
            u, v = (dx * c + dy * s) / rx, (-dx * s + dy * c) / ry
            d = u * u + v * v
            f += w * np.clip(1 - d, 0, None) ** 2
        return f
    def shade(self, f, thr, ramp, light=(-0.55, -0.7, 0.55), bias=0.0, gain=1.0, mask=None, rim=True, out=True, height=1.6, wet=True):
        m = f > thr
        if mask is not None: m &= mask
        gy, gx = np.gradient(f)
        z = np.sqrt(np.clip(f - thr, 0, None)) * height
        n = np.dstack([-gx * PXS * 6, -gy * PXS * 6, np.ones_like(f) * 0.35 + z * 0.4])
        n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-9
        L = np.array(light); L = L / np.linalg.norm(L)
        d = np.clip((n @ L) * gain + bias + z * 0.25, 0, 1)
        self.N, self.D = n, d
        idx = np.clip(np.floor(d * (len(ramp) - 1) + self.bay), 0, len(ramp) - 1).astype(int)
        R = np.stack(ramp)
        self.img[m] = R[idx[m]]
        if rim:   # reflected hive light on the lower-right rim
            e = m & ~np.roll(np.roll(m, -2, 0), -2, 1)
            self.img[e & (d < 0.3)] = RIM
        if wet:   # small wet highlights on the most lit, highest flesh
            hi = m & (d > 0.86) & (self.bay < 0.5)
            self.img[hi] = WET
        self.solid |= m
        if out: self.outline(m)
        return m
    def armor(self, region, ramp=METAL, light=(-0.55, -0.7, 0.55), lift=0.0, rivets=(), seams=True):
        """metal laid over the last shaded flesh, following its curvature, with a bright specular band"""
        n = self.N; L = np.array(light); L = L / np.linalg.norm(L)
        d = np.clip(n @ L * 1.1 + 0.22 + lift, 0, 1)
        Hh = np.array([L[0], L[1], L[2] + 1]); Hh /= np.linalg.norm(Hh)
        spec = (n @ Hh) > 0.965
        idx = np.clip(np.floor(d * (len(ramp) - 2) + self.bay), 0, len(ramp) - 2).astype(int)
        R = np.stack(ramp); self.img[region] = R[idx[region]]
        self.img[region & spec] = ramp[-1]
        if seams:
            e1 = region & ~np.roll(region, 1, 0); e2 = region & ~np.roll(region, -1, 0)
            self.img[e1] = ramp[min(len(ramp) - 1, 5)]; self.img[e2] = ramp[0]
            e3 = region & (~np.roll(region, 1, 1) | ~np.roll(region, -1, 1)); self.img[e3 & ~e1] = ramp[1]
        for (x, y) in rivets:
            px, py = int((x - self.x0) * PXS), int((y - self.y0) * PXS)
            self.img[py:py + 2, px:px + 2] = ramp[5]; self.img[py + 1, px + 1] = ramp[1]
        self.solid |= region
    def fold(self, pts, mask=None):
        """a crease in flesh: a dark line with a lit lip just above-left of it"""
        dk = self.line(pts, FLESH[0], 1); lp = np.roll(np.roll(dk, -1, 0), -1, 1) & ~dk & self.solid
        if mask is not None: lp &= mask
        self.img[lp] = FLESH[4]
    def outline(self, m, col=OUT):
        o = (np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)) & ~m & ~self.solid
        self.img[o] = col; self.solid |= o
    # ---- metal ----
    def plate(self, pts, ramp=METAL, tone=3, out=True, rivets=(), m=None):
        m = self.poly(pts) if m is None else m
        self.img[m] = ramp[tone]
        lit = m & ~np.roll(np.roll(m, 2, 0), 2, 1); shd = m & ~np.roll(np.roll(m, -2, 0), -2, 1)
        self.img[lit] = ramp[min(len(ramp) - 1, tone + 2)]; self.img[shd] = ramp[max(0, tone - 2)]
        for (x, y) in rivets:
            px, py = int((x - self.x0) * PXS), int((y - self.y0) * PXS)
            self.img[py:py + 2, px:px + 2] = ramp[min(len(ramp) - 1, tone + 3)]; self.img[py + 1, px + 1] = ramp[0]
        if out: self.outline(m)
        self.solid |= m
        return m
    def paint(self, m, c): self.img[m] = c
    def dots(self, pts, c, layer='img'):
        L = self.img if layer == 'img' else self.glow
        for (x, y) in pts:
            px, py = int((x - self.x0) * PXS), int((y - self.y0) * PXS)
            if 0 <= py < self.H and 0 <= px < self.W: L[py, px] = c
    def line(self, pts, c, w=1, layer='img'):
        im = Image.new('L', (self.W, self.H), 0); ImageDraw.Draw(im).line([self.P(*p) for p in pts], fill=255, width=w)
        m = np.array(im) > 0
        (self.img if layer == 'img' else self.glow)[m & (self.solid if layer == 'img' else True)] = c
        return m
    def glowball(self, cx, cy, r, ramp=GLOW, core=True):
        d = np.hypot(self.X - cx, self.Y - cy) / r
        m = d <= 1
        idx = np.clip(np.floor((1 - d) * (len(ramp)) + self.bay - 0.2), 0, len(ramp) - 1).astype(int)
        R = np.stack(ramp)
        self.img[m] = R[idx[m]]
        g = d <= 1.9
        gi = np.clip(np.floor((1 - d / 1.9) * 3 + self.bay), 0, 3).astype(int)
        A = np.array([0, 90, 170, 255], np.uint8)
        self.glow[g, :3] = ramp[2][:3]; self.glow[g, 3] = np.maximum(self.glow[g, 3], A[gi[g]])
        self.solid |= m
    def save(self, path, glow_path=None):
        Image.fromarray(self.img, 'RGBA').save(path)
        if glow_path is not None: Image.fromarray(self.glow, 'RGBA').save(glow_path)

# ---------- chitin ----------
CHITIN = [hexc(c) for c in ('1a0f14', '3a2228', '5e4038', '8a6c55', 'b49c7c', 'dccaa6', 'f6eedc')]
UNDER = [hexc(c) for c in ('12051a', '26092e', '401346', '5f1d63', '85307e', 'ab4e98', 'd27cba')]
def erode(m): return m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
def blur(a):
    return (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
def seg_dist(X, Y, pts):
    d = np.full(X.shape, 1e9)
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        vx, vy = bx - ax, by - ay; L2 = vx * vx + vy * vy or 1e-9
        t = np.clip(((X - ax) * vx + (Y - ay) * vy) / L2, 0, 1)
        d = np.minimum(d, np.hypot(X - ax - t * vx, Y - ay - t * vy))
    return d
def erode8(m): return erode(m) & np.roll(np.roll(m, 1, 0), 1, 1) & np.roll(np.roll(m, 1, 0), -1, 1) & np.roll(np.roll(m, -1, 0), 1, 1) & np.roll(np.roll(m, -1, 0), -1, 1)
def _plate(self, m, ramp=CHITIN, K=7, height=1.0, ridge=None, ridge_w=2.2, ridge_h=0.8, light=(-0.55, -0.7, 0.55), bias=0.0, gain=1.2, gloss=True, out=True, edge=True, growth=(), lap=True, dith=0.55):
    """a raised chitin plate: pillow-shaped from its own outline, optionally with a sharp ridge along a polyline,
    growth lines parallel to its edge, and a dark seam where it laps over plates already drawn"""
    dist = np.zeros(m.shape); cur = m.copy()
    for i in range(K):
        dist += cur; cur = erode8(cur) if i % 2 else erode(cur)
        if not cur.any(): break
    h = (dist / K) ** 0.7 * height
    if ridge is not None:
        rd = seg_dist(self.X, self.Y, ridge)
        h = h + np.clip(1 - rd / ridge_w, 0, None) ** 1.5 * ridge_h * (dist > 0)
    for _ in range(3): h = blur(h)
    h *= m
    gy, gx = np.gradient(h)
    n = np.dstack([-gx * 3.0, -gy * 3.0, np.ones_like(h) * 0.5]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    L = np.array(light); L = L / np.linalg.norm(L)
    d = np.clip((n @ L) * gain + bias, 0, 1)
    for g in growth: d = np.where(dist == g, d * 0.62, d)
    idx = np.clip(np.floor(d * (len(ramp) - 1) + 0.5 + (self.bay - 0.5) * dith), 0, len(ramp) - 1).astype(int)
    R = np.stack(ramp)
    if lap:   # seam and a soft shadow on whatever this plate covers
        o = (np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)) & ~m & self.solid
        sh = np.roll(np.roll(m, 2, 0), 1, 1) & ~m & self.solid
        self.img[sh] = (self.img[sh].astype(int) * 0.55).astype(np.uint8)
        self.img[o] = OUT
    self.img[m] = R[idx[m]]
    if gloss:
        Hh = np.array([L[0], L[1], L[2] + 1]); Hh /= np.linalg.norm(Hh)
        self.img[m & ((n @ Hh) > 0.975) & (dist >= 2)] = ramp[-1]
    if edge:   # a dark rim on the shadow side, a pale lip on the lit side
        e = m & ~erode(m); self.img[e & (d < 0.5)] = ramp[0]; self.img[e & (d > 0.8)] = ramp[-2]
    self.N, self.D = n, d
    if out: self.outline(m)
    self.solid |= m
    return m
Canvas.plate2 = _plate
def _spine(self, base, tip, w, ramp=CHITIN):
    (bx, by), (tx, ty) = base, tip
    nx, ny = -(ty - by), tx - bx; L = np.hypot(nx, ny) or 1; nx, ny = nx / L * w, ny / L * w
    left = self.poly([(bx + nx, by + ny), (tx, ty), (bx, by)]); right = self.poly([(bx - nx, by - ny), (tx, ty), (bx, by)])
    lit_left = (nx * -0.55 + ny * -0.7) > 0
    self.img[left] = ramp[5 if lit_left else 2]; self.img[right] = ramp[2 if lit_left else 5]
    self.solid |= left | right
    return left | right
Canvas.spine = _spine
