# GRAFT v36: THE ROOT, the final guardian (replaces the petal crown). The seed the hive grew its mind from, hanging
# off a great stalk out of the top of the screen. Its body is a violet chitin seed sheathed in four husk leaves; four
# jointed root limbs hang from sockets on its flanks and end in thorn bulbs that peel open; inside the husk is the
# mind, a lobed crimson mass threaded with gold.
# Sprites (all centred on their pivot):
#   rt_seed      the seed body, stalk and sockets, with the mind showing (the husk leaves are drawn over it)
#   rt_leaf      one husk leaf, pivot at the seed's centre, pointing +x (drawn turned to four diagonals)
#   rt_seg       one limb segment, pivot at its back joint, pointing +x
#   rt_bulb      a shut thorn bulb, pivot at its stem, pointing +y (down)
#   rt_bulb_open the same bulb peeled open on an eye of the mind
#   python3 tools/art/fx/root.py OUTDIR      (preview sheet)  -- export goes through export.py / stage35.py
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (greeble, pipe, shift, grow, shrink, line, dot, disc, mass, lump, outline,
                       trim, grille, save, OL, STEEL, DARK, FLESH, CORE, BONE, hx)
from layered import P, thin_vein
from stage35 import mk, reg, rplate, glowdisc, trim_poly, rivets_on, limb, GOLD, VIOLET, Z

from possessed import Canvas
from layered import socket_eye
TAU = 2 * math.pi
RS = 1.75   # the Root is drawn 1.75x bigger than the other bosses, at the same texel size, so it carries more detail
def mkR(w, h): return Canvas(int(w * Z * RS) + 2, int(h * Z * RS) + 2, Z * RS)
BARK = [hx(c) for c in ('#0a0512', '#1a0d2a', '#2e1c48', '#4c3474', '#7a60aa', '#c0aef0')]
def bez(pts, n):
    out = []
    for i in range(n):
        u = i / (n - 1); q = list(pts)
        while len(q) > 1: q = [(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u) for a, b in zip(q[:-1], q[1:])]
        out.append(q[0])
    return out
def sym(pts): return pts + [(-x, y) for x, y in reversed(pts)]
def ALLM(cv): return np.ones_like(cv.solid)
VD = [VIOLET[0], VIOLET[0], VIOLET[1], VIOLET[2], VIOLET[3], VIOLET[4]]   # chitin: the violet ramp stepped down a notch
SOCKETS = [(-30, 6), (30, 6), (-21, 28), (21, 28)]   # limb roots on the seed, design units

def mind(cv, cx, cy, rx, ry, rng):
    """the mind: a lobed crimson mass in a dark cavity ringed with teeth, gold filaments over it, one bright pupil"""
    cav = cv.cover(lambda X, Y: ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 < 1)
    cv.put(cav, hx('#12040c'))
    lobes = []
    for i in range(13):
        a = i * TAU / 13 + rng.uniform(-0.2, 0.2); r = rng.uniform(0.35, 0.62)
        lobes.append((cx + math.cos(a) * rx * r, cy + math.sin(a) * ry * r, rng.uniform(0.26, 0.36) * min(rx, ry)))
    for i in range(6):
        a = i * TAU / 6 + 0.5
        lobes.append((cx + math.cos(a) * rx * 0.3, cy + math.sin(a) * ry * 0.3, 0.3 * min(rx, ry)))
    lobes.append((cx, cy, 0.42 * min(rx, ry)))
    mass(cv, lobes, cav, ramp=CORE)
    for i in range(11):
        a = i * TAU / 11 + 0.3
        thin_vein(cv, [(cx + math.cos(a) * rx * 0.15, cy + math.sin(a) * ry * 0.15), (cx + math.cos(a + 0.4) * rx * 0.55, cy + math.sin(a + 0.4) * ry * 0.55), (cx + math.cos(a + 0.2) * rx * 0.88, cy + math.sin(a + 0.2) * ry * 0.88)], cav)
    for i in range(7):
        a = i * TAU / 7
        pts = [(cx + math.cos(a + u * 0.8) * rx * (0.28 + u * 0.5), cy + math.sin(a + u * 0.8) * ry * (0.28 + u * 0.5)) for u in np.linspace(0, 1, 6)]
        line(cv, pts, GOLD[3], 1, cav)
        dot(cv, *pts[-1], GOLD[5])
    # teeth round the cavity's rim, pointing in
    for i in range(22):
        a = i * TAU / 22
        c, s = math.cos(a), math.sin(a)
        th = P(cv, [(cx + c * rx * 1.02 - s * 1.6, cy + s * ry * 1.02 + c * 1.6), (cx + c * rx * 0.84, cy + s * ry * 0.84), (cx + c * rx * 1.02 + s * 1.6, cy + s * ry * 1.02 - c * 1.6)])
        cv.put(th, BONE[3]); cv.put(th & ~shift(th, 0, 1), BONE[4])
    glowdisc(cv, cx, cy, min(rx, ry) * 0.2, CORE); cv.put(cv.cover(lambda X, Y: (np.abs(X - cx) < 0.8) & (np.abs(Y - cy) < min(rx, ry) * 0.14)), OL)
    return cav

