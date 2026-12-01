# GRAFT v37: THE TESSERACT, rebuilt as a fold engine. A hypercube drawn the way a tesseract projects: a great steel
# square frame, a smaller square frame inside it, four pistons joining their corners, and four glass cells folded
# flat between them. Crystal locks clamp the outer corners shut. Break the locks and the engine unfolds: eight cube
# cells slide out into a cross and fire from their lenses. Break the cells and the heart inside the inner frame is
# bare.
# Sprites (all centred on their pivot):
#   ts_hull          the engine: outer frame, inner frame, pistons, the four folded glass cells, the dark core well
#   ts_lock          a crystal lock for an outer corner; ts_lock_o the same with its eye open (firing)
#   ts_cell          one unfolded cube cell, lens shut; ts_cell_o with the lens open
#   ts_heart         the heart in the core: flesh in a cage of crystal shards, one great eye
#   python3 tools/art/fx/tesseract.py OUTDIR      (preview sheet)  -- export goes through export.py / stage35.py
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (pipe, greeble, shift, grow, shrink, line, dot, disc, mass, lump, eye, outline, trim, save, veins, OL, STEEL, DARK, FLESH, BONE, hx)
from layered import P, thin_vein, rivet
from stage35 import mk, reg, seg_poly, rplate, glowdisc, gem, trim_poly, rivets_on, iris_eye, thread, VIOLET, GOLD, Z

TAU = 2 * math.pi
GLASS = [hx(c) for c in ('#0c0620', '#1e1046', '#341e72', '#5638a8', '#8a6ae0', '#d8ccff')]
HOT = [hx(c) for c in ('#2a0610', '#6a1028', '#b02848', '#ff5a7a', '#ffb0c0', '#fff0f4')]
R_OUT, T_OUT, R_IN, T_IN = 100, 18, 46, 11     # half-sizes and thicknesses of the two square frames

def sq(h): return [(-h, -h), (h, -h), (h, h), (-h, h)]

def frame(cv, h, th, base0=2):
    """a square frame of four bevelled girders mitred at the corners, gold on the outer edge, rivets along it"""
    m_all = np.zeros((cv.h, cv.w), bool)
    for i in range(4):
        m = seg_poly(cv, 4, i, (h - th) * math.sqrt(2), h * math.sqrt(2), math.pi / 4 + math.pi, gap=2)
        rplate(cv, m, base=base0 + (i % 2), panel=True); m_all |= m
    trim_poly(cv, sq(h - 0.5), grow(m_all, 1) & ~shrink(m_all, 1), 1)
    for i in range(4):
        a, b = sq(h - th / 2)[i], sq(h - th / 2)[(i + 1) % 4]
        rivets_on(cv, [(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u) for u in np.linspace(0.18, 0.82, 6)], m_all)
    return m_all

