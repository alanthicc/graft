# GRAFT v35 concept: the possessed fleet. Big hand-pixelled steel hulls (cool blues, hard stepped shading,
# one-texel black outline) that the graft organism has taken over: flesh swells out of the cracks and seams,
# veins spread across one side so the ship is lopsided, and the old core has become a red eye.
# One texel = one game unit; PNGs are written 2x nearest, the same as every other sprite in art/pixel.
#   python3 tools/art/fx/possessed.py OUTDIR      (concept sheet only for now; nothing goes into the game yet)
import math, os, sys
import numpy as np
from PIL import Image
def hx(h): return np.array([int(h[i:i+2], 16) for i in (1, 3, 5)] + [255], np.uint8)
OL = hx('#090b13')
STEEL = [hx(c) for c in ('#141b2c', '#243150', '#3a4d74', '#5a74a0', '#8aa6cc', '#cfe0f4')]
DARK = hx('#0f1420')
FLESH = [hx(c) for c in ('#240611', '#4e0d1c', '#801a2a', '#b62f40', '#e86672', '#ffb0b8')]   # top step was #ffc0c4, by the orb bullets' highlight (pinkfix.py)
BONE = [hx(c) for c in ('#2e2820', '#5e5444', '#958670', '#c9bc9c', '#f2ead4')]
CORE = [hx(c) for c in ('#300006', '#7a0512', '#c81428', '#ff4048', '#ffa89c', '#ffffff')]
FLAME = [hx(c) for c in ('#c8400c', '#ff8a1a', '#ffd040', '#fff6b0')]
AMBER = hx('#ffb347')
SS = 4

class Canvas:
    def __init__(s, w, h, z=1.0):
        # z < 1 draws the same design smaller: every coordinate is multiplied by z, line widths stay in texels
        s.w, s.h, s.z = w, h, z; s.px = np.zeros((h, w, 4), np.uint8); s.solid = np.zeros((h, w), bool)
        ys, xs = np.mgrid[0:h * SS, 0:w * SS]
        s.sx = ((xs + 0.5) / SS - w / 2) / z; s.sy = ((ys + 0.5) / SS - h / 2) / z
        y, x = np.mgrid[0:h, 0:w]; s.x = (x - w / 2 + 0.5) / z; s.y = (y - h / 2 + 0.5) / z
    def cover(s, inside): return inside(s.sx, s.sy).reshape(s.h, SS, s.w, SS).mean(axis=(1, 3)) >= 0.5
    def put(s, m, c): s.px[m] = c; s.solid |= m & (c[3] > 0)
def poly_fn(pts):
    P = np.array(pts, np.float32)
    def f(X, Y):
        ins = np.zeros(X.shape, bool); j = len(P) - 1
        for i in range(len(P)):
            (xi, yi), (xj, yj) = P[i], P[j]
            ins ^= ((yi > Y) != (yj > Y)) & (X < (xj - xi) * (Y - yi) / (yj - yi + 1e-9) + xi); j = i
        return ins
    return f
def mirror(pts): return [(-x, y) for x, y in reversed(pts)]
def sym(pts): return pts + mirror(pts)
def shift(m, dx, dy):
    o = np.zeros_like(m); h, w = m.shape
    o[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = m[max(0, -dy):h - max(0, dy), max(0, -dx):w - max(0, dx)]; return o
def grow(m, n=1):
    for _ in range(n): m = m | shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)
    return m
def shrink(m, n=1): return ~grow(~m, n)
def blur(a, r):
    for _ in range(2):
        c = np.cumsum(np.pad(a, ((0, 0), (r + 1, r))), 1); a = (c[:, 2 * r + 1:] - c[:, :-2 * r - 1]) / (2 * r + 1)
        c = np.cumsum(np.pad(a, ((r + 1, r), (0, 0))), 0); a = (c[2 * r + 1:] - c[:-2 * r - 1]) / (2 * r + 1)
    return a

def plate(cv, m, light=(-0.6, -0.8), base=2, bevel=True, ramp=STEEL, seam=True, panel=True, rivets=True):
    """steel plate: two stepped face tones split by a light plane, a bright top-left bevel, a dark lower-right bevel"""
    if not m.any(): return
    ys, xs = np.nonzero(m); cx, cy = cv.x[m].mean(), cv.y[m].mean()
    span = max(np.ptp(cv.x[m]), np.ptp(cv.y[m]), 1)
    v = ((cv.x - cx) * light[0] + (cv.y - cy) * light[1]) / span
    if seam: cv.put(grow(m) & ~m & cv.solid, OL)
    cv.put(m, ramp[base]); cv.put(m & (v > 0.12), ramp[base + 1]); cv.put(m & (v < -0.3), ramp[base - 1])
    if bevel:
        tl = m & ~shift(m, 1, 1); br = m & ~shift(m, -1, -1)
        cv.put(br, ramp[max(0, base - 2)]); cv.put(tl, ramp[min(len(ramp) - 1, base + 2)])
        cv.put(m & ~tl & ~shift(m, 2, 2) & shift(m, 1, 1), ramp[min(len(ramp) - 1, base + 1)])
    if panel and m.sum() > 160:
        inn = shrink(m, 4); edge = inn & ~shrink(inn)
        cv.put(edge, ramp[max(0, base - 2)]); cv.put(shift(edge, 1, 1) & inn & ~edge, ramp[min(len(ramp) - 1, base + 1)])
        if rivets:
            ys, xs = np.nonzero(edge)
            for i in range(0, len(ys), 9):
                y, x = ys[i], xs[i]
                if 1 <= y < cv.h - 1 and 1 <= x < cv.w - 1 and inn[y + 1, x + 1]:
                    cv.px[y + 1, x + 1] = ramp[-1]; cv.px[min(cv.h - 1, y + 2), min(cv.w - 1, x + 2)] = ramp[0]
def line(cv, pts, c, w=1, mask=None):
    m = np.zeros((cv.h, cv.w), bool)
    for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2 * max(1, cv.z)) + 1
        for u in np.linspace(0, 1, n):
            X = int(math.floor((x0 + (x1 - x0) * u) * cv.z + cv.w / 2)); Y = int(math.floor((y0 + (y1 - y0) * u) * cv.z + cv.h / 2))
            for a in range(w):
                for b in range(w):
                    yy, xx = Y + a - w // 2, X + b - w // 2
                    if 0 <= yy < cv.h and 0 <= xx < cv.w: m[yy, xx] = True
    if mask is not None: m &= mask
    if c is not None: cv.put(m, c)
    return m