def thorn(cv, x, y, a, L, w=2.2, ramp=None):
    c, s = math.cos(a), math.sin(a)
    th = P(cv, [(x - s * w, y + c * w), (x + c * L, y + s * L), (x + s * w, y - c * w)])
    rplate(cv, th, base=4, ramp=ramp or VD, panel=False, rivets=False); return th

def rt_seed(seed=91):
    rng = np.random.default_rng(seed); cv = mkR(124, 152)
    # the stub of the stalk where it grips the seed: a ribbed trunk in two collar bands (the stalk is drawn over its top)
    st = P(cv, sym([(0, -64), (13, -64), (12, -52), (15, -40), (0, -38)])); rplate(cv, st, base=2, ramp=BARK, rivets=False)
    for y in (-58, -48):
        cb = P(cv, sym([(0, y - 2.5), (15, y - 2.5), (15, y + 2), (0, y + 2)])); rplate(cv, cb, base=2, panel=False, rivets=False)
        trim(cv, [(-14, y - 2), (14, y - 2)], cb, 1); rivets_on(cv, [(-11, y), (-4, y), (4, y), (11, y)], cb)
    for sx in (1, -1): thin_vein(cv, [(sx * 8, -64), (sx * 5, -54), (sx * 9, -44), (sx * 6, -38)], st)
    # edge thorns on the seed's silhouette, behind the body
    for sx in (1, -1):
        for k in range(7):
            a = -math.pi / 2 + sx * (0.55 + k * 0.33); ex, ey = math.cos(a) * 39, 2 + math.sin(a) * 45
            thorn(cv, ex, ey, a + sx * 0.18, 7 + (k % 2) * 4, 2.4)
    # the seed: a tall ovoid of violet chitin, banded into plates
    body = cv.cover(lambda X, Y: (X / 40) ** 2 + ((Y - 2) / 46) ** 2 < 1)
    lump(cv, body, ramp=VD, rng=rng)
    for k in range(13):
        a = -math.pi / 2 + (k - 6) * 0.25
        line(cv, [(math.cos(a) * 12, 2 + math.sin(a) * 14), (math.cos(a) * 39, 2 + math.sin(a) * 45)], VIOLET[1], 1, body)
        line(cv, [(math.cos(a) * 12 + 0.7, 2 + math.sin(a) * 14), (math.cos(a) * 39 + 0.7, 2 + math.sin(a) * 45)], VIOLET[4], 1, body)
    for f in (0.62, 0.84):
        arc = [(math.cos(a) * 40 * f, 2 + math.sin(a) * 46 * f) for a in np.linspace(-0.2, math.pi + 0.2, 40)]
        line(cv, arc, OL, 1, body); line(cv, [(x, y + 0.7) for x, y in arc], VIOLET[4], 1, body)
        arc2 = [(math.cos(a) * 40 * f, 2 + math.sin(a) * 46 * f) for a in np.linspace(math.pi + 0.5, TAU - 0.5, 30)]
        line(cv, arc2, OL, 1, body); line(cv, [(x, y + 0.7) for x, y in arc2], VIOLET[4], 1, body)
    for k in range(13):
        a = -math.pi / 2 + (k - 6) * 0.25
        for f in (0.62, 0.84): dot(cv, math.cos(a) * 40 * f, 2 + math.sin(a) * 46 * f, GOLD[4])
    # a steel girdle round the shoulders, gold-rivetted, with vent slots
    gd = cv.cover(lambda X, Y: ((X / 41) ** 2 + ((Y - 2) / 47) ** 2 < 1) & (Y > -36) & (Y < -29) & (np.abs(X) > 12))
    rplate(cv, gd, base=2, panel=False, rivets=False); trim(cv, [(-26, -35), (-13, -36)], gd, 1); trim(cv, [(13, -36), (26, -35)], gd, 1)
    for sx in (1, -1):
        rivets_on(cv, [(sx * 16, -32.5), (sx * 22, -32.5), (sx * 28, -31.5)], gd)
        for k in range(3): line(cv, [(sx * (17 + k * 3.5), -34), (sx * (17 + k * 3.5), -31)], OL, 1, gd)
    # little eyes of the mind looking out between the plates
    for (x, y, r) in ((-31, -16, 2.6), (31, -16, 2.6), (-12, 40, 2.2), (12, 40, 2.2), (-36, 20, 1.8), (36, 20, 1.8)):
        socket_eye(cv, x, y, r)
    # the root spike below, barbed, with rootlets fanning off it and seed pods at their tips
    spike = P(cv, [(-10, 40), (10, 40), (4, 64), (0, 74), (-4, 64)]); lump(cv, spike, ramp=VD, rng=rng)
    trim(cv, [(-8, 44), (-2, 68)], spike, 1)
    for k in range(4):
        y = 46 + k * 6; w = 8 - k * 1.6
        for sx in (1, -1): thorn(cv, sx * w, y, math.pi / 2 + sx * -1.0, 5, 1.6)
    for sx in (1, -1):
        for k in range(4):
            pts = [(sx * (6 + k * 5), 38), (sx * (10 + k * 8), 51 + k * 3), (sx * (8 + k * 10), 61 + k * 4), (sx * (6 + k * 11), 68 + k * 3)]
            line(cv, pts, OL, 3); line(cv, pts, VIOLET[2], 2); line(cv, pts, VIOLET[3], 1)
            if k % 2:
                px_, py_ = pts[-1]; pod = disc(cv, px_, py_ + 2, 2.6, 1.3); lump(cv, pod, ramp=VD, rng=rng)
                cv.put(cv.cover(lambda X, Y: (np.abs(X - px_) < 0.6) & (np.abs(Y - py_ - 2) < 2)), CORE[3])
    # graft creeping out of the sockets over the chitin
    for (x, y) in SOCKETS:
        sx = 1 if x > 0 else -1
        mass(cv, [(x - sx * 7, y - 6, 3.2), (x - sx * 10, y - 2, 2.4), (x - sx * 4, y + 8, 2.6)], body, ramp=FLESH)
        thin_vein(cv, [(x - sx * 8, y - 6), (x - sx * 16, y - 14), (x - sx * 18, y - 24)], body)
        thin_vein(cv, [(x - sx * 6, y + 8), (x - sx * 12, y + 16), (x - sx * 10, y + 26)], body)
    # the collar where the stalk grips the seed: steel claws with gold edges and a rivet each
    for sx in (1, -1):
        for k in range(3):
            x0 = sx * (6 + k * 8)
            cl = P(cv, [(x0 - 3, -42), (x0 + 3, -42), (x0 + sx * 7, -29 + k * 3), (x0 + sx * 2, -24 + k * 3)]); rplate(cv, cl, base=3)
            trim(cv, [(x0 + sx * 3, -41), (x0 + sx * 7, -29 + k * 3)], cl, 1); rivets_on(cv, [(x0 + sx * 1.5, -37)], cl)
    # the mind inside: it shows wherever the husk leaves part or are torn away
    mind(cv, 0, 4, 26, 32, rng)
    # sockets for the four root limbs: steel rings with gold teeth and a flesh plug
    for (x, y) in SOCKETS:
        s_ = disc(cv, x, y, 8.5); rplate(cv, s_, base=2, panel=False, rivets=False)
        cv.put(disc(cv, x, y, 5.8), OL); lump(cv, disc(cv, x, y, 5.2), ramp=FLESH, rng=rng)
        for k in range(8): a = k * TAU / 8; dot(cv, x + math.cos(a) * 7.2, y + math.sin(a) * 7.2, GOLD[4])
        for k in range(4): a = k * TAU / 4 + 0.4; cv.put(disc(cv, x + math.cos(a) * 8.6, y + math.sin(a) * 8.6, 1.4), STEEL[3])
    outline(cv); return cv