def cell_panel(cv, pts, rng, k):
    """a glass cell folded flat between the frames: a dark pane lit along a tunnel lattice that runs toward the core,
    veins of the graft spreading over it, and a lidded lens in a steel housing at its middle"""
    m = P(cv, pts)
    (ax, ay), (bx, by), (cx2, cy2), (dx, dy) = pts
    cx = sum(p[0] for p in pts) / 4; cy = sum(p[1] for p in pts) / 4
    cv.put(m, GLASS[1])
    lit = P(cv, [(cx, cy), pts[0], pts[1]]) & m; cv.put(lit, GLASS[2])
    # lattice: lines from the outer edge to the inner edge, and rungs across, so the pane reads as a deep tunnel
    for u in np.linspace(0.1, 0.9, 7):
        line(cv, [(ax + (bx - ax) * u, ay + (by - ay) * u), (dx + (cx2 - dx) * u, dy + (cy2 - dy) * u)], GLASS[3], 1, m)
    for v in (0.3, 0.55, 0.78):
        line(cv, [(ax + (dx - ax) * v, ay + (dy - ay) * v), (bx + (cx2 - bx) * v, by + (cy2 - by) * v)], GLASS[3] if v < 0.6 else GLASS[2], 1, m)
    for p in pts: line(cv, [(cx, cy), p], GLASS[4], 1, m & ~disc(cv, cx, cy, 12))
    cv.put(m & ~shrink(m), GLASS[0]); cv.put(m & ~shrink(m, 2) & shrink(m), GLASS[4])
    # the graft's veins spreading over the glass from the inner edge
    for u in (0.3, 0.7):
        x0, y0 = dx + (cx2 - dx) * u, dy + (cy2 - dy) * u
        a0 = math.atan2((ay + by) / 2 - y0, (ax + bx) / 2 - x0) + rng.uniform(-0.3, 0.3)
        veins(cv, rng, x0, y0, a0, 22, 1, 1, shrink(m, 2), depth=1)
    # a steel housing with four bolts and a lens behind a pair of steel lids
    hb = P(cv, reg(8, 12, math.pi / 8, cx, cy)); rplate(cv, hb, base=3, panel=False, rivets=False)
    trim_poly(cv, reg(8, 12, math.pi / 8, cx, cy), grow(hb, 1) & ~shrink(hb, 1), 1)
    for (x, y) in reg(4, 9.5, math.pi / 4, cx, cy): rivet(cv, x, y)
    glowdisc(cv, cx, cy, 7, GLASS)
    for sgn in (-1, 1):
        lid = cv.cover(lambda X, Y: ((X - cx) ** 2 + (Y - cy) ** 2 < 7.6 ** 2) & (sgn * (Y - cy) > 0.8))
        rplate(cv, lid, base=4 if sgn < 0 else 2, panel=False, rivets=False)
    line(cv, [(cx - 7, cy), (cx + 7, cy)], OL, 1)
    return m

def hinge(cv, x, y, horiz):
    """a fold hinge on the outer frame's midpoint: a steel drum across the girder with gold caps and a light"""
    w, h = (34, 13) if horiz else (13, 34)
    d = cv.cover(lambda X, Y: (np.abs(X - x) / (w / 2)) ** 4 + (np.abs(Y - y) / (h / 2)) ** 4 <= 1)
    rplate(cv, d, base=3, panel=False, rivets=False)
    for k in (-1, 1):
        cx_, cy_ = (x + k * (w / 2 - 3), y) if horiz else (x, y + k * (h / 2 - 3))
        c = disc(cv, cx_, cy_, 3.4); cv.put(c, GOLD[3]); cv.put(c & ~shrink(c), GOLD[1]); dot(cv, cx_ - 1, cy_ - 1, GOLD[5])
    for k in np.linspace(-0.6, 0.6, 5):
        a, b = ((x + k * w / 2, y - h / 2 + 2), (x + k * w / 2, y + h / 2 - 2)) if horiz else ((x - w / 2 + 2, y + k * h / 2), (x + w / 2 - 2, y + k * h / 2))
        line(cv, [a, b], STEEL[1], 1, shrink(d, 1))
    glowdisc(cv, x, y, 3.4, VIOLET)
    return d

def spike(cv, x, y, a, L, w):
    """a steel fin thrown out from a corner, gold along its leading edge"""
    ca, sa = math.cos(a), math.sin(a)
    pts = [(x - sa * w, y + ca * w), (x + ca * L, y + sa * L), (x + sa * w, y - ca * w)]
    m = P(cv, pts); rplate(cv, m, base=3, panel=False, rivets=False); trim(cv, pts[:2], grow(m, 1), 1); return m

def piston(cv, a, b, w=5):
    """a hydraulic strut: a thick steel sleeve on the outer half, a bright rod into the inner frame, a gold collar"""
    (ax, ay), (bx, by) = a, b; mx, my = ax + (bx - ax) * 0.45, ay + (by - ay) * 0.45
    rod = line(cv, [a, (mx, my)], None, w - 2); cv.put(rod, STEEL[4]); line(cv, [a, (mx, my)], STEEL[5], 1)
    sl = line(cv, [(mx, my), b], None, w + 1); rplate(cv, sl, base=2, panel=False, rivets=False)
    line(cv, [(mx, my), b], STEEL[3], 1, shrink(sl, 1))
    col = disc(cv, mx, my, w * 0.7); cv.put(col, GOLD[3]); cv.put(col & ~shrink(col), GOLD[1]); dot(cv, mx - 1, my - 1, GOLD[5])
    return rod | sl

