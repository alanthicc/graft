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

TAU = 2 * math.pi
def sym(pts): return pts + [(-x, y) for x, y in reversed(pts)]
def ALLM(cv): return np.ones_like(cv.solid)
VD = [VIOLET[0], VIOLET[0], VIOLET[1], VIOLET[2], VIOLET[3], VIOLET[4]]   # chitin: the violet ramp stepped down a notch
SOCKETS = [(-30, 6), (30, 6), (-21, 28), (21, 28)]   # limb roots on the seed, design units

def mind(cv, cx, cy, rx, ry, rng):
    """the mind: a lobed crimson mass in a dark cavity, gold filaments over it, one bright pupil"""
    cav = cv.cover(lambda X, Y: ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 < 1)
    cv.put(cav, hx('#12040c'))
    lobes = []
    for i in range(9):
        a = i * TAU / 9 + rng.uniform(-0.2, 0.2); r = rng.uniform(0.35, 0.6)
        lobes.append((cx + math.cos(a) * rx * r, cy + math.sin(a) * ry * r, rng.uniform(0.32, 0.42) * min(rx, ry)))
    lobes.append((cx, cy, 0.5 * min(rx, ry)))
    mass(cv, lobes, cav, ramp=CORE)
    for i in range(7):
        a = i * TAU / 7 + 0.3
        thin_vein(cv, [(cx + math.cos(a) * rx * 0.15, cy + math.sin(a) * ry * 0.15), (cx + math.cos(a + 0.4) * rx * 0.55, cy + math.sin(a + 0.4) * ry * 0.55), (cx + math.cos(a + 0.2) * rx * 0.85, cy + math.sin(a + 0.2) * ry * 0.85)], cav)
    for i in range(5):
        a = i * TAU / 5
        line(cv, [(cx + math.cos(a) * rx * 0.3, cy + math.sin(a) * ry * 0.3), (cx + math.cos(a + 0.6) * rx * 0.75, cy + math.sin(a + 0.6) * ry * 0.75)], GOLD[3], 1, cav)
    glowdisc(cv, cx, cy, min(rx, ry) * 0.22, CORE)
    return cav

def rt_seed(seed=91):
    rng = np.random.default_rng(seed); cv = mk(118, 150)
    # the stalk out of the top of the screen: a ribbed trunk in collar bands, fibres twisting down it
    st = P(cv, sym([(0, -75), (15, -75), (13, -56), (16, -40), (0, -38)])); rplate(cv, st, base=2, ramp=VD, rivets=False)
    for y in (-70, -60, -50):
        cb = P(cv, sym([(0, y - 3), (16, y - 3), (16, y + 2), (0, y + 2)])); rplate(cv, cb, base=2, panel=False, rivets=False)
        trim(cv, [(-15, y - 2), (15, y - 2)], cb, 1)
    for sx in (1, -1):
        thin_vein(cv, [(sx * 9, -75), (sx * 5, -62), (sx * 10, -50), (sx * 6, -40)], st)
        pipe(cv, [(sx * 13, -74), (sx * 13, -42)], ALLM(cv), 1)
    # the seed: a tall ovoid of violet chitin over a ribbed flesh base, flaring to a root spike below
    body = cv.cover(lambda X, Y: (X / 40) ** 2 + ((Y - 2) / 46) ** 2 < 1)
    lump(cv, body, ramp=VD, rng=rng)
    for k in range(9):
        a = -math.pi / 2 + (k - 4) * 0.33
        line(cv, [(math.cos(a) * 12, 2 + math.sin(a) * 14), (math.cos(a) * 38, 2 + math.sin(a) * 44)], VIOLET[1], 1, body)
    spike = P(cv, [(-9, 40), (9, 40), (3, 66), (0, 72), (-3, 66)]); lump(cv, spike, ramp=VD, rng=rng)
    trim(cv, [(-7, 44), (-2, 66)], spike, 1)
    for sx in (1, -1):
        for k in range(3):
            rl = line(cv, [(sx * (6 + k * 6), 38), (sx * (10 + k * 9), 52 + k * 4), (sx * (8 + k * 11), 62 + k * 5)], VIOLET[2], 2)
            line(cv, [(sx * (6 + k * 6), 38), (sx * (10 + k * 9), 52 + k * 4), (sx * (8 + k * 11), 62 + k * 5)], VIOLET[3], 1)
    # the collar where the stalk grips the seed: steel claws with gold edges
    for sx in (1, -1):
        for k in range(3):
            x0 = sx * (6 + k * 8)
            cl = P(cv, [(x0 - 3, -42), (x0 + 3, -42), (x0 + sx * 6, -30 + k * 3), (x0 + sx * 2, -26 + k * 3)]); rplate(cv, cl, base=3)
            trim(cv, [(x0 + sx * 3, -41), (x0 + sx * 6, -30 + k * 3)], cl, 1)
    # the mind inside: it shows wherever the husk leaves part or are torn away
    mind(cv, 0, 4, 26, 32, rng)
    # sockets for the four root limbs: steel rings with gold teeth and a flesh plug
    for (x, y) in SOCKETS:
        s_ = disc(cv, x, y, 8); rplate(cv, s_, base=2, panel=False, rivets=False)
        cv.put(disc(cv, x, y, 5.5), OL); lump(cv, disc(cv, x, y, 5), ramp=FLESH, rng=rng)
        for k in range(6): a = k * TAU / 6; dot(cv, x + math.cos(a) * 7, y + math.sin(a) * 7, GOLD[4])
    outline(cv); return cv