def rt_leaf(seed=92):
    """one husk leaf: a curved chitin shield over a quarter of the seed, ribbed and veined, gold-rimmed, thorned"""
    rng = np.random.default_rng(seed); cv = mkR(100, 100)
    span = 0.86
    RIM = lambda a: 27 + 21 * math.cos(a / span * math.pi / 2) ** 1.6   # a pointed petal, longest down its middle
    def polar(r, a): return (math.cos(a) * r, math.sin(a) * r * 1.12)
    edge = [polar(RIM(-span + 2 * span * i / 20), -span + 2 * span * i / 20) for i in range(21)]
    lf = P(cv, [polar(5, -span * 0.6)] + edge + [polar(5, span * 0.6)])
    rplate(cv, lf, base=3, ramp=VD, rivets=False)
    for k in range(9):
        a = -span + (k + 0.5) * 2 * span / 9
        line(cv, [polar(9, a), polar(RIM(a) - 2, a)], VIOLET[1], 1, lf); line(cv, [polar(9, a + 0.025), polar(RIM(a) - 3, a + 0.025)], VIOLET[4], 1, lf)
        for r in (16, 26, 36):
            if r < RIM(a) - 6:
                b = a + (0.09 if k % 2 else -0.09)
                line(cv, [polar(r, a), polar(r + 5, b)], VIOLET[2], 1, lf)
    for r in (20, 31):
        arc = [polar(r, -span * 0.82 + 1.64 * span * i / 24) for i in range(25)]
        line(cv, arc, OL, 1, lf); line(cv, [(x + 0.6, y) for x, y in arc], VIOLET[4], 1, lf)
        rivets_on(cv, arc[2::5], lf)
    trim(cv, edge, lf, 1)
    inner = [polar(RIM(-span + 2 * span * i / 20) - 4, -span + 2 * span * i / 20) for i in range(3, 18)]
    line(cv, inner, GOLD[2], 1, lf)
    # the thorn at the tip and spurs along the rim
    thorn(cv, *polar(45, 0), 0, 12, 2.6)
    for a in (-0.62, -0.32, 0.32, 0.62):
        x, y = polar(RIM(a) - 1, a); thorn(cv, x, y, math.atan2(y, x) + (0.25 if a > 0 else -0.25), 6, 1.8)
    # a steel hinge at the root with rivets, two lamps of the mind
    hg = P(cv, [polar(4, -0.55), polar(13, -0.45), polar(13, 0.45), polar(4, 0.55)]); rplate(cv, hg, base=2, panel=False)
    rivets_on(cv, [polar(9, -0.3), polar(9, 0.3)], hg)
    glowdisc(cv, *polar(25, 0), 2.2, CORE); glowdisc(cv, *polar(36, 0), 1.4, CORE)
    # graft creeping along one edge
    mass(cv, [(*polar(24, -span + 0.12), 2.8), (*polar(29, -span + 0.2), 2.4), (*polar(34, -span + 0.18), 1.8)], lf)
    thin_vein(cv, [polar(26, -span + 0.1), polar(18, -0.45), polar(12, -0.1)], lf)
    thin_vein(cv, [polar(33, -span + 0.18), polar(38, -0.35), polar(42, -0.15)], lf)
    outline(cv); return cv