def ts_hull(seed=121, core=True):
    rng = np.random.default_rng(seed); cv = mk(250, 250)
    ri = R_OUT - T_OUT
    # fins thrown out from each outer corner, behind everything
    for (x, y) in sq(R_OUT):
        a = math.atan2(y, x)
        for da, L in ((0, 32), (0.5, 20), (-0.5, 20)): spike(cv, x * 0.96, y * 0.96, a + da, L, 7 if da == 0 else 5)
    # the four cells folded flat between the frames (top, right, bottom, left)
    for k in range(4):
        o = sq(ri)[k], sq(ri)[(k + 1) % 4], sq(R_IN)[(k + 1) % 4], sq(R_IN)[k]
        cell_panel(cv, list(o), rng, k)
    # flesh where the cells meet the inner frame: the graft holding the fold shut
    for k in range(4):
        for u in (0.25, 0.5, 0.75):
            a, b = sq(R_IN + 3)[k], sq(R_IN + 3)[(k + 1) % 4]
            x, y = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u
            mass(cv, [(x, y, 3.2 + rng.uniform(0, 1.4))], ~cv.solid | P(cv, sq(R_IN + 7)))
    # the outer frame, a conduit along its inner rail, hinges on its midpoints, and its corner sockets
    fm = frame(cv, R_OUT, T_OUT, 2)
    for i in range(4):
        a, b = sq(R_OUT - T_OUT + 4)[i], sq(R_OUT - T_OUT + 4)[(i + 1) % 4]
        pipe(cv, [(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u) for u in np.linspace(0.16, 0.84, 5)], fm, 2)
    for (x, y, hz) in ((0, -R_OUT + T_OUT / 2, True), (0, R_OUT - T_OUT / 2, True), (-R_OUT + T_OUT / 2, 0, False), (R_OUT - T_OUT / 2, 0, False)): hinge(cv, x, y, hz)
    for (x, y) in sq(R_OUT - T_OUT / 2):
        sk = P(cv, reg(8, 15, math.pi / 8, x, y)); rplate(cv, sk, base=1, panel=False)
        well = disc(cv, x, y, 9); cv.put(well, DARK[0] if isinstance(DARK, list) else OL); cv.put(well & ~shrink(well), STEEL[0])
        trim_poly(cv, reg(8, 15, math.pi / 8, x, y), grow(sk, 1) & ~shrink(sk, 1), 1)
        for (rx, ry) in reg(4, 12, math.pi / 4, x, y): rivet(cv, rx, ry)
    # pistons from the inner frame's corners out to the outer frame's inner corners
    for (a, b) in zip(sq(R_IN - 2), sq(ri + 2)): piston(cv, a, b, 6)
    # the inner frame and the dark well it holds
    frame(cv, R_IN, T_IN, 3)
    well = P(cv, sq(R_IN - T_IN)); cv.put(well, GLASS[0])
    for r in (30, 24): trim_poly(cv, reg(4, r * math.sqrt(2), math.pi / 4), P(cv, sq(r + 0.6)) & ~P(cv, sq(r - 0.6)), 1)
    cv.put(P(cv, sq(30.6)) & ~P(cv, sq(29.4)), GLASS[2]); cv.put(P(cv, sq(24.6)) & ~P(cv, sq(23.4)), GLASS[1])
    # light threads at the corners of the well, where the fold runs inward
    for (a, b) in zip(sq(R_IN - T_IN), sq(20)): thread(cv, a, b, VIOLET)
    # veins of the graft over the girders, climbing out from the sockets
    solid = cv.solid.copy()
    for (x, y) in sq(R_OUT - T_OUT / 2):
        for ang in (math.atan2(-y, -x) + 0.9, math.atan2(-y, -x) - 0.9):
            thin_vein(cv, [(x, y), (x + math.cos(ang) * 16, y + math.sin(ang) * 16), (x + math.cos(ang) * 30 + rng.uniform(-3, 3), y + math.sin(ang) * 30 + rng.uniform(-3, 3))], solid)
    # small flesh knots where the pistons meet the outer frame
    for (x, y) in sq(ri + 4): mass(cv, [(x, y, 4.5), (x * 0.96, y * 1.04, 3), (x * 1.04, y * 0.96, 3)])
    # running lights along the outer frame between the hinges and the sockets
    for i in range(4):
        a, b = sq(R_OUT - 4)[i], sq(R_OUT - 4)[(i + 1) % 4]
        for u in (0.3, 0.7): dot(cv, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, VIOLET[5])
    # the folded inner cube, shut, in the well (left out once it has unfolded)
    if core:
        s_ = 22; h_ = s_ * 0.5
        T = P(cv, [(0, -s_), (s_ * 0.87, -h_), (0, 0), (-s_ * 0.87, -h_)]); L = P(cv, [(-s_ * 0.87, -h_), (0, 0), (0, s_), (-s_ * 0.87, h_)]); R = P(cv, [(0, 0), (s_ * 0.87, -h_), (s_ * 0.87, h_), (0, s_)])
        gem(cv, [(0, -s_), (s_ * 0.87, -h_), (0, 0), (-s_ * 0.87, -h_)], GLASS); rplate(cv, L, base=3, panel=True); rplate(cv, R, base=2, panel=True)
        for a, b in (((0, 0), (0, s_)),): line(cv, [a, b], GOLD[3], 2)
        for (x, y) in ((0, -s_), (s_ * 0.87, -h_), (-s_ * 0.87, -h_), (0, s_), (s_ * 0.87, h_), (-s_ * 0.87, h_)):
            c = disc(cv, x, y, 2.2); cv.put(c, GOLD[3]); cv.put(c & ~shrink(c), GOLD[1])
        glowdisc(cv, s_ * 0.44, s_ * 0.25, 4.5, HOT); glowdisc(cv, -s_ * 0.44, s_ * 0.25, 4.5, HOT)
        mass(cv, [(-s_ * 0.8, s_ * 0.7, 4), (s_ * 0.8, s_ * 0.7, 4), (0, s_ + 3, 4.5)], P(cv, sq(R_IN - T_IN)))
    outline(cv); return cv

