# GRAFT v35 concept: the Stage 1 regulars redrawn in the layered style of the possessed warship.
# Same silhouettes and moving parts as the current sprites, but each hull is built from stacked plates
# (a dark under-layer, the main plates, raised armour on top), with conduits, vents, rivets, amber trim,
# and the graft organism starting to show in one seam. One texel = one game unit; save() writes 2x nearest.
#   python3 tools/art/fx/layered.py OUTDIR
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (greeble, pipe, Canvas, poly_fn, shift, grow, shrink, plate, line, dot, disc, mass, lump, eye, outline,
                       trim, grille, save, OL, STEEL, DARK, FLESH, CORE, FLAME, AMBER, TRIM, hx)
CYAN = hx('#7cf2ff')
BONE_T = hx('#f2ead4')

def P(cv, pts): return cv.cover(poly_fn(pts))
def M(pts): return [(-x, y) for x, y in pts]
def pl(cv, pts, both=True, **k):
    plate(cv, P(cv, pts), **k)
    if both: plate(cv, P(cv, M(pts)), **k)
def sector(cv, cx, cy, r0, r1, a0, a1):
    def f(X, Y):
        r = np.hypot(X - cx, Y - cy); a = np.arctan2(Y - cy, X - cx)
        d = (a - a0) % (2 * math.pi)
        return (r >= r0) & (r <= r1) & (d <= (a1 - a0) % (2 * math.pi))
    return cv.cover(f)
def rivet(cv, x, y): dot(cv, x, y, STEEL[5]); dot(cv, x + 1, y + 1, STEEL[0])
def light(cv, x, y, c=AMBER): dot(cv, x, y, c)
def flame(cv, x, y, w=2.5, n=5):
    for j, c in enumerate(FLAME[::-1]):
        cv.put(cv.cover(lambda X, Y, j=j: (np.abs(X - x) < w - j * 0.5) & (Y < y + j * 0.3) & (Y > y - n + j * 1.1)), c)
def bead(cv, x, y, r, clip): mass(cv, [(x, y, r), (x + r * 0.7, y + r * 0.4, r * 0.6)], clip)
def thin_vein(cv, pts, clip):
    m = line(cv, pts, None, 1, clip); cv.put(shift(m, 0, 1) & clip & ~m, FLESH[0]); cv.put(m, FLESH[3])

# ---------------- drone: the swept dart that comes in waves ----------------
def drone(seed=3):
    rng = np.random.default_rng(seed); cv = Canvas(56, 66)
    # engine pod on top, twin nozzles; v43: blue flames like the Halberd fleet's (Pat)
    from fleet import flame as blue_flame
    for sx in (-4, 4):
        blue_flame(cv, sx, -23, 2.4, 8, sx / 4)
        cv.put(P(cv, [(sx - 2, -24), (sx + 2, -24), (sx + 2, -21), (sx - 2, -21)]), STEEL[1])
    pl(cv, [(0, -22), (7, -21), (7, -14), (0, -12)], base=2, panel=False)
    # under-wing: dark, wide, tips swept up and out
    pl(cv, [(3, -8), (18, -19), (26, -22), (26, -16), (16, -2), (8, 8), (3, 10)], base=1, panel=False)
    # main wing plate, then a raised armour strip near the root
    pl(cv, [(4, -6), (17, -15), (22, -16), (14, -3), (7, 5), (4, 7)], base=3, panel=False)
    pl(cv, [(5, -3), (12, -8), (13, -5), (7, 2)], base=4, panel=False, bevel=False)
    # lower canards
    pl(cv, [(4, 8), (13, 12), (14, 16), (5, 14)], base=2, panel=False)
    wing = cv.solid.copy()
    greeble(cv, shrink(wing, 1) & cv.cover(lambda X, Y: (np.abs(X) > 7) & (Y < 4)), rng, 4, ((2, 4), (2, 3)))
    for sx in (1, -1):
        trim(cv, [(sx * 6, 5), (sx * 15, -6), (sx * 24, -18)], wing, 1)
        grille(cv, sx * 13 - 2 if sx > 0 else -15, -12, 3, 3, wing, 2)
        light(cv, sx * 25, -20, AMBER if sx > 0 else CYAN)
    # keel: a long spindle from the engine pod to the nose spike, spine plate on top
    keel = P(cv, [(0, -16), (4, -13), (5, 0), (4, 12), (2, 20), (0, 26), (-2, 20), (-4, 12), (-5, 0), (-4, -13)])
    plate(cv, keel, base=3, panel=False)
    plate(cv, P(cv, [(0, -14), (2, -12), (2, -5), (0, -4), (-2, -5), (-2, -12)]), base=4, panel=False)
    for yy in (-9, 10, 14): line(cv, [(-3, yy), (3, yy)], STEEL[1], 1, keel); line(cv, [(-3, yy + 1), (3, yy + 1)], STEEL[4], 1, keel)
    # core in a socket
    sock = disc(cv, 0, 3, 4.6); cv.put(sock, DARK); cv.put(sock & ~shrink(sock), OL); eye(cv, 0, 3, 3.6, slit=False)
    # the organism: beads in the left wing root seam, a thin vein, one strand hanging off
    hull = cv.solid.copy()
    bead(cv, -7, 3, 2.2, hull); bead(cv, -12, -4, 1.6, hull)
    thin_vein(cv, [(-4, 3), (-8, 0), (-12, -3), (-16, -8), (-20, -13)], hull)
    pts = [(-10, 9)] + [(-10 + math.sin(i * 0.9) * 1.2, 10 + i * 1.3) for i in range(6)]
    line(cv, pts, FLESH[0], 1); line(cv, pts[:-2], FLESH[2], 1)
    outline(cv); return cv