def rt_seg(seed=93):
    """a limb segment: a knuckle of violet chitin plates over a flesh joint, thorns up its back, a gold-edged cuff"""
    rng = np.random.default_rng(seed); cv = mkR(42, 32)
    jt = disc(cv, 0, 0, 7.5); lump(cv, jt, ramp=FLESH, rng=rng)
    for k in range(5): a = k * TAU / 5; thin_vein(cv, [(0, 0), (math.cos(a) * 6, math.sin(a) * 6)], jt)
    body = P(cv, [(2, -9), (20, -8.5), (27, -4), (27, 4), (20, 8.5), (2, 9)]); rplate(cv, body, base=3, ramp=VD, rivets=False)
    for x in (7, 12, 17, 22): line(cv, [(x, -8), (x + 1, 8)], OL, 1, body); line(cv, [(x + 1, -8), (x + 2, 8)], VIOLET[4], 1, body)
    cuff = P(cv, [(2, -9), (6, -9), (6, 9), (2, 9)]); rplate(cv, cuff, base=2, panel=False, rivets=False)
    trim(cv, [(5, -8), (5, 8)], cuff, 1); rivets_on(cv, [(3.5, -5), (3.5, 0), (3.5, 5)], cuff)
    for x in (8, 14, 20):
        thorn(cv, x, -8, -math.pi / 2 + 0.5, 7, 2)
    for x in (11, 19): thorn(cv, x, 8, math.pi / 2 + 0.6, 4, 1.4)
    trim(cv, [(6, 8), (20, 7.5), (26, 4)], body, 1)
    thin_vein(cv, [(6, 2), (14, 3), (24, 1)], body); thin_vein(cv, [(8, -3), (16, -4)], body)
    glowdisc(cv, 23, 0, 1.4, CORE)
    outline(cv); return cv

