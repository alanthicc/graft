# GRAFT v35: the bosses of stages 1-5 (and the Stage 3-5 regulars) redrawn in the layered warship style:
# stacked steel plates with bevels, seams and rivets, gold trim, greebles and conduits, the graft's flesh in the
# joints, glowing cores. Many are built on regular polygons (octagons, hexagons, squares) so each boss has a
# shape of its own. Sizes keep each sprite's old on-screen size, at one texel per game unit (crisp at 2x).
#   python3 tools/art/fx/stage35.py OUTDIR [names...]   (preview sheets)  -- export goes through export.py
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (greeble, pipe, Canvas, poly_fn, shift, grow, shrink, plate, line, dot, disc, mass, lump, eye, outline,
                       trim, grille, save, veins, OL, STEEL, DARK, FLESH, CORE, FLAME, AMBER, TRIM, BONE, hx)
from layered import P, M, pl, sector, rivet, light, flame, bead, thin_vein, CYAN, rot

TAU = 2 * math.pi
VIOLET = [hx(c) for c in ('#140a2e', '#2c1a5e', '#4a2e96', '#7656d0', '#a98bff', '#e6dcff')]
GOLD = [hx(c) for c in ('#2a1606', '#5e3a0c', '#9c6614', '#d89a24', '#ffd060', '#fff4c0')]
SUN = [hx(c) for c in ('#3a1004', '#8a2e08', '#d05a12', '#ff9a2a', '#ffd46a', '#fffbe0')]
ICE = [hx(c) for c in ('#0a1830', '#1c3a66', '#3a6aa8', '#6fa0e0', '#b4d4ff', '#f0f8ff')]
SEA = [hx(c) for c in ('#04201c', '#0a4a40', '#167a68', '#2cb498', '#7ae8cc', '#e0fff6')]
ACID = [hx(c) for c in ('#142006', '#2e4a0a', '#507a14', '#86b828', '#c6ef5a', '#f4ffd0')]

# every boss sprite here is designed on a grid ~15% larger than it shows in the game, then drawn at Z (each
# coordinate times Z, line widths still whole texels) so one texel lands on 2 screen pixels at the boss's scale
Z = 0.85
def mk(w, h): return Canvas(int(w * Z) + 2, int(h * Z) + 2, Z)
def reg(n, r, a0=0.0, cx=0.0, cy=0.0, sq=1.0):
    return [(cx + math.cos(a0 + i * TAU / n) * r, cy + math.sin(a0 + i * TAU / n) * r * sq) for i in range(n)]
def ring_poly(cv, n, r0, r1, a0=0.0, cx=0.0, cy=0.0):
    return P(cv, reg(n, r1, a0, cx, cy)) & ~P(cv, reg(n, r0, a0, cx, cy))
def seg_poly(cv, n, i, r0, r1, a0=0.0, gap=0.0, cx=0.0, cy=0.0):
    """one side of an n-gon ring between radii r0..r1, as its own plate (gap in texels between neighbours)"""
    a, b = a0 + i * TAU / n, a0 + (i + 1) * TAU / n
    pts = [(cx + math.cos(a) * r1, cy + math.sin(a) * r1), (cx + math.cos(b) * r1, cy + math.sin(b) * r1),
           (cx + math.cos(b) * r0, cy + math.sin(b) * r0), (cx + math.cos(a) * r0, cy + math.sin(a) * r0)]
    m = P(cv, pts)
    if gap:
        for ang in (a, b):
            m &= ~line(cv, [(cx + math.cos(ang) * (r0 - 2), cy + math.sin(ang) * (r0 - 2)), (cx + math.cos(ang) * (r1 + 2), cy + math.sin(ang) * (r1 + 2))], None, gap)
    return m
def rplate(cv, m, base=2, ramp=STEEL, **k):
    k.setdefault('panel', False); plate(cv, m, base=base, ramp=ramp, **k)
def glowdisc(cv, x, y, r, ramp=CORE):
    m = disc(cv, x, y, r); d = np.hypot(cv.x - x + r * 0.3, cv.y - y + r * 0.3) / max(r, 0.1)
    cv.put(m, ramp[2]); cv.put(m & (d < 0.85), ramp[3]); cv.put(m & (d < 0.5), ramp[4]); cv.put(m & ~shrink(m), ramp[1])
    if r >= 2.5: dot(cv, x - r * 0.35, y - r * 0.35, ramp[5])
    return m