def rt_leaf(seed=92):
    """one husk leaf: a curved chitin shield over a quarter of the seed, ribbed, gold-rimmed, a thorn at its tip"""
    rng = np.random.default_rng(seed); cv = mk(100, 100)
    span = 0.86
    RIM = lambda a: 27 + 21 * math.cos(a / span * math.pi / 2) ** 1.6   # a pointed petal, longest down its middle
    def polar(r, a): return (math.cos(a) * r, math.sin(a) * r * 1.12)
    # the outline runs root -> scalloped rim -> root
    lf = P(cv, [polar(5, -span * 0.6)] + [polar(RIM(-span + 2 * span * i / 14), -span + 2 * span * i / 14) for i in range(15)] + [polar(5, span * 0.6)])
    rplate(cv, lf, base=3, ramp=VD, rivets=False)
    for k in range(7):
        a = -span + (k + 0.5) * 2 * span / 7
        line(cv, [polar(9, a), polar(RIM(a) - 2, a)], VIOLET[1], 1, lf); line(cv, [polar(9, a + 0.03), polar(RIM(a) - 3, a + 0.03)], VIOLET[3], 1, lf)
    for r in (22,):
        arc = [polar(r, -span * 0.8 + 1.6 * span * i / 16) for i in range(17)]
        line(cv, arc, OL, 1, lf); line(cv, [(x + 0.6, y) for x, y in arc], VIOLET[3], 1, lf)
    trim(cv, [polar(RIM(-span + 2 * span * i / 14), -span + 2 * span * i / 14) for i in range(15)], lf, 1)
    # the thorn at the tip and two small spurs
    th = P(cv, [polar(45, -0.07), polar(56, 0), polar(45, 0.07)]); rplate(cv, th, base=4, ramp=VD, panel=False, rivets=False)
    for a in (-0.45, 0.45):
        sp = P(cv, [polar(RIM(a) - 1, a - 0.07), polar(RIM(a) + 5, a), polar(RIM(a) - 1, a + 0.07)]); rplate(cv, sp, base=4, ramp=VD, panel=False, rivets=False)
    # a steel hinge at the root, a lamp, rivets
    hg = P(cv, [polar(4, -0.5), polar(12, -0.4), polar(12, 0.4), polar(4, 0.5)]); rplate(cv, hg, base=2, panel=False)
    glowdisc(cv, *polar(24, 0), 1.8, CORE)
    # graft creeping along one edge
    mass(cv, [(*polar(24, -span + 0.12), 2.6), (*polar(28, -span + 0.2), 2.2)], lf)
    thin_vein(cv, [polar(26, -span + 0.1), polar(16, -0.4), polar(12, -0.1)], lf)
    outline(cv); return cv