# ---------------- needler: the dart that hovers, then dives stinger first ----------------
def needler(seed=5, wings=True, part='all'):
    """part: 'all', 'body' (no wings), 'wL' or 'wR' (one wing alone, for the game to fold)"""
    rng = np.random.default_rng(seed); cv = Canvas(64, 68)
    if part == 'body': wings = False
    if wings:
        # blade wings: a wide dark under-blade, a mid blade with vent slots, a bright leading-edge strip, a hardpoint pod
        for sx in ((1, -1) if part == 'all' else (-1,) if part == 'wL' else (1,)):
            plate(cv, P(cv, [(sx * 4, -13), (sx * 29, -27), (sx * 31, -25), (sx * 24, -17), (sx * 26, -15), (sx * 15, -8), (sx * 17, -5), (sx * 5, -3)]), base=1, panel=False)
            mid = P(cv, [(sx * 5, -11), (sx * 26, -24), (sx * 26, -20), (sx * 14, -11), (sx * 6, -6)])
            plate(cv, mid, base=2, panel=False)
            for k in range(3):
                x0 = 10 + k * 5; y0 = -12 - k * 3
                sl = P(cv, [(sx * x0, y0), (sx * (x0 + 3), y0 - 2), (sx * (x0 + 3), y0 - 1), (sx * x0, y0 + 1)]) & mid
                cv.put(sl, DARK); cv.put(shift(sl, 0, 1) & mid & ~sl, STEEL[4])
            edge = P(cv, [(sx * 4, -13), (sx * 28, -27), (sx * 28, -25), (sx * 5, -11)]); plate(cv, edge, base=4, panel=False, bevel=False)
            pod = P(cv, [(sx * 19, -21), (sx * 22, -22), (sx * 22, -14), (sx * 19, -13)]); plate(cv, pod, light=(-1, 0), base=3, panel=False)
            dot(cv, sx * 20.5, -13, CORE[3])
            light(cv, sx * 30, -26, AMBER if sx > 0 else CYAN)
    if part in ('wL', 'wR'): outline(cv); return cv
    # tail fins
    pl(cv, [(2, -26), (8, -32), (9, -28), (4, -20)], base=2, panel=False)
    # body: stacked armour bands, each a little narrower going down, overlapping like shell segments
    bands = [(-24, 6), (-17, 7), (-9, 7), (-1, 6), (7, 5), (14, 4)]
    for i, (y, w) in enumerate(bands):
        m = P(cv, [(0, y - 1), (w, y + 1), (w - 1, y + 8), (0, y + 9), (1 - w, y + 8), (-w, y + 1)])
        plate(cv, m, base=3 if i % 2 == 0 else 2, panel=False)
        line(cv, [(1 - w, y + 7), (w - 1, y + 7)], STEEL[1], 1, m)
        rivet(cv, -w + 2, y + 2); rivet(cv, w - 3, y + 2)
    for sx in (1, -1): pipe(cv, [(sx * 6, -18), (sx * 6.5, -8), (sx * 5.5, 4), (sx * 4, 12)], grow(cv.solid, 2), 1)
    # side slats along the middle bands
    pl(cv, [(7, -14), (10, -12), (9, 2), (6, 4)], base=2, panel=False)
    # stinger
    st = P(cv, [(0, 20), (3, 22), (1, 32), (0, 34), (-1, 32), (-3, 22)]); plate(cv, st, light=(-1, 0), base=3, bevel=False, panel=False)
    cv.put(P(cv, [(0, 29), (1, 31), (0, 34), (-1, 31)]), CORE[3])
    hull = cv.solid.copy()
    grille(cv, -3, -21, 6, 3, hull, 2)
    sock = disc(cv, 0, -4, 3.6); cv.put(sock, DARK); cv.put(sock & ~shrink(sock), OL); eye(cv, 0, -4, 2.8)
    # the organism: flesh in the seam between two bands on the left, a vein down to the stinger
    bead(cv, -5, 6, 1.8, hull); bead(cv, -6, -9, 1.4, hull)
    thin_vein(cv, [(-2, -1), (-3, 4), (-2, 10), (-1, 16), (-1, 21)], hull)
    outline(cv); return cv