def rt_bulb(open_=False, seed=94):
    """the thorn bulb at a limb's tip. Shut: violet petals wrapped tight, barbed and banded. Open: eight petals peeled
    back on an eye of the mind, ringed with teeth"""
    rng = np.random.default_rng(seed); cv = mkR(58, 62)
    col = P(cv, [(-7, -27), (7, -27), (8, -18), (-8, -18)]); rplate(cv, col, base=2)
    trim(cv, [(-7, -19), (7, -19)], col, 1); rivets_on(cv, [(-4, -23), (4, -23)], col)
    if open_:
        cav = disc(cv, 0, 4, 13.5); cv.put(cav, hx('#12040c'))
        mass(cv, [(0, 4, 8.5), (-4.5, 0, 4), (4.5, 0, 4), (0, 9.5, 4), (-5, 8, 3), (5, 8, 3)], cav, ramp=CORE)
        glowdisc(cv, 0, 4, 4.4, CORE); cv.put(cv.cover(lambda X, Y: (np.abs(X) < 0.8) & (np.abs(Y - 4) < 3.4)), OL); dot(cv, -1.5, 2.5, CORE[5])
        for k in range(8):
            a = -math.pi / 2 + (k - 3.5) * 0.5
            c, s = math.cos(a), math.sin(a)
            pet = P(cv, [(c * 10 - s * 4.5, 4 + s * 10 + c * 4.5), (c * 25 - s * 5.5, 4 + s * 25 + c * 5.5), (c * 29, 4 + s * 29), (c * 25 + s * 5.5, 4 + s * 25 - c * 5.5), (c * 10 + s * 4.5, 4 + s * 10 - c * 4.5)])
            rplate(cv, pet, base=3, ramp=VD, rivets=False)
            line(cv, [(c * 11, 4 + s * 11), (c * 27, 4 + s * 27)], VIOLET[1], 1, pet)
            line(cv, [(c * 12 - s * 3, 4 + s * 12 + c * 3), (c * 24 - s * 4, 4 + s * 24 + c * 4)], GOLD[3], 1, pet)
            thorn(cv, c * 28, 4 + s * 28, a, 6, 1.8)
        for k in range(16):
            a = k * TAU / 16; c, s = math.cos(a), math.sin(a)
            th = P(cv, [(c * 13.6 - s * 1.2, 4 + s * 13.6 + c * 1.2), (c * 10.8, 4 + s * 10.8), (c * 13.6 + s * 1.2, 4 + s * 13.6 - c * 1.2)])
            cv.put(th, BONE[3]); cv.put(th & ~shift(th, 0, 1), BONE[4])
        for a in (0.4, 1.6, 2.8, 4.0, 5.2): thin_vein(cv, [(math.cos(a) * 4, 4 + math.sin(a) * 4), (math.cos(a) * 9, 4 + math.sin(a) * 9)], cav)
    else:
        bud = cv.cover(lambda X, Y: (X / 15.5) ** 2 + ((Y - 2) / 20.5) ** 2 < 1); lump(cv, bud, ramp=VD, rng=rng)
        for k in range(7):
            x = -13 + k * 4.4
            line(cv, [(x * 0.4, -16), (x, 2), (x * 0.3, 20)], VIOLET[1], 1, bud); line(cv, [(x * 0.4 + 0.8, -16), (x + 0.8, 2), (x * 0.3 + 0.8, 20)], VIOLET[4], 1, bud)
        for y in (-8, 10):
            bd = bud & cv.cover(lambda X, Y: np.abs(Y - y) < 1.4); rplate(cv, bd, base=2, panel=False, rivets=False, ramp=GOLD)
        for (x, y, d) in ((-15, -4, -1), (15, -4, 1), (-14, 7, -1), (14, 7, 1), (-7, 17, -1), (7, 17, 1), (-10, -14, -1), (10, -14, 1)):
            thorn(cv, x, y, math.atan2(1, d * 2.2) if d > 0 else math.pi - math.atan2(1, 2.2), 7, 2)
        thorn(cv, 0, 19, math.pi / 2, 9, 3)
        cv.put(cv.cover(lambda X, Y: (np.abs(X) < 1.2) & (Y > -8) & (Y < 12)), CORE[2]); dot(cv, 0, 0, CORE[4]); dot(cv, 0, 6, CORE[3])
    outline(cv); return cv