def rt_seg(seed=93):
    """a limb segment: a knuckle of violet chitin plates over a flesh joint, thorns up its back"""
    rng = np.random.default_rng(seed); cv = mk(40, 30)
    jt = disc(cv, 0, 0, 7); lump(cv, jt, ramp=FLESH, rng=rng)
    body = P(cv, [(2, -9), (20, -8), (26, -4), (26, 4), (20, 8), (2, 9)]); rplate(cv, body, base=3, ramp=VD, rivets=False)
    for x in (8, 14, 20): line(cv, [(x, -8), (x + 1, 8)], OL, 1, body); line(cv, [(x + 1, -8), (x + 2, 8)], VIOLET[4], 1, body)
    for x in (6, 13, 20):
        th = P(cv, [(x - 2, -8), (x + 3, -14), (x + 3, -8)]); rplate(cv, th, base=4, ramp=VD, panel=False, rivets=False)
    trim(cv, [(3, 8), (20, 7), (25, 4)], body, 1)
    thin_vein(cv, [(3, 2), (12, 3), (22, 1)], body)
    outline(cv); return cv

def rt_bulb(open_=False, seed=94):
    """the thorn bulb at a limb's tip. Shut: violet petals wrapped tight, barbed. Open: the petals peeled back on an
    eye of the mind"""
    rng = np.random.default_rng(seed); cv = mk(56, 60)
    # the stem collar
    col = P(cv, [(-6, -26), (6, -26), (7, -18), (-7, -18)]); rplate(cv, col, base=2); trim(cv, [(-6, -19), (6, -19)], col, 1)
    if open_:
        cav = disc(cv, 0, 4, 13); cv.put(cav, hx('#12040c'))
        mass(cv, [(0, 4, 8.5), (-4, 0, 4), (4, 0, 4), (0, 9, 4)], cav, ramp=CORE)
        glowdisc(cv, 0, 4, 4.2, CORE); cv.put(disc(cv, 0, 4, 1.6), OL); dot(cv, -1, 3, CORE[5])
        for k in range(6):
            a = -math.pi / 2 + (k - 2.5) * 0.62
            c, s = math.cos(a), math.sin(a)
            pet = P(cv, [(c * 9 - s * 5, 4 + s * 9 + c * 5), (c * 26 - s * 6, 4 + s * 26 + c * 6), (c * 30, 4 + s * 30), (c * 26 + s * 6, 4 + s * 26 - c * 6), (c * 9 + s * 5, 4 + s * 9 - c * 5)])
            rplate(cv, pet, base=3, ramp=VD, rivets=False)
            line(cv, [(c * 10, 4 + s * 10), (c * 28, 4 + s * 28)], VIOLET[1], 1, pet)
            th = P(cv, [(c * 28 - s * 2, 4 + s * 28 + c * 2), (c * 34, 4 + s * 34), (c * 28 + s * 2, 4 + s * 28 - c * 2)]); rplate(cv, th, base=4, ramp=VD, panel=False, rivets=False)
        for a in (0.4, 1.6, 2.8, 4.0, 5.2): thin_vein(cv, [(math.cos(a) * 4, 4 + math.sin(a) * 4), (math.cos(a) * 11, 4 + math.sin(a) * 11)], cav)
    else:
        bud = cv.cover(lambda X, Y: (X / 15) ** 2 + ((Y - 2) / 20) ** 2 < 1); lump(cv, bud, ramp=VD, rng=rng)
        for k in range(5):
            x = -12 + k * 6
            line(cv, [(x * 0.4, -16), (x, 2), (x * 0.3, 20)], VIOLET[1], 1, bud); line(cv, [(x * 0.4 + 1, -16), (x + 1, 2), (x * 0.3 + 1, 20)], VIOLET[4], 1, bud)
        for (x, y, d) in ((-14, -4, -1), (14, -4, 1), (-13, 8, -1), (13, 8, 1), (-6, 18, -1), (6, 18, 1)):
            th = P(cv, [(x, y - 2), (x + d * 7, y + 1), (x, y + 2)]); rplate(cv, th, base=4, ramp=VD, panel=False, rivets=False)
        tip = P(cv, [(-3, 19), (3, 19), (0, 28)]); rplate(cv, tip, base=4, ramp=VD, panel=False, rivets=False)
        cv.put(cv.cover(lambda X, Y: (np.abs(X) < 1.2) & (Y > -8) & (Y < 12)), CORE[2]); dot(cv, 0, 0, CORE[4])
    outline(cv); return cv

ALL = {'rt_seed': rt_seed, 'rt_leaf': rt_leaf, 'rt_seg': rt_seg, 'rt_bulb': lambda: rt_bulb(False), 'rt_bulb_open': lambda: rt_bulb(True)}
if __name__ == '__main__':
    out = sys.argv[1]
    for n, f in ALL.items(): save(f(), os.path.join(out, n + '.png')); print(n)