def gem(cv, pts, ramp=VIOLET, light_=(-0.7, -0.7)):
    """a cut crystal: facets from the centre to each edge, lit by how each faces the light, a dark rim"""
    cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
    whole = P(cv, pts)
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        f = P(cv, [(cx, cy), a, b]) & whole
        mx, my = (a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cy; n = math.hypot(mx, my) or 1
        v = (mx * light_[0] + my * light_[1]) / n
        cv.put(f, ramp[4] if v > 0.55 else ramp[3] if v > 0.0 else ramp[2] if v > -0.6 else ramp[1])
        line(cv, [(cx, cy), a], ramp[min(5, 4 if v > 0 else 3)], 1, whole)
    cv.put(whole & ~shrink(whole), ramp[0])
    return whole
def flesh_fill(cv, m, rng, n=None):
    """the graft packed into a recess: a mass of bulbs clipped to it"""
    ys, xs = np.nonzero(m)
    if not len(ys): return
    n = n or max(3, len(ys) // 40)
    cs = []
    for i in rng.choice(len(ys), min(n, len(ys)), replace=False):
        cs.append(((xs[i] - cv.w / 2) / cv.z, (ys[i] - cv.h / 2) / cv.z, rng.uniform(2.5, 5)))
    mass(cv, cs, m)
def rivets_on(cv, pts, mask=None):
    for x, y in pts:
        X, Y = int(math.floor(x * cv.z + cv.w / 2)), int(math.floor(y * cv.z + cv.h / 2))
        if mask is None or (0 <= Y < cv.h and 0 <= X < cv.w and mask[Y, X]): rivet(cv, x, y)
def trim_poly(cv, pts, mask, w=1):
    trim(cv, pts + [pts[0]], mask, w)

# ======================= the Pollen Gate: an octagonal iris =======================
def gate_core(seed=31):
    rng = np.random.default_rng(seed); cv = mk(116, 116); a0 = math.pi / 8
    # dark under-ring, then eight armour segments with seams between them
    cv.put(P(cv, reg(8, 57, a0)), STEEL[0])
    for i in range(8):
        m = seg_poly(cv, 8, i, 38, 55, a0, gap=2)
        rplate(cv, m, base=2 + (i % 2), panel=False)
        # an inset hatch and a gold stud on each segment
        ma = a0 + (i + 0.5) * TAU / 8
        hx_, hy_ = math.cos(ma) * 47, math.sin(ma) * 47
        h = P(cv, rot([(-6, -3), (6, -3), (6, 3), (-6, 3)], ma + math.pi / 2)) if False else None
        sub = P(cv, [(hx_ + math.cos(ma + math.pi / 2) * 6 + math.cos(ma) * 3, hy_ + math.sin(ma + math.pi / 2) * 6 + math.sin(ma) * 3),
                     (hx_ - math.cos(ma + math.pi / 2) * 6 + math.cos(ma) * 3, hy_ - math.sin(ma + math.pi / 2) * 6 + math.sin(ma) * 3),
                     (hx_ - math.cos(ma + math.pi / 2) * 5 - math.cos(ma) * 3, hy_ - math.sin(ma + math.pi / 2) * 5 - math.sin(ma) * 3),
                     (hx_ + math.cos(ma + math.pi / 2) * 5 - math.cos(ma) * 3, hy_ + math.sin(ma + math.pi / 2) * 5 - math.sin(ma) * 3)]) & m
        rplate(cv, sub, base=4 if i % 2 else 3, bevel=True, seam=True)
        grille(cv, hx_ - 3, hy_ - 1, 6, 3, sub, 2)
    # vertex lamps
    for (x, y) in reg(8, 51, 0): glowdisc(cv, x, y, 2.2, GOLD)
    # gold trim octagon at the inner lip
    inner = P(cv, reg(8, 38, a0))
    trim_poly(cv, reg(8, 39, a0), grow(inner, 2), 2)
    # the recess: dark, with eight iris vanes overlapping like a camera shutter
    cv.put(inner, DARK)
    for i in range(8):
        a = i * TAU / 8
        vane = rot([(8, -2), (34, -10), (36, 2), (16, 9)], a)
        m = P(cv, vane) & shrink(inner, 1) & ~disc(cv, 0, 0, 17)
        rplate(cv, m, base=1 + (i % 2), bevel=True, seam=True)
        line(cv, rot([(14, 1), (30, -3)], a), STEEL[4], 1, m)
    # flesh welling up through the iris, with the eye in the middle
    rng2 = np.random.default_rng(seed + 1)
    mass(cv, [(math.cos(a) * 15, math.sin(a) * 15, 5) for a in np.linspace(0, TAU, 10, endpoint=False)] + [(0, 0, 14)], disc(cv, 0, 0, 19))
    sock = disc(cv, 0, 0, 12.5); cv.put(sock, CORE[0]); eye(cv, 0, 0, 11)
    for a in np.linspace(0.3, TAU, 5, endpoint=False):
        thin_vein(cv, [(math.cos(a) * 18, math.sin(a) * 18), (math.cos(a + 0.15) * 30, math.sin(a + 0.15) * 30)], inner & ~disc(cv, 0, 0, 13))
    outline(cv); return cv

def gate_blade(seed=32):
    """one iris blade: a sickle of overlapping armour plates on a flesh sinew, gold on the cutting edge,
    a hooked tip with a lamp in its throat. Root up, tip down."""
    rng = np.random.default_rng(seed); cv = mk(64, 146)
    N = 7; ys = np.linspace(-62, 52, N + 1)
    cx = lambda y: 9 * math.sin((y + 62) / 114 * math.pi * 0.9) - 2      # the spine bows out to the right
    wd = lambda y: 12.5 - (y + 62) / 114 * 8                               # and narrows toward the tip
    # sinew along the inner (left) side
    sin_pts = [(cx(y) - wd(y) * 0.9 - 3, y) for y in ys] + [(cx(y), y) for y in ys[::-1]]
    sinew = P(cv, sin_pts); lump(cv, sinew, rng=rng)
    for k in range(N):
        y0, y1 = ys[k] - 2, ys[k + 1] + 1.5
        pts = [(cx(y0) - wd(y0), y0), (cx(y0) + wd(y0) * 0.75, y0 - 1.5), (cx(y1) + wd(y1) * 0.75, y1), (cx(y1) - wd(y1), y1 + 1.5)]
        m = P(cv, pts); rplate(cv, m, base=3 if k % 2 == 0 else 2)
        # a ridge down each plate and a vent on every other
        line(cv, [(cx(y0) + 1, y0 + 3), (cx(y1) + 1, y1 - 2)], STEEL[1], 1, shrink(m, 1))
        line(cv, [(cx(y0) + 2, y0 + 3), (cx(y1) + 2, y1 - 2)], STEEL[4], 1, shrink(m, 1))
        if k % 2: grille(cv, cx((y0 + y1) / 2) - wd(y0) * 0.7, (y0 + y1) / 2 - 2, wd(y0) * 0.6, 4, shrink(m, 1), 2)
        trim(cv, [pts[1], pts[2]], grow(m, 1), 1)
        rivets_on(cv, [(pts[0][0] + 2.5, y0 + 3)], m)
    # root socket with a hydraulic collar and a piston into the first plate
    col = P(cv, [(-13, -72), (11, -72), (13, -62), (-15, -62)]); rplate(cv, col, base=1)
    pipe(cv, [(-9, -66), (-8, -52)], np.ones((cv.h, cv.w), bool), 2)
    for x in (-7, 0, 7): glowdisc(cv, x, -67, 1.6, GOLD)
    # the hooked tip
    tx = cx(52)
    tip = P(cv, [(tx - 6, 50), (tx + 8, 49), (tx + 4, 62), (tx - 6, 72), (tx - 4, 61)]); rplate(cv, tip, base=4)
    trim(cv, [(tx + 8, 49), (tx + 4, 62), (tx - 6, 72)], grow(tip, 1), 1)
    glowdisc(cv, tx, 56, 2.6, CORE)
    for y in (-36, -6, 24): bead(cv, cx(y) - wd(y) - 1, y + 4, 2.2, sinew)
    outline(cv); return cv

def gate_petal(seed=33):
    """a pollen pod: a caged flesh seed hanging point-down, gold bands holding it"""
    rng = np.random.default_rng(seed); cv = mk(50, 78)
    pod = P(cv, [(0, -34), (12, -26), (17, -6), (14, 14), (5, 32), (0, 37), (-5, 32), (-14, 14), (-17, -6), (-12, -26)])
    mass(cv, [(0, -14, 13), (-4, 4, 11), (4, 8, 10), (0, 22, 8)], pod)
    # steel ribs over it
    for sx in (-1, 1):
        rib = P(cv, [(sx * 2, -34), (sx * 13, -24), (sx * 18, -4), (sx * 15, 12), (sx * 6, 31), (sx * 3, 30), (sx * 11, 11), (sx * 13, -5), (sx * 9, -22), (sx * 1, -30)])
        rplate(cv, rib, base=3, panel=False)
    for y, w in ((-20, 11), (0, 15), (18, 11)):
        band = P(cv, [(-w, y - 2), (w, y - 2), (w - 1, y + 2), (-w + 1, y + 2)]); cv.put(band, GOLD[3]); cv.put(band & ~shift(band, 0, 1), GOLD[4]); cv.put(band & ~shift(band, 0, -1), GOLD[1])
    cap = P(cv, [(-7, -38), (7, -38), (9, -31), (-9, -31)]); rplate(cv, cap, base=2)
    glowdisc(cv, 0, 6, 3.4, CORE)
    outline(cv); return cv

def limb(cv, path, w0, w1, n, base=(3, 2), gold=True, ridge=True, rivet_=True):
    """a segmented armoured limb along a polyline: n overlapping plates, tapering from w0 to w1, each with a
    ridge, a gold edge on the outer side and a rivet, so it reads as jointed steel. Returns the union mask."""
    path = np.array(path, float); seg = np.hypot(*np.diff(path, axis=0).T); L = np.concatenate([[0], np.cumsum(seg)])
    def at(u):
        d = u * L[-1]; i = min(len(seg) - 1, np.searchsorted(L, d, side='right') - 1); f = (d - L[i]) / max(seg[i], 1e-6)
        p = path[i] + (path[i + 1] - path[i]) * f; t = (path[i + 1] - path[i]) / max(seg[i], 1e-6); return p, t
    allm = np.zeros((cv.h, cv.w), bool)
    for k in range(n):
        u0, u1 = max(0, k / n - 0.02), min(1, (k + 1) / n + 0.01)
        (p0, t0), (p1, t1) = at(u0), at(u1); w_0 = w0 + (w1 - w0) * u0; w_1 = w0 + (w1 - w0) * u1
        n0 = np.array([-t0[1], t0[0]]); n1 = np.array([-t1[1], t1[0]])
        pts = [tuple(p0 + n0 * w_0), tuple(p1 + n1 * w_1 * 0.92), tuple(p1 - n1 * w_1 * 0.92), tuple(p0 - n0 * w_0)]
        m = P(cv, pts); rplate(cv, m, base=base[k % 2]); allm |= m
        if ridge: line(cv, [tuple(p0 + t0 * 2), tuple(p1 - t1 * 1)], STEEL[4], 1, shrink(m, 1))
        if gold: trim(cv, [pts[0], pts[1]], grow(m, 1), 1)
        if rivet_ and w_0 > 4: rivets_on(cv, [tuple(p0 - n0 * (w_0 - 2.5) + t0 * 2.5)], m)
    return allm

# ======================= the Hive Matriarch: an armoured queen on a glowing brood sac =======================
def m_body(seed=41):
    rng = np.random.default_rng(seed); cv = mk(235, 189)
    # the brood sac behind everything: a wide flesh mass with eggs glowing through it
    sac = cv.cover(lambda X, Y: (X / 70) ** 2 + ((Y - 16) / 52) ** 2 <= 1)
    mass(cv, [(-40, 10, 30), (40, 10, 30), (0, 30, 36), (-22, 44, 22), (22, 44, 22), (0, -2, 28)], sac)
    for (x, y, r) in [(-46, 18, 5), (46, 18, 5), (-28, 42, 4.5), (28, 42, 4.5), (-58, 0, 3.5), (58, 0, 3.5), (-14, 56, 3.5), (14, 56, 3.5)]:
        glowdisc(cv, x, y, r, ACID)
    # four limbs: two sweep up and out like horns, two curl down beside the maw
    for sx in (-1, 1):
        limb(cv, [(sx * 18, -30), (sx * 52, -58), (sx * 92, -66), (sx * 112, -50)], 11, 4, 7)
        limb(cv, [(sx * 22, -6), (sx * 62, -20), (sx * 98, -10), (sx * 110, 12)], 10, 4, 6)
        limb(cv, [(sx * 20, 22), (sx * 50, 40), (sx * 70, 70), (sx * 62, 92)], 10, 3.5, 6)
        # hex shoulder plates where the limbs meet the body
        for (hx_, hy_, r) in ((sx * 30, -26, 12), (sx * 32, 12, 11)):
            m = P(cv, reg(6, r, 0, hx_, hy_)); rplate(cv, m, base=3); cv.put(P(cv, reg(6, r * 0.45, 0, hx_, hy_)), STEEL[1]); glowdisc(cv, hx_, hy_, r * 0.28, ACID)
    # the thorax: a stack of plates down the middle, each a little narrower, honeycomb grilles between ridges
    for k, (y, w) in enumerate([(-76, 14), (-58, 22), (-38, 27), (-16, 29), (6, 28), (26, 24), (44, 18)]):
        h = 21
        m = P(cv, [(-w, y), (w, y), (w - 3, y + h), (-w + 3, y + h)]); rplate(cv, m, base=3 if k % 2 == 0 else 2)
        trim(cv, [(-w + 1, y + 1), (w - 1, y + 1)], m, 1)
        for c in range(-w + 7, w - 6, 7):
            hexm = P(cv, reg(6, 3.2, 0, c, y + 11)) & shrink(m, 2); cv.put(hexm, DARK); cv.put(hexm & ~shift(hexm, 0, 1), STEEL[4])
            if (c + k) % 3 == 0: glowdisc(cv, c, y + 11, 1.4, ACID)
    spine = P(cv, [(-2, -80), (2, -80), (2, 22), (-2, 22)]); rplate(cv, spine, base=4, bevel=False)
    # crown: three gold-tipped spikes on the head plate
    for sx, h in ((-1, 14), (0, 20), (1, 14)):
        sp = P(cv, [(sx * 10 - 3, -78), (sx * 10 + 3, -78), (sx * 12, -78 - h)]); rplate(cv, sp, base=4); dot(cv, sx * 12, -76 - h, GOLD[4])
    # the maw socket (the maw itself is its own sprite, drawn on top)
    sock = disc(cv, 0, 41, 17); cv.put(sock, OL); cv.put(shrink(sock, 1), DARK)
    trim(cv, [(math.cos(a) * 17.5, 41 + math.sin(a) * 17.5) for a in np.linspace(0, TAU, 40)], grow(sock, 1) & ~shrink(sock, 1), 1)
    for a in np.linspace(0.2, TAU, 6, endpoint=False):
        thin_vein(cv, [(math.cos(a) * 18, 41 + math.sin(a) * 18), (math.cos(a + 0.2) * 34, 41 + math.sin(a + 0.2) * 30)], sac & ~sock)
    outline(cv); return cv

def m_claw(seed=42):
    """the left claw: shoulder joint at the top, a jointed arm, and a pincer of two hooked blades at the bottom"""
    rng = np.random.default_rng(seed); cv = mk(95, 157)
    shoulder = disc(cv, 2, -64, 13); rplate(cv, shoulder, base=2); cv.put(disc(cv, 2, -64, 6), STEEL[1]); glowdisc(cv, 2, -64, 3.5, ACID)
    # hydraulic piston behind the arm
    arm = limb(cv, [(2, -54), (-8, -20), (-6, 12), (2, 34)], 11, 8, 5)
    # wrist block with a hex lamp
    wr = P(cv, reg(6, 11, math.pi / 6, 2, 38)); rplate(cv, wr, base=3); glowdisc(cv, 2, 38, 3, CORE)
    # the pincer: an outer hooked blade and a shorter inner one, gold on both cutting edges
    outer = P(cv, [(-10, 40), (6, 46), (0, 64), (-14, 80), (-32, 76), (-18, 62)]); rplate(cv, outer, base=4)
    inner = P(cv, [(6, 42), (18, 46), (28, 62), (20, 78), (12, 62)]); rplate(cv, inner, base=3)
    trim(cv, [(-16, 60), (-26, 70)], grow(outer, 1), 1); trim(cv, [(10, 60), (14, 74)], grow(inner, 1), 1)
    for (x, y) in ((-20, 70), (16, 70)): dot(cv, x, y, STEEL[5])
    mass(cv, [(-2, 48, 4), (6, 50, 3.5)], grow(wr, 3) & ~wr & ~outer & ~inner)
    outline(cv); return cv

def m_maw(open_=False, seed=43):
    """the maw: an armoured hex iris; open, its six shutters part on a ring of teeth around a lit throat"""
    rng = np.random.default_rng(seed); cv = mk(80, 76)
    rim = P(cv, reg(6, 34, math.pi / 6)); rplate(cv, rim, base=2)
    trim_poly(cv, reg(6, 30, math.pi / 6), rim, 1)
    hole = P(cv, reg(6, 27, math.pi / 6))
    cv.put(hole, DARK)
    if open_:
        throat = disc(cv, 0, 0, 22); mass(cv, [(0, 0, 22)], throat, ramp=FLESH)
        for i in range(12):
            a = i * TAU / 12; tooth = P(cv, rot([(19, -3), (19, 3), (11, 0)], a)); cv.put(tooth, BONE[3]); cv.put(tooth & ~shift(tooth, -1, -1), BONE[4])
        glowdisc(cv, 0, 0, 9, CORE)
        for i in range(6):
            a = i * TAU / 6 + math.pi / 6; sh = P(cv, rot([(24, -11), (30, -14), (30, 14), (24, 11)], a)) & hole; rplate(cv, sh, base=1)
    else:
        for i in range(6):
            a = i * TAU / 6
            sh = P(cv, rot([(0, 0), (28, -15), (28, 15)], a)) & hole; sh &= ~line(cv, [(0, 0), (math.cos(a + math.pi / 6) * 30, math.sin(a + math.pi / 6) * 30)], None, 1)
            rplate(cv, sh, base=3 if i % 2 else 2)
        glowdisc(cv, 0, 0, 4, ACID)
    for (x, y) in reg(6, 31, 0): rivet(cv, x, y)
    outline(cv); return cv

# ======================= the Loom: an octagonal frame strung with threads of light =======================
def thread(cv, a, b, ramp=ICE):
    m = line(cv, [a, b], None, 2); cv.put(m, ramp[3]); cv.put(line(cv, [a, b], None, 1), ramp[5]); return m
def iris_eye(cv, x, y, r, ramp):
    m = disc(cv, x, y, r); cv.put(m, ramp[1])
    d = np.hypot(cv.x - x, cv.y - y) / r
    cv.put(m & (d < 0.85), ramp[3]); cv.put(m & (d < 0.6), ramp[4]); cv.put(m & ~shrink(m), ramp[0])
    s_ = cv.cover(lambda X, Y: ((X - x) / (r * 0.18)) ** 2 + ((Y - y) / (r * 0.75)) ** 2 <= 1); cv.put(s_, ramp[0])
    dot(cv, x - r * 0.4, y - r * 0.45, ramp[5]); dot(cv, x - r * 0.4 + 1, y - r * 0.45, ramp[5])

def loom_ring(seed=51):
    rng = np.random.default_rng(seed); cv = mk(216, 216); a0 = math.pi / 8; R = 96
    V = reg(8, R, 0)
    # threads first, so the frame sits on top of them: a star of warp threads joining every third vertex
    for i in range(8): thread(cv, V[i], V[(i + 3) % 8])
    # the frame: eight beams, each a long plate with a conduit and a gold edge
    for i in range(8):
        a, b = V[i], V[(i + 1) % 8]
        dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy); nx, ny = -dy / L, dx / L
        # inward normal points to centre
        if nx * (a[0] + b[0]) + ny * (a[1] + b[1]) > 0: nx, ny = -nx, -ny
        beam = P(cv, [(a[0] - nx * 5, a[1] - ny * 5), (b[0] - nx * 5, b[1] - ny * 5), (b[0] + nx * 6, b[1] + ny * 6), (a[0] + nx * 6, a[1] + ny * 6)])
        rplate(cv, beam, base=2 if i % 2 else 3)
        trim(cv, [(a[0] - nx * 4, a[1] - ny * 4), (b[0] - nx * 4, b[1] - ny * 4)], beam, 1)
        thread(cv, (a[0] + nx * 2.5, a[1] + ny * 2.5), (b[0] + nx * 2.5, b[1] + ny * 2.5))
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        grille(cv, mx - 4, my - 2, 8, 4, shrink(beam, 1), 2)
    # the shuttle housings at each vertex: a raised octagon block with a lit bobbin
    for i, (x, y) in enumerate(V):
        hb = P(cv, reg(8, 11, a0, x, y)); rplate(cv, hb, base=4 if i % 2 else 3)
        cv.put(P(cv, reg(8, 6, a0, x, y)), STEEL[1]); glowdisc(cv, x, y, 3.6, ICE if i % 2 else GOLD)
        for (rx, ry) in reg(4, 8.5, math.pi / 4, x, y): rivet(cv, rx, ry)
    # four spokes reach in from alternate vertices and stop short of the core, with heddle hooks at the ends
    for i in range(0, 8, 2):
        x, y = V[i]; a = math.atan2(y, x)
        sp = limb(cv, [(math.cos(a) * 84, math.sin(a) * 84), (math.cos(a) * 52, math.sin(a) * 52)], 5, 3, 3, gold=False)
        hx_, hy_ = math.cos(a) * 49, math.sin(a) * 49; glowdisc(cv, hx_, hy_, 3, GOLD)
    # flesh caught in the threads at two corners
    for i in (1, 5):
        x, y = V[i]; mass(cv, [(x * 0.8, y * 0.8, 6), (x * 0.74, y * 0.74, 4.5)], disc(cv, x * 0.78, y * 0.78, 9) & ~cv.solid | disc(cv, x * 0.8, y * 0.8, 7))
    outline(cv); return cv

def loom_core(seed=52, z=None, turn=0.0):
    # Dec 6 (art rule 1, one pixel size): z draws it at another texel size. The Lens shows this core at half the
    # Loom's size, so it gets its own copy drawn at half (st_lens) instead of the Loom's shrunk to half-size pixels.
    # turn draws the ring turned by that angle (the eye stays upright), for the Lens's turn frames: drawn on the grid
    # from the shapes, still lit from the top left, rather than the finished pixels turned by the canvas.
    rng = np.random.default_rng(seed); cv = mk(92, 92) if z is None else Canvas(int(92 * z) + 2, int(92 * z) + 2, z); a0 = math.pi / 8 + turn
    # eight pointed vanes behind, turned half a step from the body
    for i in range(8):
        a = i * TAU / 8 + turn; v = P(cv, rot([(26, -6), (43, 0), (26, 6)], a)); rplate(cv, v, base=2); dot(cv, math.cos(a) * 39, math.sin(a) * 39, GOLD[4])
    body = P(cv, reg(8, 30, a0)); rplate(cv, body, base=3)
    trim_poly(cv, reg(8, 26, a0), body, 1)
    for i in range(8):
        m = seg_poly(cv, 8, i, 19, 25, a0, gap=1); rplate(cv, m, base=2 if i % 2 else 4)
    sock = P(cv, reg(8, 18, a0)); cv.put(sock, DARK)
    iris_eye(cv, 0, 0, 14, ICE)
    for (x, y) in reg(8, 28, turn): rivet(cv, x, y)
    outline(cv); return cv

# ======================= the Corona: a caged star =======================
def sun_orb(cv, r, rng):
    m = disc(cv, 0, 0, r); d = np.hypot(cv.x + r * 0.25, cv.y + r * 0.3) / r
    # granulation: a noisy height on the band edges so the surface boils in hard steps
    n = np.zeros((cv.h, cv.w));
    for _ in range(18):
        x, y, rr = rng.uniform(-r, r), rng.uniform(-r, r), rng.uniform(r * 0.15, r * 0.35)
        n += np.exp(-((cv.x - x) ** 2 + (cv.y - y) ** 2) / (rr * rr)) * rng.uniform(-0.12, 0.12)
    d = d + n
    for k, th in enumerate((1.25, 1.0, 0.75, 0.48, 0.22)): cv.put(m & (d < th), SUN[k + 1])
    cv.put(m & ~shrink(m), SUN[0]); return m

def cor_core(seed=61):
    rng = np.random.default_rng(seed); cv = mk(164, 164)
    # twelve heat vanes radiating out, alternating long and short, each a steel fin with a gold edge
    for i in range(12):
        a = i * TAU / 12 + 0.12; L = 78 if i % 2 == 0 else 64
        fin = P(cv, rot([(40, -7), (L - 6, -5), (L, 0), (L - 6, 5), (40, 7)], a)); rplate(cv, fin, base=2 if i % 2 else 3)
        line(cv, rot([(44, 0), (L - 8, 0)], a), SUN[3], 1, shrink(fin, 1))
        trim(cv, rot([(40, -6), (L - 6, -4.5)], a), grow(fin, 1), 1)
    # the cage ring: a dodecagon collar of plates with vents glowing from the heat inside
    for i in range(12):
        m = seg_poly(cv, 12, i, 38, 48, 0, gap=1); rplate(cv, m, base=3 if i % 2 else 2)
        ma = (i + 0.5) * TAU / 12; glowdisc(cv, math.cos(ma) * 43, math.sin(ma) * 43, 2, SUN)
    sun_orb(cv, 37, rng)
    # gimbal bands across the star: two steel straps crossing, riveted where they meet the collar
    for a in (0.5, -0.7):
        st = P(cv, rot([(-38, -3), (38, -3), (38, 3), (-38, 3)], a)) & disc(cv, 0, 0, 39); rplate(cv, st, base=2)
        line(cv, rot([(-36, -1), (36, -1)], a), STEEL[4], 1, st)
        for sx in (-1, 1): rivet(cv, *rot([(sx * 34, 0)], a)[0])
    hub = P(cv, reg(6, 8, 0)); rplate(cv, hub, base=4); glowdisc(cv, 0, 0, 3.5, SUN)
    outline(cv); return cv

def cor_seg(seed=62):
    """one shield segment of the corona's ring: an arched plate, spikes along its outer edge, vents and a lamp"""
    rng = np.random.default_rng(seed); cv = mk(111, 80)
    arch = cv.cover(lambda X, Y: (np.hypot(X, Y + 90) < 118) & (np.hypot(X, Y + 90) > 78) & (np.abs(np.arctan2(X, Y + 90)) < 0.42))
    rplate(cv, arch, base=3, panel=True)
    inner = cv.cover(lambda X, Y: (np.hypot(X, Y + 90) < 104) & (np.hypot(X, Y + 90) > 92) & (np.abs(np.arctan2(X, Y + 90)) < 0.34))
    rplate(cv, inner, base=2)
    for a in np.linspace(-0.3, 0.3, 7):
        x, y = math.sin(a) * 98, math.cos(a) * 98 - 90
        v = disc(cv, x, y, 2.4) & inner; cv.put(v, SUN[3]); dot(cv, x, y, SUN[5])
    for a in np.linspace(-0.36, 0.36, 5):
        sp = P(cv, [(math.sin(a - 0.03) * 117, math.cos(a - 0.03) * 117 - 90), (math.sin(a + 0.03) * 117, math.cos(a + 0.03) * 117 - 90), (math.sin(a) * 134, math.cos(a) * 134 - 90)])
        rplate(cv, sp, base=4); dot(cv, math.sin(a) * 131, math.cos(a) * 131 - 90, GOLD[4])
    trim(cv, [(math.sin(a) * 80, math.cos(a) * 80 - 90) for a in np.linspace(-0.4, 0.4, 20)], grow(arch, 1), 1)
    glowdisc(cv, 0, 20, 4.5, SUN)
    # drawn with the spikes down; the game wants the outer edge up (local -y points away from the star)
    cv.px = cv.px[::-1].copy(); cv.solid = cv.solid[::-1].copy()
    outline(cv); return cv

# ======================= the Choir: an organ yoke with three singing heads =======================
def organ_pipe(cv, x, y_top, y_bot, w, base=3):
    m = P(cv, [(x - w, y_top), (x + w, y_top), (x + w, y_bot), (x - w, y_bot)]); rplate(cv, m, base=base, bevel=True)
    # a gold collar near the top, and the pipe's mouth: a dark notch with a sea-green glow inside
    band = P(cv, [(x - w, y_top + 3), (x + w, y_top + 3), (x + w, y_top + 5), (x - w, y_top + 5)]); cv.put(band, GOLD[3]); cv.put(band & ~shift(band, 0, 1), GOLD[4])
    mo = P(cv, [(x - w + 1.5, y_bot - 9), (x + w - 1.5, y_bot - 9), (x, y_bot - 4)]); cv.put(mo, SEA[3]); cv.put(mo & ~shift(mo, 0, -1), SEA[5])
    line(cv, [(x - w + 1, y_top + 7), (x - w + 1, y_bot - 11)], STEEL[5], 1, m)
    return m

def choir_body(seed=71):
    rng = np.random.default_rng(seed); cv = mk(216, 122)
    # the heart chamber hangs under the yoke: flesh in a steel cradle
    mass(cv, [(0, 30, 22), (-16, 22, 14), (16, 22, 14)], cv.cover(lambda X, Y: (X / 30) ** 2 + ((Y - 24) / 26) ** 2 <= 1))
    for a in (0.9, 1.6, 2.3): thin_vein(cv, [(math.cos(a) * 10, 24 + math.sin(a) * 8), (math.cos(a) * 26, 26 + math.sin(a) * 22)], cv.solid)
    # two banks of organ pipes rising from the yoke, tallest in the middle, stepping down to the wing tips
    for sx in (-1, 1):
        for i in range(7):
            x = sx * (14 + i * 9.5); top = -50 + i * 6 + (i % 2) * 3; organ_pipe(cv, x, top, -4 + i * 2.5, 3.6, base=3 if i % 2 else 2)
    organ_pipe(cv, 0, -56, -2, 5, base=4)
    # the yoke: a long swept crest of plates across the pipe roots, gold along its upper edge
    for sx in (-1, 1):
        yk = [(sx * 6, -10), (sx * 60, -8), (sx * 100, -20), (sx * 106, -12), (sx * 70, 6), (sx * 8, 10)]
        m = P(cv, yk); rplate(cv, m, base=3, panel=True)
        trim(cv, [yk[0], yk[1], yk[2]], grow(m, 1), 1)
        for k in range(4):
            gx = sx * (20 + k * 18); grille(cv, gx - 4, -4 + k * 0.5, 8, 6, shrink(m, 1), 3)
        glowdisc(cv, sx * 102, -16, 2.4, SEA)
        rivets_on(cv, [(sx * (14 + k * 12), 5) for k in range(6)], m)
    hub = P(cv, reg(8, 13, math.pi / 8, 0, 0)); rplate(cv, hub, base=4); glowdisc(cv, 0, 0, 5.5, SEA)
    trim_poly(cv, reg(8, 13.5, math.pi / 8), grow(hub, 1), 1)
    outline(cv); return cv

def choir_head(seed=72):
    """a singer: a hooded shield of a helmet, two eye slits, a mouth of vertical reeds over a lit throat"""
    rng = np.random.default_rng(seed); cv = mk(80, 96)
    hood = [(0, -44), (20, -36), (28, -12), (24, 18), (12, 38), (0, 44), (-12, 38), (-24, 18), (-28, -12), (-20, -36)]
    m = P(cv, hood); rplate(cv, m, base=2, panel=False)
    face = [(0, -34), (14, -28), (19, -8), (16, 14), (8, 30), (0, 34), (-8, 30), (-16, 14), (-19, -8), (-14, -28)]
    f = P(cv, face); rplate(cv, f, base=3)
    trim(cv, face[:6], grow(f, 1) & ~shrink(f, 1), 1); trim(cv, face[5:] + [face[0]], grow(f, 1) & ~shrink(f, 1), 1)
    for sx in (-1, 1):
        sl = P(cv, [(sx * 4, -16), (sx * 14, -18), (sx * 13, -13), (sx * 5, -12)]); cv.put(sl, OL); cv.put(shrink(sl, 1) | (sl & shift(sl, 0, 1) & ~shift(sl, 0, -1)), SEA[4])
    throat = P(cv, [(-9, -4), (9, -4), (7, 22), (0, 27), (-7, 22)]); cv.put(throat, SEA[2]); cv.put(throat & cv.cover(lambda X, Y: (np.abs(X) < 4) & (Y > 0) & (Y < 18)), SEA[4])
    for x in range(-7, 8, 3): line(cv, [(x, -4), (x * 0.8, 22)], STEEL[3], 1, throat); line(cv, [(x + 1, -4), (x * 0.8 + 1, 22)], STEEL[1], 1, throat)
    for sx in (-1, 1):
        pp = organ_pipe(cv, sx * 9, -50, -36, 2.4, base=3)
    outline(cv); return cv

# ======================= the Root: a cut heart-stone in a clawed collar =======================
def root_core(seed=81):
    """a dodecagonal collar of twelve blocks gripping a hexagonal heart-stone with six claws, roots over the steel"""
    rng = np.random.default_rng(seed); cv = mk(195, 195); N = 12; a0 = math.pi / 12
    cv.put(P(cv, reg(N, 92, a0)), STEEL[0])
    for i in range(N): rplate(cv, seg_poly(cv, N, i, 64, 90, a0, gap=2), base=2 + (i % 2), panel=False)
    for i in range(N):
        ma = a0 + (i + 0.5) * TAU / N
        if i % 2: grille(cv, math.cos(ma) * 78 - 4, math.sin(ma) * 78 - 2, 8, 4, P(cv, reg(N, 88, a0)) & ~P(cv, reg(N, 68, a0)), 2)
        else: glowdisc(cv, math.cos(ma) * 78, math.sin(ma) * 78, 2.8, VIOLET)
    trim_poly(cv, reg(N, 65, a0), grow(P(cv, reg(N, 64, a0)), 2), 2)
    vm = P(cv, reg(N, 90, a0)) & ~P(cv, reg(N, 62, a0))
    for i in range(6):
        a = i * TAU / 6 + 0.25; veins(cv, rng, math.cos(a) * 62, math.sin(a) * 62, a, 34, 2, 1, vm, depth=1)
    cv.put(P(cv, reg(N, 62, a0)), DARK)
    # the stone: a six-sided cut gem standing point-up, a smaller table gem turned a half step on top
    gem(cv, reg(6, 58, -math.pi / 2), VIOLET)
    gem(cv, reg(6, 26, 0), [VIOLET[1], VIOLET[2], VIOLET[3], VIOLET[4], VIOLET[5], VIOLET[5]])
    for i in range(6):
        a = -math.pi / 2 + i * TAU / 6
        pr = P(cv, rot([(70, -7), (70, 7), (54, 3), (49, 0), (54, -3)], a)); rplate(cv, pr, base=4)
        dot(cv, math.cos(a) * 51, math.sin(a) * 51, GOLD[4])
    glowdisc(cv, 0, 0, 7, CORE)
    outline(cv); return cv

def root_petal(seed=82):
    """a crystal lance in a steel sheath: the cap (pivot) at the top, the blade growing down from it"""
    rng = np.random.default_rng(seed); cv = mk(75, 164)
    blade = [(0, -46), (14, -30), (18, 10), (12, 50), (0, 78), (-12, 50), (-18, 10), (-14, -30)]
    gem(cv, blade, VIOLET)
    line(cv, [(0, -40), (0, 70)], VIOLET[5], 1, shrink(P(cv, blade), 2))
    # the sheath: two side rails and a riveted cap with a lamp
    for sx in (-1, 1):
        rail = P(cv, [(sx * 12, -54), (sx * 20, -50), (sx * 22, -10), (sx * 17, -6), (sx * 15, -42)]); rplate(cv, rail, base=3)
        trim(cv, [(sx * 20, -50), (sx * 22, -10)], grow(rail, 1), 1)
    cap = P(cv, [(-15, -76), (15, -76), (19, -52), (-19, -52)]); rplate(cv, cap, base=2, panel=False)
    grille(cv, -9, -72, 18, 8, shrink(cap, 1), 3)
    glowdisc(cv, 0, -58, 3.2, VIOLET)
    rivets_on(cv, [(-14, -55), (13, -55)], cap)
    thin_vein(cv, [(-17, -52), (-14, -30), (-16, -12)], grow(P(cv, blade), 2) & ~P(cv, blade) | (cv.solid & ~cap))
    outline(cv); return cv

# ======================= the Tesseract: squares inside squares =======================
def cube(cv, s, ramp=VIOLET):
    """an isometric cube of light: top, left and right faces in three tones"""
    h = s * 0.5
    top = P(cv, [(0, -s), (s * 0.87, -h), (0, 0), (-s * 0.87, -h)]); lf = P(cv, [(-s * 0.87, -h), (0, 0), (0, s), (-s * 0.87, h)]); rt = P(cv, [(0, 0), (s * 0.87, -h), (s * 0.87, h), (0, s)])
    cv.put(top, ramp[4]); cv.put(lf, ramp[3]); cv.put(rt, ramp[2])
    for a, b in (((0, -s), (s * 0.87, -h)), ((0, 0), (0, s)), ((-s * 0.87, -h), (0, 0)), ((0, 0), (s * 0.87, -h))): line(cv, [a, b], ramp[5], 1)
    m = top | lf | rt; cv.put(m & ~shrink(m), ramp[0]); return m

def tess_core(seed=91):
    rng = np.random.default_rng(seed); cv = mk(111, 111)
    # outer square frame on the diagonal, a square frame on the axes inside it, a cube of light in the middle
    outer = P(cv, reg(4, 54, math.pi / 4)) & ~P(cv, reg(4, 40, math.pi / 4))
    for i in range(4):
        m = seg_poly(cv, 4, i, 40, 54, math.pi / 4, gap=2); rplate(cv, m, base=2 + i % 2, panel=True)
    for (x, y) in reg(4, 47, math.pi / 4): b = P(cv, reg(4, 7, 0, x, y)); rplate(cv, b, base=4); glowdisc(cv, x, y, 2.4, VIOLET)
    inner_ring = P(cv, reg(4, 38, 0)) & ~P(cv, reg(4, 27, 0))
    for i in range(4):
        m = seg_poly(cv, 4, i, 27, 38, 0, gap=2); rplate(cv, m, base=3 + (i % 2) * -1)
    trim_poly(cv, reg(4, 27.5, 0), grow(P(cv, reg(4, 27, 0)), 1) & ~shrink(P(cv, reg(4, 27, 0)), 1), 1)
    for (x, y) in reg(4, 32, math.pi / 4): rivet(cv, x, y)
    cv.put(P(cv, reg(4, 27, 0)), DARK)
    # light threads joining the corners of the two frames: the fold between them
    for (a, b) in zip(reg(4, 40, math.pi / 4), reg(4, 27, math.pi / 4)): thread(cv, a, b, VIOLET)
    cube(cv, 16)
    outline(cv); return cv

def tess_node(seed=92):
    rng = np.random.default_rng(seed); cv = mk(54, 54)
    br = P(cv, reg(4, 24, math.pi / 4)) & ~P(cv, reg(4, 16, math.pi / 4))
    for i in range(4): rplate(cv, seg_poly(cv, 4, i, 16, 24, math.pi / 4, gap=2), base=3 - i % 2)
    gem(cv, [(0, -15), (11, 0), (0, 15), (-11, 0)], VIOLET)
    for (x, y) in reg(4, 20, math.pi / 4): dot(cv, x, y, VIOLET[5])
    outline(cv); return cv

# ======================= the First Graft: your own jet, the first one the hive took =======================
FG_BASE = os.path.join(os.path.dirname(__file__), 'fg_base.png')
def fg_ship(seed=101):
    """the player's jet drawn large (the clean First Graft art, kept in fg_base.png) and wholly possessed: flesh
    bursting from the seed socket along the wing roots and down the spine, veins over every plate, bone spurs
    through the wings, and the graft's eye where the socket was. Nose up; the game turns it to face you."""
    from PIL import Image
    base = np.array(Image.open(FG_BASE).convert('RGBA'))[::2, ::2]
    h, w = base.shape[:2]; rng = np.random.default_rng(seed)
    cv = Canvas(w, h); hull = base[..., 3] > 0
    cv.px[:] = base; cv.solid[:] = hull
    for sx in (1, -1):
        # a continuous ridge of flesh along each wing root, thick at the socket and thinning outward
        mass(cv, [(sx * (12 + k * 5), 8 + k * 4.5, 8.5 - k * 0.9) for k in range(7)], hull)
        mass(cv, [(sx * 14, 30, 5), (sx * 19, 37, 4), (sx * 24, 44, 3)], hull)
        for k, (x, y, a) in enumerate([(sx * 40, 34, -0.8), (sx * 30, 24, -1.1), (sx * 36, 42, -0.6)]):
            L = 9 - k * 1.5; tip = (x + sx * math.cos(a) * L, y + math.sin(a) * L)
            sp = P(cv, [(x - 1.5, y + 1.2), (x + 1.5, y - 1.2), tip]); cv.put(sp, BONE[3]); cv.put(sp & ~shift(sp, 1, 1), BONE[4]); cv.put(sp & ~shift(sp, -1, -1), BONE[1])
        for (x0, y0, a0) in ((sx * 30, 26, (0.3 if sx > 0 else math.pi - 0.3)), (sx * 8, -12, -math.pi / 2 + sx * 0.25)):
            veins(cv, rng, x0, y0, a0, 24, 1, sx, hull)
    mass(cv, [(0, 22, 7), (-3, 30, 6), (3, 36, 5.5), (0, 44, 4.5), (-2, 52, 3.5)], hull)
    mass(cv, [(0, 5, 16), (-10, -4, 7), (10, -2, 7), (-12, 12, 6), (12, 14, 6)], hull | disc(cv, 0, 5, 17))
    eye(cv, 0, 5, 10.5)
    for a in (-2.3, -1.57, -0.85): thin_vein(cv, [(math.cos(a) * 15, 5 + math.sin(a) * 15), (math.cos(a) * 20, -14 + math.sin(a) * 26)], hull)
    outline(cv); return cv

ALL = {'fg_ship': fg_ship, 'root_core': root_core, 'root_petal': root_petal, 'tess_core': tess_core, 'tess_node': tess_node, 'choir_body': choir_body, 'choir_head': choir_head, 'cor_core': cor_core, 'cor_seg': cor_seg, 'loom_ring': loom_ring, 'loom_core': loom_core, 'gate_core': gate_core, 'gate_blade': gate_blade, 'gate_petal': gate_petal, 'm_body': m_body, 'm_claw': m_claw, 'm_maw_closed': m_maw, 'm_maw_open': lambda: m_maw(True)}

# ======================= Stage 3-5 regulars (one texel per game unit at enemy scale) =======================
def membrane(cv, m, root=(0, 0), ramp=SUN):
    """a lit wing membrane: dark at the root, banded brighter toward the edge, a dark rim, a lit upper edge"""
    d = np.hypot(cv.x - root[0], cv.y - root[1]); dm = d[m].max() if m.any() else 1
    cv.put(m, ramp[1]); cv.put(m & (d > dm * 0.35), ramp[2]); cv.put(m & (d > dm * 0.7), ramp[3])
    cv.put(m & ~shrink(m), ramp[0]); cv.put(m & ~shift(m, 0, 1) & shrink(grow(m), 1), ramp[4])

def moth(seed=111):
    rng = np.random.default_rng(seed); cv = Canvas(78, 50)
    for sx in (1, -1):
        up = [(sx * 4, -6), (sx * 20, -18), (sx * 36, -20), (sx * 38, -12), (sx * 26, 2), (sx * 6, 4)]
        lo = [(sx * 4, 2), (sx * 22, 6), (sx * 30, 16), (sx * 22, 22), (sx * 6, 12)]
        for pts in (up, lo):
            m = P(cv, pts); membrane(cv, m, pts[0])
            for k in range(1, 4):   # struts radiating from the root, steel with gold caps
                tx = pts[0][0] + (pts[k + 1][0] - pts[0][0]) * 0.95; ty = pts[0][1] + (pts[k + 1][1] - pts[0][1]) * 0.95
                line(cv, [pts[0], (tx, ty)], STEEL[3], 1, m); dot(cv, tx, ty, GOLD[4])
            cv.put(grow(m) & ~m & ~cv.solid, OL)
        frame = line(cv, [up[0], up[1], up[2], up[3]], STEEL[4], 1)
        glowdisc(cv, sx * 33, -15, 1.6, SUN)
    body = P(cv, [(0, -22), (5, -14), (6, 6), (4, 18), (0, 24), (-4, 18), (-6, 6), (-5, -14)]); plate(cv, body, base=3, panel=False)
    for y in (-8, 2, 12): line(cv, [(-4, y), (4, y)], STEEL[1], 1, body)
    glowdisc(cv, 0, -4, 2.6, SUN); mass(cv, [(0, 14, 3), (-1, 18, 2)], body)
    outline(cv); return cv

def mine(seed=112):
    cv = Canvas(38, 38)
    for i in range(8):
        a = i * TAU / 8; sp = P(cv, rot([(10, -3), (17.5, 0), (10, 3)], a)); plate(cv, sp, base=4 if i % 2 else 3, panel=False)
    body = P(cv, reg(8, 11.5, math.pi / 8)); plate(cv, body, base=2, panel=False)
    for i in range(8): rplate(cv, seg_poly(cv, 8, i, 6.5, 11, math.pi / 8, gap=1), base=3 if i % 2 else 2, bevel=False)
    glowdisc(cv, 0, 0, 4.4, GOLD)
    outline(cv); return cv

def weaver(seed=113):
    """v36: a spinneret craft. A segmented steel body (head, thorax, a banded abdomen) on four jointed legs, side
    nacelles that spin the thread, a ring of amber eyes, a glowing spool in the thorax and a hot spinneret at the
    tail, with the graft's flesh in the joints."""
    rng = np.random.default_rng(seed); cv = Canvas(46, 54)
    # legs first, so the body plates sit over their roots: armoured segments bent at a knee, a hooked dark tip
    for sx in (1, -1):
        for pts in ([(4, -6), (12, -11), (17, -18), (16, -23)], [(5, 9), (13, 12), (18, 18), (17, 23)]):
            p = [(sx * x, y) for x, y in pts]
            limb(cv, p[:3], 2.0, 1.3, 2, base=(3, 2), gold=False, ridge=False, rivet_=False)
            line(cv, p[2:], STEEL[1], 1); dot(cv, *p[3], OL); dot(cv, *p[1], GOLD[4]); dot(cv, *p[2], STEEL[5])
    # side nacelles: a riveted pod with a gold collar, cooling fins and an amber emitter the thread comes off
    for sx in (1, -1):
        nac = P(cv, [(sx * 7, -5), (sx * 14, -7), (sx * 18, -2), (sx * 17, 6), (sx * 9, 7)]); rplate(cv, nac, base=2)
        trim(cv, [(sx * 8, -5), (sx * 14, -7)], grow(nac, 1), 1)
        for fy in (-1, 1.5, 4): line(cv, [(sx * 10, fy), (sx * 14.5, fy)], STEEL[0], 1, shrink(nac, 1))
        cv.put(disc(cv, sx * 16.2, 1, 2.6), OL); glowdisc(cv, sx * 16.2, 1, 1.9, SUN)
        rivet(cv, sx * 10, -4); rivet(cv, sx * 11, 5)
    # abdomen: four overlapping bands narrowing to the tail, a dorsal ridge, vents and rivet pairs
    for i, (y, hw) in enumerate(((6, 7.4), (10.5, 6.6), (15, 5.6), (19, 4.4))):
        b = P(cv, [(-hw, y - 2.8), (hw, y - 2.8), (hw - 1.3, y + 3), (-hw + 1.3, y + 3)])
        rplate(cv, b, base=3 if i % 2 == 0 else 2)
        cv.put(b & ~shift(b, 0, -1), STEEL[0])
        if hw > 5: rivet(cv, -hw + 2, y); rivet(cv, hw - 2.5, y)
        if i == 1: grille(cv, -2, y - 1, 4, 3, b, 2)
    line(cv, [(0, 4), (0, 20)], STEEL[4], 1, cv.solid & cv.cover(lambda X, Y: Y > 3))
    # the graft pushing out between two bands on one side, with a vein running up the flank
    mass(cv, [(-7.4, 8.4, 2.0), (-6.4, 12.6, 1.6), (-8.6, 10.8, 1.2)])
    thin_vein(cv, [(-6.5, 13), (-5, 17), (-3.5, 20)], cv.solid)
    spin = P(cv, [(-2.8, 21.5), (2.8, 21.5), (1.8, 25), (-1.8, 25)]); rplate(cv, spin, base=1)
    glowdisc(cv, 0, 23.6, 1.5, SUN); dot(cv, 0, 25.8, SUN[3])
    # thorax: a hexagonal carapace with a gold rim, grilles either side and the spool glowing in a dark socket
    hexp = reg(6, 8.2, 0, 0, -1.5, 0.95)
    tho = P(cv, hexp); rplate(cv, tho, base=2); trim_poly(cv, hexp, grow(tho, 1), 1)
    grille(cv, -7, -4, 2, 5, tho, 3); grille(cv, 5, -4, 2, 5, tho, 3)
    cv.put(disc(cv, 0, -1.5, 3.8), OL); glowdisc(cv, 0, -1.5, 3.0, SUN)
    for a in range(6): dot(cv, math.cos(a * TAU / 6 + 0.5) * 4.1, -1.5 + math.sin(a * TAU / 6 + 0.5) * 4.1, GOLD[3])
    # head: a wedge with a keel and cheek plates, a crescent of eyes, two mandible prongs at the nose
    head = P(cv, [(0, -22), (4.8, -16), (5.6, -10), (-5.6, -10), (-4.8, -16)]); rplate(cv, head, base=3)
    for sx in (1, -1):
        ck = P(cv, [(sx * 2.5, -13), (sx * 5.6, -14.5), (sx * 5.8, -10.2), (sx * 2.5, -10.2)]); rplate(cv, ck, base=2)
        pr = P(cv, [(sx * 1.0, -21), (sx * 3.8, -25.5), (sx * 3.0, -20)]); plate(cv, pr, base=4, panel=False)
        for j, (ex, ey) in enumerate(((1.5, -16.5), (3.0, -15.6), (3.4, -18.0))):
            dot(cv, sx * ex, ey, SUN[5] if j == 0 else SUN[4])
    line(cv, [(0, -21), (0, -11)], STEEL[5], 1, head); dot(cv, 0, -18.6, CORE[4])
    rivet(cv, -4, -11.5); rivet(cv, 3, -11.5)
    outline(cv); return cv

def antibody(seed=114):
    """v36: three wet flesh arms round a swollen hub, each ending in bone hooks held by a steel clamp. Glossy
    bulbs with highlights, a pale slick on the skin, drips hanging off the arms, a red eye in the hub; it spins."""
    rng = np.random.default_rng(seed); cv = Canvas(42, 42, 1.08)
    SLIME = hx('#ffe8e0'); WET = [FLESH[0], FLESH[2], FLESH[3], hx('#d84a5a'), FLESH[4], SLIME]
    arms = np.zeros((cv.h, cv.w), bool)
    for i in range(3):
        a = -math.pi / 2 + i * TAU / 3; curl = 0.55
        # a tapering chain of bulbs that curls, each a separate swell with a crease between, so it reads as muscle
        bulbs = []; d = 5.4
        for k in range(5):
            r = 3.4 - k * 0.42; aa = a + curl * (k / 4) ** 1.6
            bulbs.append((math.cos(aa) * d, math.sin(aa) * d, r)); d += (r + r - 0.42) * 0.5
        am = mass(cv, bulbs, ramp=WET); arms |= am
        for k in range(1, 5):
            x, y, r = bulbs[k]; aa = math.atan2(y, x) + math.pi / 2
            sx_, sy_ = x + math.cos(aa) * r * 0.45, y + math.sin(aa) * r * 0.45
            dot(cv, sx_, sy_, FLESH[0])
        for (x, y, r) in bulbs:
            dot(cv, x - r * 0.4, y - r * 0.45, SLIME)
            if r > 2.4: dot(cv, x - r * 0.4 + 0.85, y - r * 0.45, FLESH[5])
        tx, ty, tr = bulbs[-1]; aa = math.atan2(ty, tx); td = math.hypot(tx, ty) - 1.0
        # a steel clamp ring over the last swell, then a pair of bone hooks
        cl = P(cv, rot([(td, -2.0), (td + 1.6, -1.8), (td + 1.6, 1.8), (td, 2.0)], aa)); plate(cv, cl, base=3, panel=False)
        for s_ in (-1, 1):
            hk = P(cv, rot([(td + 1.2, s_ * 0.5), (td + 3.4, s_ * 3.0), (td + 2.8, s_ * 4.2), (td + 2.2, s_ * 3.0), (td + 1.2, s_ * 1.5)], aa))
            cv.put(hk, BONE[3]); cv.put(hk & ~shift(hk, 1, 1), BONE[4]); cv.put(hk & ~shift(hk, -1, -1), BONE[1])
        # a drip hanging off the arm's trailing side
        da = a + 0.15; dx, dy = math.cos(da) * 9.5 + 1.4, math.sin(da) * 9.5 + 2.4
        mass(cv, [(dx, dy, 1.2), (dx + 0.2, dy + 1.6, 0.8)], ramp=WET)
    # the swollen hub, a red eye sunk in it
    pust = [(math.cos(a_) * 5.6, math.sin(a_) * 5.6, 2.0) for a_ in np.arange(6) * TAU / 6 + 0.5]
    hub = mass(cv, [(0, 0, 5.8)] + pust, ramp=WET)
    for (x, y, r) in pust: dot(cv, x - 0.8, y - 0.9, SLIME)
    cv.put(disc(cv, 0, 0.3, 3.0), FLESH[0]); glowdisc(cv, 0, 0.3, 2.4, CORE); cv.put(disc(cv, 0.3, 0.5, 0.8), OL)
    thin_vein(cv, [(-1.5, -5.5), (-4, -3.5), (-5.5, -1)], hub); thin_vein(cv, [(3.5, 3.5), (5, 1.5)], hub)
    # the slick: pale glints on the upper-left rim of every swell, and wet specks scattered over the skin
    skin = (arms | hub)
    hi = skin & ~shift(skin, 1, 1)
    cv.put(hi & ~shift(skin, 2, 2) & (cv.px[..., 0] > 120), SLIME)
    ys, xs = np.nonzero(shrink(skin, 1) & (cv.px[..., 0] > 140))
    for j in rng.choice(len(ys), min(len(ys), 4), replace=False):
        cv.px[ys[j], xs[j]] = SLIME
    outline(cv); return cv

def clot(seed=115):
    """v36: a swollen clot of wet flesh, in the antibody's skin: glossy bulbs pressed together round a sunk red eye,
    a few bent steel staples still holding it shut, cyan-black bruises, drips hanging off its underside"""
    rng = np.random.default_rng(seed); cv = Canvas(52, 52)
    SLIME = hx('#ffe8e0'); WET = [FLESH[0], FLESH[2], FLESH[3], hx('#d84a5a'), FLESH[4], SLIME]
    lobes = [(0, 0, 11.5), (-11, -7, 8.5), (10, -9, 8), (12, 6, 8.5), (-10, 9, 8.5), (1, 13, 7), (-2, -14, 6.5), (-15, 1, 6), (16, -1, 5.5)]
    body = mass(cv, lobes, ramp=WET)
    # the creases between lobes, deepened
    # a darker underside, so it sits heavy
    lo = body & ~shift(body, -2, -2); cv.put(lo & ~shift(body, -1, -1), FLESH[1])
    # drips
    for (x, y) in ((-8, 17), (6, 19), (15, 13)): mass(cv, [(x, y, 1.6), (x + 0.3, y + 2.2, 1.1)], ramp=WET)
    # bent staples across the seams, riveted
    for (a, d) in ((-1.15, 11), (1.75, 11), (3.05, 12)):
        st = P(cv, rot([(d - 4, -1.6), (d + 5, -2.2), (d + 5.5, 1.6), (d - 4, 2.0)], a)); plate(cv, st, base=2, panel=False)
        rivet(cv, *rot([(d + 0.5, 0)], a)[0])
    # the eye, sunk in the middle lobe, and two smaller ones
    cv.put(disc(cv, 0, 0.5, 5.2), FLESH[0]); glowdisc(cv, 0, 0.5, 4.3, CORE); cv.put(disc(cv, 0.4, 0.9, 1.4), OL); dot(cv, -1.6, -1.2, CORE[5])
    for (x, y) in ((-10, -7), (11, 6)): cv.put(disc(cv, x, y, 3.0), FLESH[0]); glowdisc(cv, x, y, 2.4, CORE); dot(cv, x + 0.4, y + 0.4, OL)
    thin_vein(cv, [(-4, -5), (-8, -10), (-13, -10)], body); thin_vein(cv, [(4, 4), (9, 10), (8, 15)], body); thin_vein(cv, [(5, -4), (10, -12)], body)
    # the slick: pale glints on the upper-left rim of each swell, and wet specks
    hi = body & ~shift(body, 1, 1)
    cv.put(hi & ~shift(body, 2, 2) & (cv.px[..., 0] > 120), SLIME)
    for (x, y, r) in lobes: dot(cv, x - r * 0.42, y - r * 0.48, SLIME)
    outline(cv); return cv

def valve(seed=116):
    """a heart valve: a fleshy half-dome bulging right, steel leaflets riveted over it, spikes along the rim"""
    rng = np.random.default_rng(seed); cv = Canvas(70, 88)
    dome = cv.cover(lambda X, Y: ((X + 32) / 52) ** 2 + (Y / 41) ** 2 <= 1) & cv.cover(lambda X, Y: X > -33)
    mass(cv, [(-24, -20, 22), (-24, 18, 22), (-12, 0, 26), (2, -18, 14), (2, 18, 14), (10, 0, 14)], dome)
    for k, y in enumerate((-30, -10, 10, 30)):
        lf = cv.cover(lambda X, Y, y=y: ((X + 32) / 44) ** 2 + ((Y - y * 0.9) / 5) ** 2 <= 1) & dome & cv.cover(lambda X, Y: X < 6)
        rplate(cv, lf, base=3 if k % 2 else 2); rivet(cv, -2, y * 0.9)
    for y in np.linspace(-32, 32, 6):
        x0 = -32 + 52 * math.sqrt(max(0, 1 - (y / 41) ** 2)) - 2
        sp = P(cv, [(x0, y - 4), (x0 + 13, y), (x0, y + 4)]); plate(cv, sp, base=4, panel=False)
    glowdisc(cv, 4, 0, 3, CORE)
    outline(cv); return cv

def prism(seed=117):
    rng = np.random.default_rng(seed); cv = Canvas(46, 52)
    for sx in (1, -1):
        w_ = P(cv, [(sx * 6, -6), (sx * 21, 4), (sx * 20, 14), (sx * 8, 10)]); plate(cv, w_, base=3, panel=False)
        trim(cv, [(sx * 6, -6), (sx * 21, 4)], grow(w_, 1), 1); dot(cv, sx * 19, 10, VIOLET[5])
    gem(cv, [(0, -22), (9, -8), (8, 12), (0, 24), (-8, 12), (-9, -8)], VIOLET)
    cap = P(cv, [(-6, -10), (6, -10), (7, -4), (-7, -4)]); plate(cv, cap, base=2, panel=False)
    outline(cv); return cv

def seer(seed=118):
    rng = np.random.default_rng(seed); cv = Canvas(52, 52); N = 10
    for i in range(N): rplate(cv, seg_poly(cv, N, i, 16, 24, 0, gap=1), base=3 if i % 2 else 2)
    for (x, y) in reg(N, 20, math.pi / N): dot(cv, x, y, ICE[4])
    trim_poly(cv, reg(N, 16.5, 0), grow(P(cv, reg(N, 16, 0)), 1), 1)
    cv.put(P(cv, reg(N, 16, 0)), DARK)
    gem(cv, reg(8, 13, math.pi / 8), ICE)
    iris_eye(cv, 0, 0, 5, CORE)
    outline(cv); return cv

def shard(seed=119):
    cv = Canvas(22, 38)
    gem(cv, [(0, -17), (6, -4), (5, 10), (0, 18), (-5, 10), (-6, -4)], VIOLET)
    col = P(cv, [(-7, -6), (7, -6), (6, -1), (-6, -1)]); plate(cv, col, base=3, panel=False); dot(cv, 0, -4, GOLD[4])
    outline(cv); return cv

REG = {'moth': (moth, (-0.08, -3.12)), 'mine': (mine, (0, 0)), 'weaver': (weaver, (0.0, 0.0)), 'antibody': (antibody, (0, 0)),
       'clot': (clot, (0, 0)), 'valve': (valve, (-21.0, -0.12)), 'prism': (prism, (-0.15, -1.08)), 'seer': (seer, (0, 0)), 'shard': (shard, (-0.12, -2.08))}
for _k, (_f, _) in REG.items(): pass

# pivots (px, py, in sprite units) are the old sprites', so each part still sits where the game puts it
PIV = {'m_body': (-0.147, -3.117), 'm_claw': (0.943, -25.097), 'cor_seg': (-0.067, 7.953), 'choir_body': (-0.134, -4.074),
       'choir_head': (-0.047, -5.057), 'root_petal': (-0.043, -24.1)}
def jobs(E, B):
    # v36: the Matriarch is redrawn in matriarch.py (imported here so the old functions stay for reference)
    import matriarch as MQ
    ALL.update({'m_body': MQ.m_body, 'm_claw': MQ.m_claw, 'm_maw_closed': MQ.m_maw, 'm_maw_open': lambda: MQ.m_maw(True)})
    PIV.update({'m_body': (0.0, 0.0), 'm_claw': (0.0, -70 * Z * 2 / B)})
    # v36 boss overhaul: Halberd (Stage 1 mid-boss)
    import halberd as HB
    ALL.update(HB.ALL)
    # Broodline (Stage 2 mid-boss)
    import broodline as BL
    ALL.update(BL.ALL)
    import heliostat as HS
    ALL.update(HS.ALL)
    import root as RT
    ALL.update(RT.ALL)
    import firstgraft as FG
    ALL.update(FG.ALL)
    import choir as CH
    ALL.update(CH.ALL)
    for k, fn in ALL.items():
        if k == 'fg_ship': continue
        px, py = PIV.get(k, (0.0, 0.0))
        yield 'st_' + k, fn, B, {'px': px, 'py': py}
    yield 'st_fg_ship', fg_ship, 229 / 33.188, {'px': -0.014, 'py': 2.656}
    # the Lens (drawLancer) draws its core at ENEMY_S * 0.85, so one texel there is 2 screen pixels at E * 0.85
    # and eight turn frames (the ring repeats every eighth of a turn): st_lens_r0 .. r7, a 64th of a turn apart
    yield 'st_lens', lambda: loom_core(z=Z * 0.5), E * 0.85, {}
    for f in range(8): yield f'st_lens_r{f}', (lambda f=f: loom_core(z=Z * 0.5, turn=f * TAU / 64)), E * 0.85, {}
    # Dec 6 (art step 5): st_antibody, st_clot and st_valve now come from tools/art/s4/family.py (the Stage 4 family's colours);
    # not written here, so a full export can't put the old ones back
    for k, (fn, (px, py)) in REG.items():
        if k in ('antibody', 'clot', 'valve'): continue
        yield 'st_' + k, fn, E, {'px': px, 'py': py}

if __name__ == '__main__':
    out = sys.argv[1]; every = dict(ALL, **{k: f for k, (f, _) in REG.items()}); names = sys.argv[2:] or list(every)
    for n in names: save(every[n](), os.path.join(out, n + '.png')); print(n)