# ---------------- the crown: the root mass the seed hangs from, across the top of the screen ----------------
CROWN_EYES = [(-104, 30, 9), (-56, 38, 8), (56, 38, 8), (104, 30, 9)]   # (x, y, r) design units from the crown's centre
CROWN_ANCHOR = (0, 34)
def rt_crown(seed=95):
    """seven gnarled trunks out of the top of the screen braid down into one knot over the seed; the outer ones droop
    off the sides as hanging tendrils. Steel bands clamp them, flesh vines wind round them, pods hang off them, and
    four lidded sockets wait along its underside"""
    rng = np.random.default_rng(seed); cv = mkR(300, 118)
    ax, ay = CROWN_ANCHOR
    paths = [
        ([(-150, -40), (-120, -30), (-128, 4), (-142, 30), (-150, 56)], 10, 3),     # outer drooping tendrils
        ([(150, -40), (120, -30), (128, 4), (142, 30), (150, 56)], 10, 3),
        ([(-132, -62), (-110, -18), (-60, 14), (-14, 28), (ax - 4, ay)], 13, 7),
        ([(132, -62), (110, -18), (60, 14), (14, 28), (ax + 4, ay)], 13, 7),
        ([(-84, -62), (-74, -22), (-34, 6), (ax - 6, ay - 4)], 11, 7),
        ([(84, -62), (74, -22), (34, 6), (ax + 6, ay - 4)], 11, 7),
        ([(-32, -62), (-36, -30), (-10, -6), (ax - 3, ay - 6)], 12, 8),
        ([(32, -62), (36, -30), (10, -6), (ax + 3, ay - 6)], 12, 8),
        ([(-150, -10), (-112, 8), (-86, 30), (-72, 48), (-66, 58)], 6, 2),          # roots hanging down under the mass
        ([(150, -10), (112, 8), (86, 30), (72, 48), (66, 58)], 6, 2),
        ([(-100, 0), (-90, 22), (-96, 44), (-90, 58)], 5, 2),
        ([(100, 0), (90, 22), (96, 44), (90, 58)], 5, 2),
        ([(-40, 10), (-30, 36), (-36, 52)], 4, 1.6), ([(40, 10), (30, 36), (36, 52)], 4, 1.6),
    ]
    # the deep tangle behind: a dark mass of roots filling the top, and the braided shelf along the underside that
    # the sockets sit in
    BARKD = [BARK[0], BARK[0], BARK[1], BARK[2], BARK[3], BARK[4]]
    back = []
    for k in range(23):
        x = -154 + k * 14; back.append((x + rng.uniform(-3, 3), -50 + rng.uniform(-4, 4), rng.uniform(13, 17)))
        if abs(x) > 20: back.append((x * 0.96 + rng.uniform(-3, 3), -26 + rng.uniform(-4, 4), rng.uniform(10, 13) * (1 - abs(x) / 400)))
    for k in range(19):
        x = -126 + k * 14
        if abs(x) < 10: continue
        back.append((x, 28 + rng.uniform(-2, 2) - 4 * math.cos(x / 126 * math.pi / 2), rng.uniform(10, 12.5)))
        back.append((x * 0.98, 12 + rng.uniform(-3, 3), rng.uniform(8, 10)))
    mass(cv, back, None, ramp=BARKD)
    bk = cv.solid.copy()
    for k in range(26):
        x0 = rng.uniform(-150, 150); pts = bez([(x0, -60), (x0 + rng.uniform(-20, 20), -30), (x0 * 0.8 + rng.uniform(-10, 10), rng.uniform(-10, 30))], 10)
        line(cv, pts, BARK[0], 1, bk); line(cv, [(x + 0.7, y) for x, y in pts], BARK[3], 1, bk)
    circ, curves = [], []
    for pts, r0, r1 in paths:
        n = int(sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts[:-1], pts[1:])) / 2.2) + 4
        cs = bez(pts, n); curves.append((cs, r0, r1))
        for i, (x, y) in enumerate(cs):
            u = i / (n - 1); r = r0 + (r1 - r0) * u
            circ.append((x + rng.uniform(-0.5, 0.5), y + rng.uniform(-0.5, 0.5), r * (1 + 0.12 * math.sin(i * 1.7))))
    circ.append((ax, ay - 2, 13)); circ.append((ax - 8, ay - 8, 10)); circ.append((ax + 8, ay - 8, 10))
    mass(cv, circ, None, ramp=BARK)
    allm = cv.solid.copy()
    # grooves of bark along each trunk, a gold filament down the big ones, and flesh vines winding round them
    # (only the turns in front of the trunk are drawn)
    def frame(cs, i):
        (x0, y0), (x1, y1) = cs[max(0, i - 1)], cs[min(len(cs) - 1, i + 1)]; L = math.hypot(x1 - x0, y1 - y0) or 1
        return -(y1 - y0) / L, (x1 - x0) / L
    for cs, r0, r1 in curves:
        n = len(cs)
        rr = lambda i: r0 + (r1 - r0) * i / (n - 1)
        for side in (-0.45, 0.35):
            g = [(cs[i][0] + frame(cs, i)[0] * rr(i) * side, cs[i][1] + frame(cs, i)[1] * rr(i) * side) for i in range(1, n - 1)]
            if len(g) > 1: line(cv, g, BARK[1], 1, allm)
        if r0 >= 11:
            g = [(cs[i][0] - frame(cs, i)[0] * rr(i) * 0.1, cs[i][1] - frame(cs, i)[1] * rr(i) * 0.1) for i in range(2, n - 2)]
            for k, (x, y) in enumerate(g[3::6]): dot(cv, x, y, GOLD[4]); dot(cv, x + 0.6, y + 0.6, GOLD[1])
        if r0 >= 10:
            ph = rng.uniform(0, TAU)
            for i in range(1, n - 2):
                w0, w1 = i * 0.2 + ph, (i + 1) * 0.2 + ph
                if math.cos(w0) < 0: continue
                p = [(cs[j][0] + frame(cs, j)[0] * rr(j) * 0.85 * math.sin(w), cs[j][1] + frame(cs, j)[1] * rr(j) * 0.85 * math.sin(w)) for j, w in ((i, w0), (i + 1, w1))]
                m = line(cv, p, None, 2, allm); cv.put(shift(m, 1, 1) & allm & ~m, FLESH[0]); cv.put(m, FLESH[3]); cv.put(m & ~shift(m, 0, 1), FLESH[4])
    # pods hanging off the tips of the thin roots, a slit of light in each
    for cs, r0, r1 in curves:
        if r0 <= 6:
            x, y = cs[-1]
            if abs(x) > 146: continue
            pd = disc(cv, x, y + 3, 3.4, 1.4); lump(cv, pd, ramp=VD, rng=rng)
            cv.put(cv.cover(lambda X, Y: (np.abs(X - x) < 0.7) & (np.abs(Y - y - 3) < 3)), CORE[3])
    # steel bands clamping the big trunks, gold-edged and rivetted
    for cs, r0, r1 in curves:
        if r0 < 10: continue
        n = len(cs)
        for f in (0.22, 0.55):
            i = int(f * (n - 1)); nx_, ny_ = frame(cs, i); tx, ty = ny_, -nx_; r = (r0 + (r1 - r0) * f) * 1.05; x, y = cs[i]
            bd = P(cv, [(x - tx * 2.4 - nx_ * r, y - ty * 2.4 - ny_ * r), (x + tx * 2.4 - nx_ * r, y + ty * 2.4 - ny_ * r), (x + tx * 2.4 + nx_ * r, y + ty * 2.4 + ny_ * r), (x - tx * 2.4 + nx_ * r, y - ty * 2.4 + ny_ * r)])
            rplate(cv, bd, base=2, panel=False, rivets=False); trim(cv, [(x - tx * 2 - nx_ * r * 0.9, y - ty * 2 - ny_ * r * 0.9), (x - tx * 2 + nx_ * r * 0.9, y - ty * 2 + ny_ * r * 0.9)], bd, 1)
            rivets_on(cv, [(x + nx_ * r * 0.55, y + ny_ * r * 0.55), (x - nx_ * r * 0.55, y - ny_ * r * 0.55)], bd)
    # lumps of graft flesh where trunks cross, with small eyes of the mind in them
    for (x, y, r) in ((-60, -8, 6), (60, -8, 6), (-108, -22, 5), (108, -22, 5), (-22, -26, 5), (22, -26, 5), (0, -46, 6)):
        mass(cv, [(x, y, r), (x - r * 0.7, y + r * 0.5, r * 0.6), (x + r * 0.7, y + r * 0.4, r * 0.55)], None, ramp=FLESH)
        socket_eye(cv, x, y - r * 0.15, max(1.6, r * 0.32))
    # the steel collar ring at the knot where the stalk leaves
    cl = cv.cover(lambda X, Y: ((X - ax) ** 2 / 15 ** 2 + (Y - ay - 4) ** 2 / 6 ** 2 < 1)); rplate(cv, cl, base=2, panel=False, rivets=False)
    cv.put(cv.cover(lambda X, Y: ((X - ax) ** 2 / 9 ** 2 + (Y - ay - 5) ** 2 / 3.4 ** 2 < 1)), OL)
    trim(cv, [(ax - 13, ay + 2), (ax + 13, ay + 2)], cl, 1)
    for k in range(8): a = math.pi + k * math.pi / 7; dot(cv, ax + math.cos(a) * 12, ay + 4 + math.sin(a) * 4.6, GOLD[4])
    # the lidded sockets along the underside: dark hollows rimmed with a fleshy ring and bone teeth
    for (x, y, r) in CROWN_EYES:
        mass(cv, [(x + math.cos(a) * r * 1.05, y + math.sin(a) * r * 0.8, r * 0.42) for a in np.linspace(0, TAU, 12, endpoint=False)], None, ramp=FLESH)
        cv.put(cv.cover(lambda X, Y: ((X - x) / r) ** 2 + ((Y - y) / (r * 0.75)) ** 2 < 1), hx('#12040c'))
        for k in range(10):
            a = k * TAU / 10; c, s = math.cos(a), math.sin(a)
            th = P(cv, [(x + c * r - s * 1.1, y + s * r * 0.75 + c * 1.1), (x + c * r * 0.78, y + s * r * 0.58), (x + c * r + s * 1.1, y + s * r * 0.75 - c * 1.1)])
            cv.put(th, BONE[3])
    outline(cv); return cv