# ---------------- bloom: the five-bladed spinner ----------------
def bloom(seed=7, spin=0.0):
    rng = np.random.default_rng(seed); cv = Canvas(48, 48)
    def rot(pts, a, _r=None):
        a += spin; return [(x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)) for x, y in pts]
    # under-blades, offset a little so they peek out behind the main blades
    for i in range(5):
        a = i * 2 * math.pi / 5 + 0.22
        plate(cv, P(cv, rot([(0, -4), (4, -10), (2, -20), (0, -23), (-2, -17), (-2, -8)], a)), base=1, panel=False)
    # main blades: two tones split along a rib, trim at the tip
    for i in range(5):
        a = i * 2 * math.pi / 5
        bl = P(cv, rot([(0, -3), (3.5, -9), (1.6, -19), (0, -23), (-1.6, -19), (-3.5, -9)], a))
        plate(cv, bl, base=3, panel=False)
        line(cv, rot([(-1, -6), (-0.5, -19)], a), STEEL[5], 1, bl)
        line(cv, rot([(0.6, -7), (0.4, -18)], a), STEEL[1], 1, bl)
        for yy in (-11, -15): d = rot([(1.5, yy)], a)[0]; dot(cv, d[0], d[1], STEEL[0])
        tip = rot([(0, -21)], a)[0]; dot(cv, tip[0], tip[1], TRIM[2])
    # inner ring of small plates, turned between the blades
    for i in range(5):
        a = i * 2 * math.pi / 5 + math.pi / 5
        plate(cv, P(cv, rot([(0, -4), (3, -6), (2, -9), (-2, -9), (-3, -6)], a)), base=2, panel=False)
    hub = disc(cv, 0, 0, 5.4); plate(cv, hub, base=2, panel=False)
    for i in range(5):
        a = i * 2 * math.pi / 5 + math.pi / 5 + spin; rivet(cv, math.sin(a) * 4, -math.cos(a) * 4)
    eye(cv, 0, 0, 3.2, slit=False)
    hull = cv.solid.copy()
    (bx, by), = rot([(-7, 5)], 0); bead(cv, bx, by, 1.8, hull); thin_vein(cv, rot([(-3, 2), (-7, 6), (-10, 11)], 0), hull)
    outline(cv); return cv