def ts_lock(open_=False, seed=122):
    rng = np.random.default_rng(seed); cv = mk(44, 44)
    # a crystal clamp: four steel jaws round a cut violet stone, an eye in the stone
    for i in range(4):
        m = seg_poly(cv, 4, i, 12, 19, math.pi / 4, gap=2); rplate(cv, m, base=3 - i % 2)
    for (x, y) in reg(4, 19, 0): j = P(cv, [(x * 0.82, y * 0.82), (x * 1.08 + y * 0.18, y * 1.08 - x * 0.18), (x * 1.08 - y * 0.18, y * 1.08 + x * 0.18)]); rplate(cv, j, base=4, panel=False, rivets=False)
    g = gem(cv, [(0, -13), (12, 0), (0, 13), (-12, 0)], HOT if open_ else VIOLET)
    if open_: iris_eye(cv, 0, 0, 5.2, HOT)
    else: line(cv, [(-5, 0), (5, 0)], OL, 1, g); line(cv, [(-4, 1), (4, 1)], VIOLET[1], 1, g)
    for (x, y) in reg(4, 15.5, math.pi / 4): rivet(cv, x, y)
    outline(cv); return cv

def iso_cube(cv, s, top, left, right, edge):
    h = s * 0.5
    T = P(cv, [(0, -s), (s * 0.87, -h), (0, 0), (-s * 0.87, -h)]); L = P(cv, [(-s * 0.87, -h), (0, 0), (0, s), (-s * 0.87, h)]); R = P(cv, [(0, 0), (s * 0.87, -h), (s * 0.87, h), (0, s)])
    return T, L, R