def rt_eye(open_=False, seed=96):
    """an eye in the crown's sockets. Shut: two fleshy lids sewn with a steel staple. Open: a red eye with a gold iris
    and a slit pupil"""
    rng = np.random.default_rng(seed); cv = mkR(22, 18)
    r = 8.4
    ball = cv.cover(lambda X, Y: (X / r) ** 2 + (Y / (r * 0.74)) ** 2 < 1)
    if open_:
        cv.put(ball, CORE[2]); d = np.hypot(cv.x + 2.4, cv.y + 2) / r
        cv.put(ball & (d < 0.95), CORE[3]); cv.put(ball & (d < 0.45), CORE[4]); cv.put(ball & ~shrink(ball), CORE[0])
        ir = disc(cv, 0, 0, 3.8); cv.put(ir, GOLD[3]); cv.put(ir & ~shrink(ir), GOLD[1]); cv.put(disc(cv, -0.8, -0.8, 2.2) & ir, GOLD[4])
        cv.put(cv.cover(lambda X, Y: (np.abs(X) < 0.9) & (np.abs(Y) < 3.4)), OL)
        dot(cv, -2.4, -2.2, CORE[5]); dot(cv, -1.6, -2.2, CORE[5])
        for a in (0.6, 2.5, 3.6, 5.4): thin_vein(cv, [(math.cos(a) * 4.2, math.sin(a) * 3.2), (math.cos(a) * 7.6, math.sin(a) * 5.4)], ball)
    else:
        lump(cv, ball, ramp=FLESH, rng=rng)
        seam = cv.cover(lambda X, Y: np.abs(Y - 0.08 * X * X / r) < 0.55) & ball; cv.put(seam, FLESH[0])
        line(cv, [(-r * 0.8, 0.6), (0, 1.4), (r * 0.8, 0.6)], FLESH[4], 1, ball)
        stp = P(cv, [(-1.4, -3.4), (1.4, -3.4), (1.4, 3.4), (-1.4, 3.4)]); rplate(cv, stp, base=3, panel=False, rivets=False)
        dot(cv, 0, -2.4, STEEL[5])
    outline(cv); return cv