# ---------------- husk: the armoured turret that tracks you ----------------
def husk(seed=9, ring=0.0):
    rng = np.random.default_rng(seed); cv = Canvas(72, 72)
    # under-ring, dark, with vents that show through the gaps
    under = sector(cv, 0, 0, 14, 32, 0, 2 * math.pi - 1e-3); cv.put(under, DARK)
    cv.put(under & ~shrink(under), OL)
    for i in range(8):
        a = i * math.pi / 4 + math.pi / 8
        for k in range(3):
            r = 20 + k * 4; x, y = math.cos(a) * r, math.sin(a) * r
            dot(cv, x, y, STEEL[2]); dot(cv, x + math.cos(a + math.pi / 2), y + math.sin(a + math.pi / 2), STEEL[1])
    # outer armour: eight thick segments, each with an inset panel, rivets and a raised lip
    for i in range(8):
        a0 = i * math.pi / 4 + 0.11; a1 = (i + 1) * math.pi / 4 - 0.11
        seg = sector(cv, 0, 0, 21, 33, a0, a1); plate(cv, seg, base=2, panel=False)
        lip = sector(cv, 0, 0, 30, 33, a0 + 0.04, a1 - 0.04); plate(cv, lip, base=3, panel=False, bevel=False)
        inset = sector(cv, 0, 0, 23.5, 28, a0 + 0.16, a1 - 0.16); cv.put(inset, STEEL[1]); cv.put(inset & ~shift(inset, 1, 1), OL)
        cv.put(inset & ~shift(inset, -1, -1) & ~(inset & ~shift(inset, 1, 1)), STEEL[3])
        for a in (a0 + 0.1, a1 - 0.1): rivet(cv, math.cos(a) * 26, math.sin(a) * 26)
        am = (a0 + a1) / 2
        if i % 2 == 0: light(cv, math.cos(am) * 31.5, math.sin(am) * 31.5, AMBER)
    # mid ring of twelve small plates
    for i in range(12):
        a0 = i * math.pi / 6 + 0.06; a1 = (i + 1) * math.pi / 6 - 0.06
        plate(cv, sector(cv, 0, 0, 14, 19.5, a0, a1), base=3, panel=False)
    # hub with the gun ring sockets, and the iris
    hub = disc(cv, 0, 0, 13.5); plate(cv, hub, base=1, panel=False)
    for i in range(6):
        a = i * math.pi / 3 + ring; x, y = math.cos(a) * 10, math.sin(a) * 10
        s = disc(cv, x, y, 2.2); cv.put(s, STEEL[3]); cv.put(s & ~shrink(s), OL); dot(cv, x, y, OL)
    ring = disc(cv, 0, 0, 7.6); cv.put(ring, STEEL[2]); cv.put(ring & ~shrink(ring), OL)
    eye(cv, 0, 0, 6.2)
    # the organism: flesh pushing through two gaps on the left, a vein across one segment
    hull = cv.solid.copy()
    for i in (4, 5):
        a = i * math.pi / 4; bead(cv, math.cos(a) * 26, math.sin(a) * 26, 2.6, hull); bead(cv, math.cos(a) * 20, math.sin(a) * 20, 1.8, hull)
    thin_vein(cv, [(-7, 3), (-12, 6), (-17, 6), (-23, 10), (-28, 9)], hull)
    thin_vein(cv, [(-6, -4), (-11, -9), (-15, -16)], hull)
    outline(cv); return cv

def husk_gun(seed=10):
    """the husk's gun, laid over its eye and turned to aim: a short armoured shroud and twin barrels pointing down (+y)"""
    rng = np.random.default_rng(seed); cv = Canvas(72, 72)
    for bx in (-2.5, 2.5):
        b = P(cv, [(bx - 1.3, 7), (bx + 1.3, 7), (bx + 1.3, 19), (bx - 1.3, 19)]); plate(cv, b, light=(-1, 0), base=3, bevel=False, panel=False)
        cv.put(b & (cv.y > 17.5), DARK)
    sh = P(cv, [(-5, 6), (5, 6), (6, 9), (4, 13), (-4, 13), (-6, 9)]); plate(cv, sh, base=2, panel=False)
    dot(cv, -3, 7, STEEL[5]); dot(cv, 0, 11, CORE[3])
    outline(cv); return cv