def dot(cv, x, y, c):
    X, Y = int(math.floor(x * cv.z + cv.w / 2)), int(math.floor(y * cv.z + cv.h / 2))
    if 0 <= X < cv.w and 0 <= Y < cv.h: cv.px[Y, X] = c; cv.solid[Y, X] = True
def disc(cv, x, y, r, sq=1.0): return cv.cover(lambda X, Y: (X - x) ** 2 + ((Y - y) / sq) ** 2 <= r * r)

def lump(cv, m, ramp=FLESH, light=(-0.6, -0.8), spec=True, crease=True, rng=None):
    """organic mass: a height field from the blurred mask, lit in stepped bands, dark rim, glossy highlights"""
    if not m.any(): return
    hgt = blur(m.astype(np.float32), max(2, int(math.sqrt(m.sum()) / 5))) * m
    gy, gx = np.gradient(hgt)
    nz = 0.35; ln = (-gx * light[0] - gy * light[1]) / np.sqrt(gx * gx + gy * gy + nz * nz) * 1.4 + hgt * 0.5
    lo, hi = np.percentile(ln[m], 5), np.percentile(ln[m], 97)
    t = np.clip(np.floor((ln - lo) / max(1e-6, hi - lo) * 3.6 + 1), 1, 4).astype(int)
    for k in range(1, 5): cv.put(m & (t == k), ramp[k])
    cv.put(m & ~shrink(m), ramp[0]); cv.put(m & ~shrink(m, 2) & shrink(m) & (t < 3), ramp[1])
    if spec:
        sp = m & shrink(m, 2) & (ln > np.percentile(ln[m], 93))
        cv.put(sp, ramp[5])
    if crease and rng is not None:
        ys, xs = np.nonzero(shrink(m, 3))
        for i in rng.choice(len(ys), min(len(ys), 3 + len(ys) // 60), replace=False) if len(ys) else []:
            x0, y0 = (xs[i] - cv.w / 2) / cv.z, (ys[i] - cv.h / 2) / cv.z; a = rng.uniform(0, math.pi)
            line(cv, [(x0 - math.cos(a) * 2, y0 - math.sin(a) * 2), (x0 + math.cos(a) * 2, y0 + math.sin(a) * 2)], ramp[1], mask=shrink(m, 2))
def mass(cv, circles, clip=None, ramp=FLESH):
    """flesh made of overlapping bulbs: each pixel takes the normal of the bulb that stands highest there, so the
    mass is shaded as real spheres in four hard bands, with dark creases where bulbs meet and a wet glint on each"""
    best = np.full((cv.h, cv.w), -1.0); nx = np.zeros_like(best); ny = np.zeros_like(best); sec = np.full((cv.h, cv.w), -1.0)
    for (x, y, r) in circles:
        dx, dy = (cv.x - x) / r, (cv.y - y) / r; d2 = dx * dx + dy * dy
        h = np.where(d2 < 1, np.sqrt(np.clip(1 - d2, 0, 1)) * r, -1.0)
        up = h > best
        sec = np.where(up, best, np.maximum(sec, h)); nx = np.where(up, dx, nx); ny = np.where(up, dy, ny); best = np.where(up, h, best)
    m = best >= 0
    if clip is not None: m &= clip
    if not m.any(): return m
    nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1)); L = (-0.5, -0.62, 0.6)
    sh = nx * L[0] + ny * L[1] + nz * L[2]
    t = np.digitize(sh, [0.05, 0.45, 0.78])  # 0..3
    for k in range(4): cv.put(m & (t == k), ramp[k + 1])
    cv.put(m & (sh > 0.95), ramp[5])
    crease = m & (sec >= 0) & (best - sec < 1.1)
    cv.put(crease, ramp[1])
    cv.put(m & ~shrink(m), ramp[0])
    return m
def blob(cv, circles):
    m = np.zeros((cv.h, cv.w), bool)
    for (x, y, r) in circles: m |= disc(cv, x, y, r)
    return m