def ts_cell(open_=False, seed=123):
    rng = np.random.default_rng(seed); cv = mk(62, 62)
    s = 24; h = s * 0.5
    T, L, R = iso_cube(cv, s, None, None, None, None)
    # glass top, steel sides; the right face carries the lens
    cv.put(T, GLASS[3] if not open_ else HOT[3])
    for p in ((0, -s), (s * 0.87, -h), (0, 0), (-s * 0.87, -h)): line(cv, [(0, -h), p], GLASS[4] if not open_ else HOT[4], 1, T)
    rplate(cv, L, base=3, panel=True); rplate(cv, R, base=2, panel=True)
    # edges: gold on the near vertical, steel bright on the top rim, rivets in the side faces
    for a, b in (((0, 0), (0, s)),): line(cv, [a, b], GOLD[3], 2)
    for a, b in (((-s * 0.87, -h), (0, -s)), ((0, -s), (s * 0.87, -h)), ((-s * 0.87, -h), (0, 0)), ((0, 0), (s * 0.87, -h))): line(cv, [a, b], STEEL[5], 1)
    rivets_on(cv, [(-s * 0.6, -h * 0.3), (-s * 0.6, h * 0.9), (-s * 0.2, s * 0.55)], L)
    # the lens on the right face, in a steel housing
    lx, ly = s * 0.45, s * 0.25
    hb = disc(cv, lx, ly, 7.5, 1.1); rplate(cv, hb, base=4, panel=False, rivets=False)
    if open_:
        glowdisc(cv, lx, ly, 5.5, HOT); dot(cv, lx, ly, HOT[5])
    else:
        glowdisc(cv, lx, ly, 5, GLASS); line(cv, [(lx - 4, ly), (lx + 4, ly)], OL, 1)
    # gold corner caps, and the graft seeping out of the bottom corner
    for (x, y) in ((0, -s), (s * 0.87, -h), (-s * 0.87, -h), (0, s)):
        c = disc(cv, x, y, 2.2); cv.put(c, GOLD[3]); cv.put(c & ~shrink(c), GOLD[1])
    mass(cv, [(-s * 0.55, h + 3, 3.4), (-s * 0.2, s * 0.85, 3), (s * 0.5, h + 3.5, 2.6)], ~cv.solid | L | R)
    thin_vein(cv, [(-s * 0.5, h + 1), (-s * 0.6, -h * 0.2), (-s * 0.4, -h * 0.9)], L)
    outline(cv); return cv

def ts_heart(seed=124):
    rng = np.random.default_rng(seed); cv = mk(84, 84)
    # a steel ring bolted to the well, eight crystal shards through it pointing inward, the flesh packed between,
    # veins over it and one great eye
    ring = P(cv, reg(8, 40, math.pi / 8)) & ~P(cv, reg(8, 33, math.pi / 8))
    for i in range(8): rplate(cv, seg_poly(cv, 8, i, 33, 40, math.pi / 8, gap=2), base=2 + i % 2)
    for (x, y) in reg(8, 36.5, 0): rivet(cv, x, y)
    for i in range(8):
        a = i * TAU / 8; ca, sa = math.cos(a), math.sin(a); w = 7 if i % 2 == 0 else 5
        tip = (ca * 13, sa * 13); b1 = (ca * 34 - sa * w, sa * 34 + ca * w); b2 = (ca * 34 + sa * w, sa * 34 - ca * w)
        gem(cv, [tip, b1, (ca * 38, sa * 38), b2], VIOLET if i % 2 else GLASS)
    mass(cv, [(0, 0, 19), (-13, -9, 9), (13, -7, 9), (-11, 13, 8), (12, 12, 8), (0, -18, 7), (0, 19, 7), (-19, 2, 6), (19, 2, 6)], disc(cv, 0, 0, 26) | ~cv.solid)
    for a in np.linspace(0, TAU, 9)[:-1]:
        thin_vein(cv, [(math.cos(a) * 11, math.sin(a) * 11), (math.cos(a + 0.25) * 18, math.sin(a + 0.25) * 18), (math.cos(a + 0.1) * 25, math.sin(a + 0.1) * 25)], disc(cv, 0, 0, 26))
    eye(cv, 0, 0, 11)
    outline(cv); return cv

ALL = {'ts_hull': ts_hull, 'ts_hull_open': lambda: ts_hull(core=False), 'ts_lock': ts_lock, 'ts_lock_o': lambda: ts_lock(True), 'ts_cell': ts_cell, 'ts_cell_o': lambda: ts_cell(True), 'ts_heart': ts_heart}
if __name__ == '__main__':
    out = sys.argv[1]
    for n, f in ALL.items(): save(f(), os.path.join(out, n + '.png')); print(n)