# ---------------- sower: the pod between two shields that open to fire ----------------
def sower(seed=11, open_=0.0, part='all'):
    rng = np.random.default_rng(seed); cv = Canvas(72, 72)
    if part in ('plL', 'plR'): pod = None
    else:
        # the pod: a tall lens with end caps and a core
        pod = P(cv, [(0, -28), (7, -18), (9, 0), (7, 18), (0, 28), (-7, 18), (-9, 0), (-7, -18)])
        plate(cv, pod, base=2, panel=False)
        for yy in (-30, 26):
            cap = P(cv, [(-3, yy), (3, yy), (4, yy + 4), (-4, yy + 4)]); plate(cv, cap, base=3, panel=False)
        for yy in (-21, -17, 15, 19): line(cv, [(-5, yy), (5, yy)], STEEL[1], 1, pod); line(cv, [(-5, yy + 1), (5, yy + 1)], STEEL[4], 1, pod)
        sock = disc(cv, 0, 0, 6.5, 1.3); cv.put(sock, DARK); cv.put(sock & ~shrink(sock), OL); eye(cv, 0, 0, 5)
    # the shields: an outer arc, a raised inner arc, ribs, a trim stripe and rivets
    for sx in ((1, -1) if part == 'all' else () if part == 'core' else (-1,) if part == 'plL' else (1,)):
        dx = sx * open_ * 6
        a0, a1 = (-1.25, 1.25) if sx > 0 else (math.pi - 1.25, math.pi + 1.25)
        outer = sector(cv, dx, 0, 22, 33, a0, a1); plate(cv, outer, base=2, panel=False)
        inner = sector(cv, dx, 0, 16, 23, a0 + 0.1, a1 - 0.1); plate(cv, inner, base=3, panel=False)
        for k in range(7):
            a = a0 + (a1 - a0) * (k + 0.5) / 7
            line(cv, [(dx + math.cos(a) * 23, math.sin(a) * 23), (dx + math.cos(a) * 32, math.sin(a) * 32)], STEEL[1], 1, outer)
            line(cv, [(dx + math.cos(a + 0.03) * 23, math.sin(a + 0.03) * 23), (dx + math.cos(a + 0.03) * 32, math.sin(a + 0.03) * 32)], STEEL[4], 1, outer)
            rivet(cv, dx + math.cos(a + 0.08) * 19.5, math.sin(a + 0.08) * 19.5)
        arc = [(dx + math.cos(a) * 30.5, math.sin(a) * 30.5) for a in np.linspace(a0 + 0.15, a1 - 0.15, 14)]
        trim(cv, arc, outer, 1)
        for e in (a0 + 0.05, a1 - 0.05): light(cv, dx + math.cos(e) * 27, math.sin(e) * 27, AMBER if sx > 0 else CYAN)
    # the organism: flesh welling between the left shield's two layers, a vein down the pod
    hull = cv.solid.copy()
    if part in ('all', 'plL'):
        for a in (math.pi - 0.6, math.pi - 0.2, math.pi + 0.4):
            bead(cv, math.cos(a) * 22.5, math.sin(a) * 22.5, 2.2, hull)
    if part in ('all', 'core'): thin_vein(cv, [(-3, -5), (-5, -10), (-4, -16), (-6, -22)], hull)
    outline(cv); return cv

# ======================= Stage 2 =======================
def rot(pts, a): return [(x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)) for x, y in pts]
def socket_eye(cv, x, y, r, slit=True, sq=1.0):
    s = disc(cv, x, y, r + 1.2, sq); cv.put(s, DARK); cv.put(s & ~shrink(s), OL); eye(cv, x, y, r, slit)
def bands(cv, m, ys, x0=-30, x1=30):
    for yy in ys: line(cv, [(x0, yy), (x1, yy)], STEEL[1], 1, m); line(cv, [(x0, yy + 1), (x1, yy + 1)], STEEL[4], 1, m)

def lam_head(seed=21):
    """the lamprey's head, pointing down: a domed cap of overlapping plates, mandibles, a red maw"""
    rng = np.random.default_rng(seed); cv = Canvas(38, 42)
    # mandibles first, hooked inward at the tips
    for sx in (1, -1):
        md = P(cv, [(sx * 7, 8), (sx * 14, 10), (sx * 13, 17), (sx * 8, 20), (sx * 4, 19), (sx * 9, 15)]); plate(cv, md, light=(-0.4 * sx, -1), base=2, panel=False)
        dot(cv, sx * 5, 19, STEEL[5])
    # under-shell, wider, dark
    pl(cv, [(0, -18), (10, -16), (16, -8), (16, 4), (11, 11), (0, 13)], base=1, panel=False)
    # three overlapping cap plates, each further down and a shade brighter
    for i, (y0, w) in enumerate(((-17, 11), (-11, 13), (-4, 13))):
        m = P(cv, [(0, y0), (w * 0.8, y0 + 1), (w, y0 + 5), (w - 2, y0 + 9), (0, y0 + 10), (2 - w, y0 + 9), (-w, y0 + 5), (-w * 0.8, y0 + 1)])
        plate(cv, m, base=2 + (i % 2), panel=False)
        line(cv, [(3 - w, y0 + 8), (w - 3, y0 + 8)], STEEL[1], 1, m)
        rivet(cv, -w + 3, y0 + 4); rivet(cv, w - 4, y0 + 4)
    # spine ridge and side vents
    sp = P(cv, [(0, -18), (2, -16), (2, 2), (0, 4), (-2, 2), (-2, -16)]); plate(cv, sp, base=4, panel=False, bevel=False)
    hull = cv.solid.copy()
    for sx in (1, -1): grille(cv, sx * 11 - 2, -6, 3, 4, hull, 2)
    # the maw: a ring of teeth round a red throat
    mw = disc(cv, 0, 9, 5.5, 0.8); cv.put(mw, FLESH[1]); cv.put(mw & ~shrink(mw), OL)
    for k in range(8):
        a = k * math.pi / 4; dot(cv, math.cos(a) * 4, 9 + math.sin(a) * 3.2, STEEL[5])
    eye(cv, 0, 9, 2.6, slit=False)
    for sx in (1, -1): dot(cv, sx * 7, 4, CORE[3]); dot(cv, sx * 7 - 1, 3, CORE[5])
    bead(cv, -9, -2, 1.8, hull); thin_vein(cv, [(-2, -12), (-6, -9), (-9, -4)], hull)
    outline(cv); return cv