def rt_stalk(seed=97):
    """the stalk between the crown's knot and the seed: a ribbed trunk in collar bands, pointing down (+y)"""
    rng = np.random.default_rng(seed); cv = mkR(30, 44)
    st = P(cv, sym([(0, -21), (11, -21), (9, -6), (11, 8), (9, 21), (0, 21)])); rplate(cv, st, base=2, ramp=BARK, rivets=False)
    for k in range(5): x = -7 + k * 3.5; line(cv, [(x, -21), (x * 0.85, 0), (x, 21)], BARK[1], 1, st)
    for y in (-14, 1, 15):
        cb = P(cv, sym([(0, y - 2.4), (12, y - 2.4), (12, y + 2), (0, y + 2)])); rplate(cv, cb, base=2, panel=False, rivets=False)
        trim(cv, [(-11, y - 2), (11, y - 2)], cb, 1); rivets_on(cv, [(-8, y), (0, y), (8, y)], cb)
    for sx in (1, -1):
        pts = [(sx * 6, -21), (sx * 3, -8), (sx * 7, 6), (sx * 4, 21)]
        m = line(cv, pts, None, 2, st); cv.put(shift(m, 1, 1) & st & ~m, FLESH[0]); cv.put(m, FLESH[3])
    outline(cv); return cv

def rt_knot(seed=98):
    """a swelling of graft flesh on the stalk, a lidded socket at its heart (the knot eye sits in it)"""
    rng = np.random.default_rng(seed); cv = mkR(40, 34)
    mass(cv, [(0, 0, 10), (-8, -4, 6), (8, -4, 6), (-7, 6, 5.5), (7, 6, 5.5), (0, -9, 5), (0, 10, 5)], None, ramp=FLESH)
    allm = cv.solid.copy()
    for a in np.linspace(0, TAU, 9, endpoint=False): thin_vein(cv, [(math.cos(a) * 6, math.sin(a) * 5), (math.cos(a + 0.3) * 14, math.sin(a + 0.3) * 11)], allm)
    for sx in (1, -1):
        cl = P(cv, [(sx * 9, -12), (sx * 16, -6), (sx * 15, 4), (sx * 12, 0)]); rplate(cv, cl, base=3)
        trim(cv, [(sx * 10, -11), (sx * 15, -6)], cl, 1)
    r = 7
    cv.put(cv.cover(lambda X, Y: (X / r) ** 2 + (Y / (r * 0.75)) ** 2 < 1), hx('#12040c'))
    for k in range(10):
        a = k * TAU / 10; c, s = math.cos(a), math.sin(a)
        th = P(cv, [(c * r - s * 1.1, s * r * 0.75 + c * 1.1), (c * r * 0.76, s * r * 0.56), (c * r + s * 1.1, s * r * 0.75 - c * 1.1)]); cv.put(th, BONE[3])
    outline(cv); return cv

ALL = {'rt_seed': rt_seed, 'rt_leaf': rt_leaf, 'rt_seg': rt_seg, 'rt_bulb': lambda: rt_bulb(False), 'rt_bulb_open': lambda: rt_bulb(True),
       'rt_crown': rt_crown, 'rt_eye': lambda: rt_eye(False), 'rt_eye_open': lambda: rt_eye(True), 'rt_stalk': rt_stalk, 'rt_knot': rt_knot}
if __name__ == '__main__':
    out = sys.argv[1]
    for n, f in ALL.items(): save(f(), os.path.join(out, n + '.png')); print(n)