def veins(cv, rng, x0, y0, a0, length, width, side, mask, depth=0):
    if depth == 0: lump(cv, disc(cv, x0, y0, width + 1.5) & mask, spec=True, crease=False)
    """a branching vein that wanders over the hull: dark rim, red core, a lit top-left edge, bulbs where it forks"""
    x, y, a = x0, y0, a0; pts = [(x, y)]; n = int(length / 2)
    for i in range(n):
        a += rng.uniform(-0.28, 0.28); x += math.cos(a) * 2; y += math.sin(a) * 2; pts.append((x, y))
        if depth < 2 and i > 4 and i < n - 3 and rng.random() < 0.07:
            veins(cv, rng, x, y, a + side * rng.uniform(0.5, 1.0) * rng.choice([-1, 1]), length * 0.45, max(1, width - 1), side, mask, depth + 1)
    # taper: the first third at full width, then one narrower, then a hairline
    cuts = [0, max(2, n // 3), max(3, 2 * n // 3), n + 1]
    for k in range(3):
        seg = pts[cuts[k]:cuts[k + 1] + 1]; w = max(1, width - k)
        if len(seg) < 2: continue
        m2 = line(cv, seg, None, w + 2 if w > 1 else 2, mask); m1 = line(cv, seg, None, w, mask)
        cv.put(m2 & ~m1, FLESH[0]); cv.put(m1, FLESH[1] if w == 1 else FLESH[2]); cv.put(m1 & ~shift(m1, 1, 1) & (w > 1), FLESH[3])

def eye(cv, x, y, r, slit=True):
    """the core gone organic: a red sphere in stepped bands with a slit pupil and a hard glint"""
    m = disc(cv, x, y, r)
    d = np.hypot(cv.x - x + r * 0.35, cv.y - y + r * 0.4) / r
    cv.put(m, CORE[1]); cv.put(m & (d < 1.15), CORE[2]); cv.put(m & (d < 0.8), CORE[3]); cv.put(m & (d < 0.42), CORE[4])
    cv.put(m & ~shrink(m), CORE[0])
    if slit:
        s = cv.cover(lambda X, Y: ((X - x) / (r * 0.2)) ** 2 + ((Y - y) / (r * 0.82)) ** 2 <= 1)
        cv.put(s, CORE[0]); cv.put(s & ~shrink(s) & (cv.x > x), CORE[1])
    g = disc(cv, x - r * 0.42, y - r * 0.45, max(1, r * 0.14)); cv.put(g, CORE[5])

def outline(cv):
    o = grow(cv.solid) & ~cv.solid; cv.px[o] = OL; cv.solid |= o

# ======================= the Lattice Warden, possessed =======================
def warden(seed=7):
    rng = np.random.default_rng(seed)
    cv = Canvas(212, 176)
    P = lambda pts: cv.cover(poly_fn(pts))
    S = lambda pts: cv.cover(poly_fn(sym(pts)))
    # wings, back to front (each mirrored), then the keel over them
    shoulder = [(18, -58), (54, -52), (86, -30), (90, -18), (56, -22), (20, -24)]
    mid = [(20, -24), (60, -18), (98, -2), (104, 14), (72, 12), (22, 8)]
    blade = [(22, 8), (64, 14), (92, 30), (90, 62), (78, 70), (70, 48), (54, 34), (22, 34)]
    for poly, base in ((shoulder, 2), (mid, 3), (blade, 2)):
        plate(cv, P(poly)); plate(cv, P(mirror(poly)))
    # armour ribs along the wings
    for side in (1, -1):
        for k in range(4):
            yy = -40 + k * 12
            plate(cv, P([(side * (28 + k * 4), yy - 3), (side * (70 + k * 6), yy + 4 + k * 3), (side * (70 + k * 6), yy + 7 + k * 3), (side * (28 + k * 4), yy)]), base=3, bevel=False)
    # wingtip turret pods with downward barrels
    for side in (1, -1):
        plate(cv, P([(side * 80, 34), (side * 98, 32), (side * 104, 44), (side * 98, 56), (side * 82, 56), (side * 76, 46)]), base=2)
        for bx in (side * 86, side * 94):
            b = P([(bx - 2, 52), (bx + 2, 52), (bx + 2, 70), (bx - 2, 70)]); plate(cv, b, light=(-1, 0), base=2, bevel=False)
            cv.put(P([(bx - 2, 68), (bx + 2, 68), (bx + 2, 71), (bx - 2, 71)]), DARK)
        dot(cv, side * 90 - 1, 41, AMBER); dot(cv, side * 90, 41, AMBER)
    # engine block on top, three thrusters with flame
    plate(cv, S([(0, -84), (30, -84), (38, -70), (34, -58), (0, -58)]), base=2)
    for tx in (-22, 0, 22):
        cv.put(P([(tx - 5, -88), (tx + 5, -88), (tx + 5, -82), (tx - 5, -82)]), STEEL[1]); cv.put(P([(tx - 3, -88), (tx + 3, -88), (tx + 3, -84), (tx - 3, -84)]), DARK)
        for j, c in enumerate(FLAME[::-1]):
            cv.put(cv.cover(lambda X, Y, j=j: (np.abs(X - tx) < 3.5 - j * 0.8) & (Y < -88 + j * 0.5) & (Y > -96 + j * 2 - (j == 0) * 0)), c)
    # the keel: a heavy armoured spine, the gate's lattice frame round the core, a chin and twin cannons
    keel = S([(0, -74), (18, -70), (26, -52), (28, 6), (22, 46), (10, 70), (0, 74)])
    plate(cv, keel, base=3)
    plate(cv, S([(0, -66), (12, -64), (16, -50), (14, -36), (0, -34)]), base=4)
    for yy in (-28, 18, 32):
        line(cv, [(-20, yy), (20, yy)], STEEL[0], mask=keel); line(cv, [(-19, yy + 1), (19, yy + 1)], STEEL[4], mask=keel)
    for side in (1, -1):
        plate(cv, P([(side * 8, 40), (side * 30, 42), (side * 34, 56), (side * 22, 70), (side * 8, 64)]), base=2)
        b = P([(side * 7 - 3, 62), (side * 7 + 3, 62), (side * 7 + 3, 88), (side * 7 - 3, 88)]); plate(cv, b, light=(-1, 0), base=2, bevel=False)
        cv.put(P([(side * 7 - 3, 85), (side * 7 + 3, 85), (side * 7 + 3, 88), (side * 7 - 3, 88)]), DARK)
        for k in range(5): dot(cv, side * 18, -46 + k * 14, STEEL[5]); dot(cv, side * 18 + 1, -45 + k * 14, STEEL[0])
    # hex lattice frame and socket
    hexp = [(math.cos(a) * 34, math.sin(a) * 30 - 6) for a in np.linspace(0, 2 * math.pi, 7)[:-1] + math.pi / 6]
    plate(cv, P(hexp), base=2)
    sock = disc(cv, 0, -6, 24, 0.92); cv.put(sock, DARK); cv.put(sock & ~shrink(sock), OL)
    eye(cv, 0, -6, 20)
    for a in np.linspace(0, 2 * math.pi, 7)[:-1] + math.pi / 6:   # lattice bars cut across the eye's rim
        x0, y0 = math.cos(a) * 34, math.sin(a) * 30 - 6; x1, y1 = math.cos(a) * 19, math.sin(a) * 17 - 6
        line(cv, [(x0, y0), (x1, y1)], OL, 3); line(cv, [(x0, y0), (x1, y1)], STEEL[3], 1)
    # ---- the possession: everything below is lopsided, heaviest on the ship's right (screen left) ----
    hull = cv.solid.copy(); left = hull & (cv.x < 6)
    # cracks torn through the plating, flesh swelling out of each
    cracks = [[(-30, -40), (-44, -30), (-52, -34), (-66, -22)], [(-34, 0), (-48, 4), (-60, 14), (-78, 12), (-90, 18)],
              [(-26, 24), (-40, 30), (-56, 30), (-66, 46), (-74, 58)], [(-22, -60), (-30, -66), (-44, -58)], [(-14, 38), (-20, 52), (-16, 62)]]
    for cr in cracks:
        m = line(cv, cr, None, 4, hull); g = grow(m, 1) & hull
        cv.put(shift(g, 0, -1) & ~g & hull, STEEL[5]); cv.put(shift(g, 0, 1) & ~g & hull, OL)
        lump(cv, g, rng=rng)
        for (x, y) in cr[1:-1]: lump(cv, disc(cv, x + rng.uniform(-1, 1), y + rng.uniform(-1, 1), rng.uniform(3.5, 5)), rng=rng)
    # a tumour mass that has swallowed the wing root and the edge of the lattice frame
    tum = blob(cv, [(-36, -14, 9), (-46, -10, 7), (-30, -2, 6), (-42, 2, 5), (-28, -24, 5)])
    lump(cv, tum, rng=rng)
    for (x, y) in ((-40, -16), (-31, -5)):
        e = disc(cv, x, y, 2.2); cv.put(e, CORE[3]); dot(cv, x - 1, y - 1, CORE[5]); cv.put(e & ~shrink(e), FLESH[0])
    # flesh pushing out of the seams on the infected side, a few small beads on the clean side
    seams = grow(hull, 0) & ~shrink(hull, 1)
    for (x, y, r) in [(-84, -24, 4), (-100, 8, 3.5), (-88, 64, 4), (-70, 52, 3), (-24, -72, 3), (-56, -50, 3.5), (-96, 46, 3)]:
        lump(cv, disc(cv, x, y, r), rng=rng)
    for (x, y, r) in [(58, 30, 2.5), (30, -54, 2)]:
        lump(cv, disc(cv, x, y, r), rng=rng)
    # veins spreading out of the eye across the infected half, and just starting on the other
    for a in (2.4, 2.9, 3.4, 3.9, 1.9):
        veins(cv, rng, -16 * math.cos(a - math.pi) * -1 if False else math.cos(a) * 22, math.sin(a) * 20 - 6, a, 54, 2, rng.choice([-1, 1]), hull & ~sock)
    for a in (-0.3, 0.5):
        veins(cv, rng, math.cos(a) * 22, math.sin(a) * 20 - 6, a, 18, 1, 1, hull & ~sock)
    # tendrils hanging off the infected wing
    for (x, y, n) in ((-74, 66, 14), (-62, 50, 10), (-90, 60, 9)):
        pts = [(x, y)]
        for i in range(n): pts.append((x + math.sin(i * 0.7) * 2.2, y + i * 1.6))
        line(cv, pts, FLESH[0], 2); line(cv, pts[:-2], FLESH[3], 1)
    outline(cv)
    return cv

# ======================= a regular enemy: the drone, possessed =======================
def drone(seed=3):
    rng = np.random.default_rng(seed)
    cv = Canvas(44, 46)
    P = lambda pts: cv.cover(poly_fn(pts)); S = lambda pts: cv.cover(poly_fn(sym(pts)))
    # gunmetal shell: a shield shape with two forward prongs
    plate(cv, S([(0, -16), (12, -14), (18, -4), (17, 8), (10, 16), (0, 18)]), base=2)
    for side in (1, -1):
        plate(cv, P([(side * 12, 2), (side * 20, 4), (side * 21, 16), (side * 17, 20), (side * 14, 12)]), base=2)
        cv.put(P([(side * 17 - 1, 18), (side * 17 + 1, 18), (side * 17 + 1, 21), (side * 17 - 1, 21)]), DARK)
    # bone carapace grown over the back: ribs that fan out from the spine
    car = S([(0, -21), (8, -20), (15, -13), (14, -6), (0, -4)])
    plate(cv, car, ramp=BONE, base=2, light=(-0.5, -0.9))
    for k, xx in enumerate((-10, -6, -2, 2, 6, 10)):
        line(cv, [(xx * 0.4, -20), (xx, -6)], BONE[1], 1, car)
        line(cv, [(xx * 0.4 - 1, -20), (xx - 1, -7)], BONE[4] if xx < 0 else BONE[3], 1, car & (cv.y < -12))
    line(cv, [(0, -21), (0, -5)], BONE[4], 1, car)
    # flame vents at the top corners
    for side in (1, -1):
        for j, c in enumerate(FLAME[::-1]):
            cv.put(cv.cover(lambda X, Y, j=j: (np.abs(X - side * 12) < 1.6 - j * 0.35) & (Y < -17 + j * 0.3) & (Y > -22 + j * 1.2)), c)
    # the red core, a ring of steel round it
    r = disc(cv, 0, 4, 7.5); cv.put(r, STEEL[1]); cv.put(r & ~shrink(r), OL); cv.put(r & ~shift(r, 1, 1), STEEL[4])
    eye(cv, 0, 4, 5.5, slit=True)
    # flesh in the seams on one side, a vein starting on the other
    hull = cv.solid.copy()
    lump(cv, blob(cv, [(-14, -2, 3), (-16, 4, 2.5), (-11, -8, 2)]), rng=rng)
    lump(cv, blob(cv, [(9, 13, 2)]), rng=rng)
    veins(cv, rng, 5, 2, -0.2, 14, 1, 1, hull & ~disc(cv, 0, 4, 7.6))
    # cable tendrils trailing below
    for (x, n, ph) in ((-6, 10, 0), (-2, 13, 1.3), (2, 12, 2.1), (6, 9, 0.6)):
        pts = [(x, 16)]
        for i in range(n): pts.append((x + math.sin(i * 0.8 + ph) * 1.4, 17 + i * 1.3))
        line(cv, pts, STEEL[0], 1); line(cv, pts[1:4], STEEL[3], 1)
        dot(cv, pts[-1][0], pts[-1][1], FLESH[3])
    outline(cv)
    return cv

def save(cv, path):
    Image.fromarray(cv.px, 'RGBA').resize((cv.w * 2, cv.h * 2), Image.NEAREST).save(path)

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    save(warden(), os.path.join(out, 'pz_warden.png')); save(drone(), os.path.join(out, 'pz_drone.png')); print('ok')

# ======================= v2: the Warden as a possessed warship (after Pat's third reference) =======================
TRIM = [hx('#7a4a10'), hx('#e0a020'), hx('#ffe070')]
def quad_strip(a, b, n, depth, nx, ny):
    """n small flap plates along the edge a->b, each pushed out by depth along (nx, ny)"""
    out = []
    for i in range(n):
        u0, u1 = i / n + 0.01, (i + 1) / n - 0.01
        p0 = (a[0] + (b[0] - a[0]) * u0, a[1] + (b[1] - a[1]) * u0); p1 = (a[0] + (b[0] - a[0]) * u1, a[1] + (b[1] - a[1]) * u1)
        out.append([p0, p1, (p1[0] + nx * depth, p1[1] + ny * depth), (p0[0] + nx * depth * 0.8, p0[1] + ny * depth * 0.8)])
    return out
def trim(cv, pts, mask, w=2):
    m = line(cv, pts, None, w, mask); cv.put(m, TRIM[1]); cv.put(m & ~shift(m, 1, 1), TRIM[2]); cv.put(shift(m, 0, 1) & mask & ~m, TRIM[0])
def grille(cv, x0, y0, w, h, mask, n=4):
    for i in range(n):
        y = y0 + i * h / n
        line(cv, [(x0, y), (x0 + w, y)], OL, 1, mask); line(cv, [(x0, y + 1), (x0 + w, y + 1)], STEEL[3], 1, mask)

def greeble(cv, free, rng, n, sizes=((3, 8), (2, 5)), sym_x=True, tones=(1, 2, 3)):
    """small inset panels, hatches and vents scattered over free hull: a dark seam on the lower right, a lit edge on the upper left"""
    used = np.zeros_like(free)
    ys, xs = np.nonzero(free & (np.arange(cv.w)[None, :] >= cv.w // 2 + 2) if sym_x else free)
    if len(xs) == 0: return used
    for _ in range(n * 6):
        if n <= 0: break
        i = rng.integers(len(xs)); px, py = xs[i], ys[i]
        w = int(rng.integers(*sizes[0])); h = int(rng.integers(*sizes[1]))
        for mx in ((px, cv.w - px - w) if sym_x else (px,)):
            pass
        boxes = [(px, py)]
        if sym_x: boxes.append((cv.w - 1 - px - (w - 1), py))
        ok = True
        for (bx, by) in boxes:
            if bx < 1 or by < 1 or bx + w + 1 >= cv.w or by + h + 1 >= cv.h: ok = False; break
            sl = (slice(by - 1, by + h + 1), slice(bx - 1, bx + w + 1))
            if not free[sl].all() or used[sl].any(): ok = False; break
        if not ok: continue
        kind = rng.random(); t = int(rng.choice(tones))
        for (bx, by) in boxes:
            m = np.zeros_like(free); m[by:by + h, bx:bx + w] = True
            cv.px[m] = STEEL[t]
            cv.px[by:by + h, bx + w - 1] = OL if t < 3 else STEEL[0]
            cv.px[by + h - 1, bx:bx + w] = OL if t < 3 else STEEL[0]
            cv.px[by, bx:bx + w - 1] = STEEL[min(5, t + 2)]
            cv.px[by:by + h - 1, bx] = STEEL[min(5, t + 1)]
            if kind < 0.3 and h >= 4:
                for yy in range(by + 1, by + h - 1, 2): cv.px[yy, bx + 1:bx + w - 1] = DARK
            elif kind < 0.45 and w >= 5:
                cv.px[by + h // 2, bx + w // 2] = AMBER if rng.random() < 0.5 else STEEL[5]
            elif kind < 0.6:
                cv.px[by + 1, bx + 1] = STEEL[5]; cv.px[by + h - 2, bx + w - 2] = STEEL[0]
            used[by - 1:by + h + 1, bx - 1:bx + w + 1] = True
        n -= 1
    return used

def pipe(cv, pts, mask, w=2):
    """a conduit lying on the hull: dark under-side, a lit top line, collars every few texels"""
    m = line(cv, pts, None, w + 1, mask)
    cv.put(shift(m, 1, 1) & mask & ~m, OL)
    cv.put(m, STEEL[2]); top = m & ~shift(m, 0, 1); cv.put(top, STEEL[4])
    for i, (x, y) in enumerate(pts[1:-1]):
        c = disc(cv, x, y, w * 0.9 + 0.6) & mask; cv.put(c, STEEL[3]); cv.put(c & ~shift(c, 0, -1), STEEL[5])
    return m

def warship(seed=11, infect=True, z=1.0, parts=False, scar=False, heavy=False):
    """parts: leave out the right inner turret and the tumour (the game draws them as separate, breakable parts).
    scar: both are gone, leaving a torn socket and a raw crater. heavy: the organism has spread to the clean wing too."""
    rng = np.random.default_rng(seed)
    cv = Canvas(int(260 * z) + 4, int(196 * z) + 4, z)
    P = lambda pts: cv.cover(poly_fn(pts))
    both = lambda pts: (pts, mirror(pts) if False else [(-x, y) for x, y in pts])
    def pl(pts, **k):
        plate(cv, P(pts), **k); plate(cv, P([(-x, y) for x, y in pts]), **k)
    # engines at the back
    pl([(12, -80), (28, -80), (31, -62), (10, -62)], base=2)
    for sx in (-20, 20):
        cv.put(P([(sx - 6, -84), (sx + 6, -84), (sx + 6, -80), (sx - 6, -80)]), STEEL[1])
        for j, c in enumerate(FLAME[::-1]):
            cv.put(cv.cover(lambda X, Y, j=j, sx=sx: (np.abs(X - sx) < 5 - j * 1.1) & (Y < -84 + j * 0.5) & (Y > -93 + j * 2.2)), c)
    # a lower, darker wing layer stacked under the main one, jutting past it at the tip and the trailing edge
    pl([(20, -10), (64, -36), (104, -62), (122, -60), (124, -50), (112, -40), (118, -34), (98, -16), (80, 10), (52, 34), (20, 44)], base=1)
    for q in quad_strip((24, 40), (116, -36), 5, 7, 0.6, 0.8): pl(q, base=1, panel=False)
    # main swept wings with flap plates along the trailing edge
    wing = [(22, -24), (60, -46), (98, -70), (112, -68), (117, -58), (100, -30), (70, 4), (42, 24), (22, 34)]
    pl(wing, base=2)
    for q in quad_strip((26, -27), (96, -71), 5, 6, -0.45, -0.9): pl(q, base=3, panel=False)
    wm = cv.solid.copy()
    for sx in (1, -1):
        for (a0, a1) in (((44, 22), (52, -36)), ((76, -2), (80, -52)), ((100, -28), (102, -64))):
            line(cv, [(sx * a0[0], a0[1]), (sx * a1[0], a1[1])], OL, 1, wm); line(cv, [(sx * a0[0] + 1, a0[1]), (sx * a1[0] + 1, a1[1])], STEEL[4], 1, wm)
        ch = P([(sx * 30, -20), (sx * 92, -60), (sx * 94, -56), (sx * 32, -14)]) & wm
        cv.put(ch, DARK); cv.put(ch & ~shift(ch, 0, 1), OL)
        for k in range(10):
            x = 34 + k * 6; y = -18 - k * 3.9
            dot(cv, sx * x, y, STEEL[2]); dot(cv, sx * x + 1, y, STEEL[3])
    # the upper armour fin on each wing, a second fin further out, point-defence domes near the tips
    pl([(26, -12), (62, -34), (94, -56), (99, -50), (84, -30), (58, -6), (28, 14)], base=3)
    pl([(70, -30), (94, -46), (104, -42), (94, -28), (76, -18)], base=4, panel=False)
    for (x, y) in ((88, -60), (106, -60), (80, -10)):
        for sx in (1, -1):
            d = disc(cv, sx * x, y, 3.2); plate(cv, d, base=3, panel=False); dot(cv, sx * x - 1, y - 1, STEEL[5])
    # surface detail: conduits running out along each wing, then small panels, hatches and vents over the free plating
    pre = cv.solid.copy()
    for sx in (1, -1):
        pipe(cv, [(sx * 24, 18), (sx * 46, 6), (sx * 72, -10), (sx * 92, -24)], pre)
        pipe(cv, [(sx * 26, -26), (sx * 50, -40), (sx * 74, -56)], pre, 1)
    free = shrink(pre, 2)
    for sx in (1, -1):
        free &= ~cv.cover(lambda X, Y, sx=sx: (np.abs(X - sx * 40) < 13) & (np.abs(Y + 10) < 11))
        free &= ~cv.cover(lambda X, Y, sx=sx: (np.abs(X - sx * 64) < 10) & (np.abs(Y + 30) < 10))
    free &= ~cv.cover(lambda X, Y: np.abs(X) < 27)
    used = greeble(cv, free, rng, 18, ((5, 11), (3, 6)))
    for sx in (1, -1):
        for (x, y) in ((114, -55), (120, -45), (52, 30)):
            dot(cv, sx * x, y, AMBER if sx > 0 else hx("#7cf2ff"))
    # bright trim stripes along the leading edges and a chevron on each fin
    whole = cv.solid.copy()
    for sx in (1, -1):
        trim(cv, [(sx * 26, 30), (sx * 70, 1), (sx * 112, -56)], whole)
        trim(cv, [(sx * 40, -2), (sx * 60, -16), (sx * 82, -32)], whole, 1)
        trim(cv, [(sx * 60, -16), (sx * 64, -6)], whole, 1)
    # turret blocks on the wing roots, twin barrels pointing down
    for sx in (1, -1):
        for (x, y, w, h) in ((40, -10, 18, 14), (64, -30, 13, 11)):
            if parts and x == 40:
                # a socket ring where the breakable turret sits (or sat)
                sk = disc(cv, sx * x, y, 9.5); plate(cv, sk, base=1, panel=False)
                hole = disc(cv, sx * x, y, 6.5); cv.put(hole, DARK); cv.put(hole & ~shrink(hole), OL)
                for k in range(6): a = k * math.pi / 3; dot(cv, sx * x + math.cos(a) * 8, y + math.sin(a) * 8, STEEL[4])
                continue
            box = P([(sx * x - w / 2, y - h / 2), (sx * x + w / 2, y - h / 2), (sx * x + w / 2, y + h / 2), (sx * x - w / 2, y + h / 2)])
            plate(cv, box, base=2, panel=False)
            grille(cv, sx * x - w / 2 + 3, y - h / 2 + 3, w - 6, h * 0.5, box, 3)
            for bx in (sx * x - w / 4, sx * x + w / 4):
                b = P([(bx - 1.5, y + h / 2), (bx + 1.5, y + h / 2), (bx + 1.5, y + h / 2 + 9), (bx - 1.5, y + h / 2 + 9)])
                plate(cv, b, light=(-1, 0), base=3, bevel=False, panel=False); cv.put(b & (cv.y > y + h / 2 + 7.5), DARK)
    # the fuselage over the wing roots: a long armoured keel with a spine plate and side vents
    fus = [(0, -76), (14, -74), (22, -58), (25, -20), (21, 30), (15, 56), (7, 76), (0, 80)]
    keel = P(fus + [(-x, y) for x, y in reversed(fus)]); plate(cv, keel, base=3)
    pl([(0, -68), (9, -66), (13, -50), (12, -26), (0, -22)], base=4)
    pl([(19, -54), (27, -50), (29, -26), (24, -18), (19, -22)], base=2, panel=False)
    pl([(18, 34), (26, 30), (27, 46), (20, 54), (16, 50)], base=2, panel=False)
    for k, yy in enumerate((-60, -48, -36)):
        for sx in (1, -1): dot(cv, sx * 11, yy, STEEL[5]); dot(cv, sx * 11, yy + 1, STEEL[1])
    kfree = shrink(keel, 2) & cv.cover(lambda X, Y: (np.abs(X) > 3) & (((Y > -20) & (Y < -6)) | ((Y > 38) & (Y < 70))))
    greeble(cv, kfree & ~cv.cover(lambda X, Y: (np.abs(X) < 26) & (np.abs(Y - 16) < 24)), rng, 6, ((3, 6), (2, 4)))
    for sx in (1, -1): grille(cv, sx * 17 - 3, -16, 6, 20, keel, 5)
    for yy in (-30, 40, 52):
        line(cv, [(-18, yy), (18, yy)], STEEL[0], 1, keel); line(cv, [(-17, yy + 1), (17, yy + 1)], STEEL[5], 1, keel)
    trim(cv, [(-8, 62), (0, 70), (8, 62)], keel, 1)
    # the beam emitter at the nose, and the core: the old reactor, now an eye, in a hex frame
    hexp = [(math.cos(a) * 24, math.sin(a) * 21 + 16) for a in np.linspace(0, 2 * math.pi, 7)[:-1] + math.pi / 6]
    plate(cv, P(hexp), base=2)
    sock = disc(cv, 0, 16, 16, 0.92); cv.put(sock, DARK); cv.put(sock & ~shrink(sock), OL)
    eye(cv, 0, 16, 13)
    em = disc(cv, 0, 64, 6); cv.put(em, STEEL[1]); cv.put(em & ~shrink(em), OL)
    lens = disc(cv, 0, 64, 3.6); cv.put(lens, CORE[2]); cv.put(disc(cv, -1, 63, 1.4), CORE[4]); dot(cv, -1, 62, CORE[5])
    for k in range(5): dot(cv, 0, 26 + k * 7, FLESH[2] if infect else STEEL[2])
    if infect:
        hull = cv.solid.copy()
        # cracks torn across the infected wing (screen left), flesh welling out of each
        for cr in ([(-30, 10), (-44, 4), (-56, 6), (-70, -4), (-84, -6)], [(-58, -40), (-70, -44), (-84, -54), (-98, -58)], [(-18, 40), (-24, 54), (-16, 66)]):
            m = line(cv, cr, None, 4, hull); g = grow(m, 1) & hull
            cv.put(shift(g, 0, -1) & ~g & hull, STEEL[5]); cv.put(shift(g, 0, 1) & ~g & hull, OL)
            lump(cv, g, rng=rng)
            mass(cv, [(x + rng.uniform(-1, 1), y + rng.uniform(-1, 1), rng.uniform(3.5, 5.5)) for (x, y) in cr[1:-1]], hull)
        # a growth that has swallowed the inner turret and pushed out over the wing root
        if not parts: mass(cv, [(-40, -8, 11), (-50, -15, 8), (-31, 2, 7), (-47, 5, 6), (-28, -15, 6), (-57, -4, 5), (-36, -20, 4), (-24, -4, 4)], grow(hull, 2))
        for (x, y) in ((-44, -12), (-35, -2), (-52, -2)) if not parts else ():
            e = disc(cv, x, y, 3.0); cv.put(e, CORE[3]); dot(cv, x - 1, y - 1, CORE[5]); cv.put(e & ~shrink(e), FLESH[0])
        if scar:
            # where the tumour was torn off: a raw crater; where the turret was: a wrecked socket with flesh in it
            cr = blob(cv, [(-40, -8, 9), (-48, -13, 6), (-32, 0, 5)]) & hull
            cv.put(grow(cr, 1) & hull & ~cr, OL); lump(cv, cr, ramp=[FLESH[0], FLESH[0], FLESH[1], FLESH[1], FLESH[2], FLESH[3]], rng=rng)
            mass(cv, [(-44, -4, 3), (-36, -12, 2.5), (-50, -8, 2.2)], hull)
            mass(cv, [(40, -10, 4.5), (44, -6, 3), (36, -14, 2.5)], hull)
            for (x, y) in ((33, -16), (47, -16), (46, -3)): dot(cv, x, y, STEEL[5])
        if heavy:
            # the organism has crossed over: cracks and beads on the clean wing, veins all the way out
            for cr in ([(30, 10), (46, 2), (60, 4), (76, -6)], [(60, -42), (76, -48), (92, -58)]):
                m = line(cv, cr, None, 3, hull); g = grow(m, 1) & hull
                cv.put(shift(g, 0, 1) & ~g & hull, OL); lump(cv, g, rng=rng)
                mass(cv, [(x, y, rng.uniform(3, 4.5)) for (x, y) in cr[1:-1]], hull)
            for a in (0.15, -0.6, 0.6):
                veins(cv, rng, math.cos(a) * 15, math.sin(a) * 14 + 16, a, 46, 2, 1, hull & ~sock)
            mass(cv, [(-70, -20, 6), (-78, -26, 4.5), (-64, -28, 4)], hull)
            for (x, y) in ((-70, -21), (60, 3)):
                e = disc(cv, x, y, 2.4); cv.put(e, CORE[3]); dot(cv, x - 1, y - 1, CORE[5]); cv.put(e & ~shrink(e), FLESH[0])
        # flesh in the seams along the infected wing's edges, a few beads starting on the clean side
        for (x, y, r) in [(-108, -46, 3.5), (-112, -64, 3), (-24, -60, 3), (-22, 28, 3)]:
            mass(cv, [(x, y, r), (x + r * 0.6, y + r * 0.5, r * 0.6)], hull)
        for (x, y, r) in [(30, -20, 2.5), (24, 6, 2)]: mass(cv, [(x, y, r)], hull)
        # veins out of the eye across the fuselage and the infected wing, two just starting on the other side
        for a in (2.75, 3.5, 2.2):
            veins(cv, rng, math.cos(a) * 15, math.sin(a) * 14 + 16, a, 50, 2, rng.choice([-1, 1]), hull & ~sock)
        for a in ((-0.25, 0.35) if not heavy else ()):
            veins(cv, rng, math.cos(a) * 15, math.sin(a) * 14 + 16, a, 22, 2, 1, hull & ~sock)
        # tendrils hanging off the infected wing's leading edge
        for (x, y, n) in ((-72, 3, 14), (-98, -24, 10)):
            pts = [(x, y)]
            for i in range(n): pts.append((x + math.sin(i * 0.7) * 2.2, y + 2 + i * 1.6))
            line(cv, pts, FLESH[0], 2); line(cv, pts[:-2], FLESH[3], 1)
    outline(cv)
    return cv

def ws_turret(z=1.0, seed=12):
    """the Warden's breakable wing turret, barrels pointing down (+y), drawn on its own so it can turn to aim"""
    rng = np.random.default_rng(seed); cv = Canvas(int(34 * z) + 6, int(46 * z) + 6, z)
    P = lambda pts: cv.cover(poly_fn(pts))
    for bx in (-5, 0, 5):
        b = P([(bx - 1.6, 4), (bx + 1.6, 4), (bx + 1.6, 20), (bx - 1.6, 20)]); plate(cv, b, light=(-1, 0), base=3, bevel=False, panel=False)
        cv.put(b & (cv.y > 18), DARK); cv.put(P([(bx - 2.2, 13), (bx + 2.2, 13), (bx + 2.2, 15), (bx - 2.2, 15)]), STEEL[2])
    ring = disc(cv, 0, 0, 10); plate(cv, ring, base=2, panel=False)
    blk = P([(-8, -8), (8, -8), (10, -3), (10, 6), (6, 9), (-6, 9), (-10, 6), (-10, -3)]); plate(cv, blk, base=3, panel=False)
    top = P([(-6, -7), (6, -7), (7, -2), (-7, -2)]); plate(cv, top, base=4, panel=False, bevel=False)
    grille(cv, -6, 0, 12, 5, blk, 3)
    trim(cv, [(-9, -4), (-9, 5)], blk, 1); trim(cv, [(9, -4), (9, 5)], blk, 1)
    for (x, y) in ((-7, -6), (7, -6)): dot(cv, x, y, STEEL[5])
    dot(cv, 0, -5, CORE[3]); dot(cv, -1, -6, CORE[5])
    outline(cv); return cv
def ws_tumor(z=1.0, seed=13):
    """the growth that swallowed the left turret: a breakable mass of bulbs with three eyes"""
    rng = np.random.default_rng(seed); cv = Canvas(int(48 * z) + 8, int(46 * z) + 8, z)
    circ = [(0, 0, 11), (-10, -7, 8), (9, 10, 7), (-7, 13, 6), (12, -7, 6), (-17, 4, 5), (4, -12, 4), (16, 4, 4)]
    m = mass(cv, circ)
    for (x, y) in ((-4, -4), (5, 6), (-12, 6)):
        e = disc(cv, x, y, 3.0); cv.put(e, CORE[3]); dot(cv, x - 1, y - 1, CORE[5]); cv.put(e & ~shrink(e), FLESH[0])
    outline(cv); return cv
def ws_shutter(z=1.0):
    """armour plates closed over the eye in phase 1: four wedges in a hex frame"""
    cv = Canvas(int(36 * z) + 4, int(34 * z) + 4, z)
    P = lambda pts: cv.cover(poly_fn(pts))
    for k in range(4):
        a0 = k * math.pi / 2 + math.pi / 4
        pts = [(0, 0)] + [(math.cos(a) * 15.5, math.sin(a) * 14.2) for a in np.linspace(a0 - math.pi / 4 + 0.06, a0 + math.pi / 4 - 0.06, 6)]
        plate(cv, P(pts), base=3 if k % 2 else 2, panel=False)
    hub = disc(cv, 0, 0, 3.5); plate(cv, hub, base=1, panel=False); dot(cv, 0, 0, CORE[3])
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4; dot(cv, math.cos(a) * 10, math.sin(a) * 9, STEEL[5])
    outline(cv); return cv

# ======================= the player's jet, taken a little further each stage =======================
def jet_stages(path):
    """returns five RGBA images (2 px per unit like st_ship): stage 1 clean, stage 5 heavily taken.
    The graft is painted at one texel (2x2 pixels) to match the rest of the possessed art."""
    base = np.array(Image.open(path).convert('RGBA')); h, w = base.shape[:2]
    out = []
    def thin(cv, rng, x, y, a, n, hull, side=1):
        """a one-texel vein for a small sprite: bright red with a dark texel under it, forking once"""
        pts = [(x, y)]
        for i in range(n):
            a += rng.uniform(-0.4, 0.4); x += math.cos(a); y += math.sin(a); pts.append((x, y))
        m = line(cv, pts, None, 1, hull); cv.put(shift(m, 0, 1) & hull & ~m & ~cv.solid, FLESH[1]); cv.put(m, FLESH[3])
        if n > 6:
            k = n // 2; bx, by = pts[k]; b = [(bx, by)]; aa = a + side * 0.9
            for i in range(n // 3): bx += math.cos(aa); by += math.sin(aa); b.append((bx, by))
            mb = line(cv, b, None, 1, hull); cv.put(mb, FLESH[2])
    for stage in range(1, 6):
        rng = np.random.default_rng(40 + stage)
        cv = Canvas(w // 2, h // 2); hull = base[::2, ::2, 3] > 0
        if stage >= 2:
            thin(cv, rng, -4, 11, math.pi, 11 + stage * 2, hull, 1)
            thin(cv, rng, -5, 10, math.pi * 1.2, 6 + stage, hull, 1)
            mass(cv, [(-4, 11.5, 1.6)], hull)
        if stage >= 3:
            thin(cv, rng, -5, 9, math.pi * 1.3, 12, hull, -1)
            thin(cv, rng, 5, 11, 0.0, 6 + stage, hull, 1)
            m = line(cv, [(-7, 6), (-10, 8), (-13, 9)], None, 1, hull); cv.put(m, FLESH[3]); cv.put(shift(m, 0, 1) & hull & ~m, FLESH[0])
            mass(cv, [(-10, 8, 1.4)], hull)
        if stage >= 4:
            mass(cv, [(-5, 10, 2.7), (-7.5, 8, 2.1), (-4, 7, 1.8), (-9, 11, 1.6)], hull)
            thin(cv, rng, -3, 6, -math.pi / 2, 12, hull, 1)
            thin(cv, rng, 4, 10, -0.3, 10, hull, -1)
            m = line(cv, [(7, 7), (10, 9)], None, 1, hull); cv.put(m, FLESH[3]); cv.put(shift(m, 0, 1) & hull & ~m, FLESH[0])
            pts = [(-15, 12)] + [(-15 + math.sin(i) * 0.8, 13 + i) for i in range(4)]; line(cv, pts, FLESH[2], 1)
        if stage >= 5:
            mass(cv, [(5, 10, 2.4), (7.5, 8.5, 1.8), (3.5, 13, 1.6)], hull)
            mass(cv, [(-2, 17, 1.8), (2.5, 19, 1.6), (-4, 20, 1.4)], hull)
            thin(cv, rng, 0, -2, -math.pi / 2, 14, hull, 1)
            eye(cv, 0, 3.5, 4.8)
            pts = [(15, 12)] + [(15 + math.sin(i) * 0.8, 13 + i) for i in range(4)]; line(cv, pts, FLESH[2], 1)
            mass(cv, [(-12, 10, 1.6), (12, 10, 1.4)], hull)
        ov = Image.fromarray(cv.px, 'RGBA').resize((w, h), Image.NEAREST)
        im = Image.fromarray(base.copy(), 'RGBA'); im.alpha_composite(ov); out.append(im)
    return out