def lam_seg(seed=22, alt=False):
    """one body segment: a dark belly plate, a ridged shell on top, little legs, conduits or a vent"""
    rng = np.random.default_rng(seed); cv = Canvas(32, 27)
    for sx in (1, -1):
        for yy in (-3, 3):
            leg = P(cv, [(sx * 11, yy - 1), (sx * 15, yy - 2 + sx * 0), (sx * 15, yy + 1), (sx * 11, yy + 1)]); plate(cv, leg, base=1, panel=False, bevel=False)
            dot(cv, sx * 15, yy, STEEL[4])
    pl(cv, [(0, -11), (9, -10), (13, -5), (13, 4), (9, 10), (0, 11)], base=1, panel=False)
    shell = P(cv, [(0, -10), (8, -9), (12, -4), (12, 3), (8, 8), (0, 9), (-8, 8), (-12, 3), (-12, -4), (-8, -9)])
    plate(cv, shell, base=3 if not alt else 2, panel=False)
    lip = P(cv, [(-9, 4), (9, 4), (8, 8), (0, 9), (-8, 8)]); plate(cv, lip, base=2 if not alt else 3, panel=False)
    sp = P(cv, [(0, -10), (1.5, -8), (1.5, 6), (0, 8), (-1.5, 6), (-1.5, -8)]); plate(cv, sp, base=4, panel=False, bevel=False)
    hull = cv.solid.copy()
    if alt:
        grille(cv, 3, -6, 6, 4, hull, 2); grille(cv, -9, -6, 6, 4, hull, 2)
        bead(cv, -6, 6, 1.6, hull)
    else:
        for sx in (1, -1): rivet(cv, sx * 7, -5); rivet(cv, sx * 9, 0)
        thin_vein(cv, [(-2, -6), (-6, -3), (-10, -2)], hull)
    outline(cv); return cv

def tur_base(seed=23):
    """the rock turret's base: a small armoured ring with a hub socket for the gun"""
    rng = np.random.default_rng(seed); cv = Canvas(48, 48)
    under = disc(cv, 0, 0, 21.5); cv.put(under, DARK); cv.put(under & ~shrink(under), OL)
    for i in range(6):
        a0 = i * math.pi / 3 + 0.12; a1 = (i + 1) * math.pi / 3 - 0.12
        seg = sector(cv, 0, 0, 13, 22, a0, a1); plate(cv, seg, base=2, panel=False)
        inset = sector(cv, 0, 0, 15.5, 19, a0 + 0.18, a1 - 0.18); cv.put(inset, STEEL[1]); cv.put(inset & ~shift(inset, 1, 1), OL)
        for a in (a0 + 0.12, a1 - 0.12): rivet(cv, math.cos(a) * 17, math.sin(a) * 17)
        am = (a0 + a1) / 2
        if i % 2: light(cv, math.cos(am) * 21, math.sin(am) * 21)
    ring = sector(cv, 0, 0, 9, 13.5, 0, 2 * math.pi - 1e-3); plate(cv, ring, base=3, panel=False)
    for i in range(8):
        a = i * math.pi / 4; dot(cv, math.cos(a) * 11, math.sin(a) * 11, STEEL[1])
    hub = disc(cv, 0, 0, 9); cv.put(hub, DARK); cv.put(hub & ~shrink(hub), OL)
    hull = cv.solid.copy()
    for a in (2.6, 3.4): bead(cv, math.cos(a) * 17.5, math.sin(a) * 17.5, 2.2, hull)
    thin_vein(cv, [(-9, 2), (-13, 5), (-18, 6)], hull)
    outline(cv); return cv

def tur_gun(seed=24):
    """the gun that sits in the base and turns: a block with twin barrels pointing down, a core on top"""
    rng = np.random.default_rng(seed); cv = Canvas(24, 42)
    for bx in (-3, 3):
        b = P(cv, [(bx - 1.6, 4), (bx + 1.6, 4), (bx + 1.6, 19), (bx - 1.6, 19)]); plate(cv, b, light=(-1, 0), base=3, bevel=False, panel=False)
        cv.put(b & (cv.y > 16.5), DARK); cv.put(P(cv, [(bx - 2.2, 12), (bx + 2.2, 12), (bx + 2.2, 14), (bx - 2.2, 14)]), STEEL[2])
        dot(cv, bx - 1, 12, STEEL[4])
    blk = P(cv, [(-6, -8), (6, -8), (8, -3), (8, 5), (5, 8), (-5, 8), (-8, 5), (-8, -3)]); plate(cv, blk, base=2, panel=False)
    top = P(cv, [(-5, -7), (5, -7), (6, -3), (6, 3), (-6, 3), (-6, -3)]); plate(cv, top, base=3, panel=False)
    hull = cv.solid.copy(); grille(cv, -4, 4, 8, 3, hull, 2)
    socket_eye(cv, 0, -2, 3.2, slit=False)
    trim(cv, [(-7, -5), (-7, 4)], hull, 1); trim(cv, [(7, -5), (7, 4)], hull, 1)
    outline(cv); return cv

def mite(seed=25):
    """the swarm mite: a small beetle, two wing-shells, legs, one eye"""
    rng = np.random.default_rng(seed); cv = Canvas(26, 26)
    for sx in (1, -1):
        for k, yy in enumerate((-3, 1, 5)):
            line(cv, [(sx * 5, yy), (sx * 9, yy - 1 + k), (sx * 11, yy + 1 + k)], STEEL[1], 1)
    pl(cv, [(0, -9), (6, -7), (8, -1), (6, 7), (2, 10), (0, 10)], base=1, panel=False)
    for sx in (1, -1):
        sh = P(cv, [(sx * 0.6, -6), (sx * 5, -5), (sx * 7, 0), (sx * 5, 6), (sx * 1, 8)]); plate(cv, sh, base=3 if sx < 0 else 2, panel=False)
        line(cv, [(sx * 3, -4), (sx * 4, 4)], STEEL[5] if sx < 0 else STEEL[4], 1, sh)
    head = P(cv, [(-3, 7), (3, 7), (4, 10), (0, 12), (-4, 10)]); plate(cv, head, base=2, panel=False)
    for sx in (1, -1): dot(cv, sx * 2, 11, CORE[3])
    hull = cv.solid.copy(); dot(cv, -1, -7, AMBER); bead(cv, -3, 2, 1.3, hull)
    outline(cv); return cv

def leech(seed=26):
    """the leech, mouth down: banded chitin over a swollen red body, a toothed sucker"""
    rng = np.random.default_rng(seed); cv = Canvas(26, 36)
    body = P(cv, [(0, -16), (5, -14), (8, -6), (8, 4), (6, 11), (0, 14), (-6, 11), (-8, 4), (-8, -6), (-5, -14)])
    lump(cv, body, rng=rng)
    for i, y0 in enumerate((-14, -8, -2, 4)):
        w = 6.5 if i in (1, 2) else 5.5
        b = P(cv, [(0, y0 - 1), (w, y0), (w + 0.5, y0 + 3), (0, y0 + 4.5), (-w - 0.5, y0 + 3), (-w, y0)])
        plate(cv, b, base=3 if i % 2 == 0 else 2, panel=False)
        rivet(cv, -w + 1.5, y0 + 1)
    hull = cv.solid.copy()
    sk = disc(cv, 0, 13, 4.2); cv.put(sk, FLESH[1]); cv.put(sk & ~shrink(sk), OL)
    for k in range(8):
        a = k * math.pi / 4; dot(cv, math.cos(a) * 3, 13 + math.sin(a) * 3, BONE_T)
    eye(cv, 0, 13, 1.8, slit=False)
    thin_vein(cv, [(-1, -12), (-3, -6), (-2, 0), (-4, 6)], hull)
    outline(cv); return cv

def sp_core(seed=27):
    """the Spindle's hub: a ring of saw teeth in two layers round a triangular core"""
    rng = np.random.default_rng(seed); cv = Canvas(66, 66)
    for i in range(16):
        a = i * math.pi / 8 + 0.1
        plate(cv, P(cv, rot([(0, -18), (5, -21), (3, -31), (-1, -27), (-3, -20)], a)), base=1, panel=False)
    for i in range(16):
        a = i * math.pi / 8
        t = P(cv, rot([(0, -17), (4, -20), (2, -29), (-1, -26), (-3, -19)], a)); plate(cv, t, base=3, panel=False)
        e = rot([(1.5, -21), (1.8, -27)], a); line(cv, e, STEEL[5], 1, t)
    ring = sector(cv, 0, 0, 13, 19, 0, 2 * math.pi - 1e-3); plate(cv, ring, base=2, panel=False)
    for i in range(12):
        a = i * math.pi / 6
        line(cv, [(math.cos(a) * 13.5, math.sin(a) * 13.5), (math.cos(a) * 18.5, math.sin(a) * 18.5)], STEEL[1], 1, ring)
        rivet(cv, math.cos(a + 0.26) * 16, math.sin(a + 0.26) * 16)
    hub = disc(cv, 0, 0, 13); cv.put(hub, DARK); cv.put(hub & ~shrink(hub), OL)
    tri = P(cv, rot([(0, -12), (10.4, 6), (-10.4, 6)], 0)); plate(cv, tri, base=3, panel=False)
    tri2 = P(cv, rot([(0, -8), (7, 4), (-7, 4)], 0)); plate(cv, tri2, base=2, panel=False, bevel=False)
    for (x, y) in ((0, -10), (8.6, 5), (-8.6, 5)): light(cv, x, y, AMBER)
    socket_eye(cv, 0, 0, 4.2)
    hull = cv.solid.copy()
    for a in (2.5, 3.0, 3.6): bead(cv, math.cos(a) * 18, math.sin(a) * 18, 2.0, hull)
    thin_vein(cv, [(-4, 1), (-9, 4), (-13, 8)], hull)
    outline(cv); return cv

def sp_arm(seed=28):
    """one of the Spindle's three arms: a jointed spar through the hub with a weighted pod at the end"""
    rng = np.random.default_rng(seed); cv = Canvas(32, 74)
    # the spar runs from the top down through the hub to the pod
    under = P(cv, [(-3, -34), (3, -34), (5, 28), (-5, 28)]); plate(cv, under, base=1, panel=False)
    for i in range(7):
        y0 = -32 + i * 8.6; w = 4 + (i > 3) * 1
        seg = P(cv, [(-w, y0), (w, y0), (w + 1, y0 + 3), (w, y0 + 7), (-w, y0 + 7), (-w - 1, y0 + 3)])
        plate(cv, seg, base=3 if i % 2 else 2, panel=False)
        rivet(cv, -w + 1, y0 + 2)
        if i in (2, 5):
            for sx in (1, -1): plate(cv, P(cv, [(sx * w, y0 + 2), (sx * (w + 5), y0 + 1), (sx * (w + 4), y0 + 4), (sx * w, y0 + 5)]), base=2, panel=False, bevel=False)
    hull = cv.solid.copy(); line(cv, [(2, -30), (2, 24)], STEEL[5], 1, hull)
    top = disc(cv, 0, -33, 3.2); plate(cv, top, base=2, panel=False); dot(cv, 0, -33, CORE[3])
    pod = disc(cv, 0, 30, 6.2); plate(cv, pod, base=3, panel=False)
    ring = disc(cv, 0, 30, 4.2); cv.put(ring, DARK); eye(cv, 0, 30, 3.0, slit=False)
    thin_vein(cv, [(-2, 8), (-3, 14), (-2, 20), (-3, 26)], cv.solid.copy())
    bead(cv, -5, 12, 1.5, cv.solid.copy())
    outline(cv); return cv

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    for n, f in (('drone', drone), ('needler', needler), ('bloom', bloom), ('husk', husk), ('sower', sower),
                 ('lam_head', lam_head), ('lam_seg', lam_seg), ('lam_seg2', lambda: lam_seg(29, True)), ('tur_base', tur_base),
                 ('tur_gun', tur_gun), ('mite', mite), ('leech', leech), ('sp_core', sp_core), ('sp_arm', sp_arm)):
        save(f(), os.path.join(out, 'ly_' + n + '.png'))
    print('ok')
