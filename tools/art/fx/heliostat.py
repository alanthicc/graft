# GRAFT v36: HELIOSTAT, the Stage 3 end boss (replaces the Corona). A deep, heavily plated sun battleship seen from
# above, bow down at the player, run through with conduits and the hive's veins. A sun-lens tower amidships throws a
# beam to a flock of mirror satellites that bounce it round the screen. The hull is built in two halves on a centre seam: when the arms are gone
# the halves slide apart and show the reactor, a caged sun.
# Sprites: hs_hullL / hs_hullR (the same canvas, each half cleared of the other), hs_core (the reactor between them),
# hs_sat (a mirror satellite, pivot at its dish).
#   python3 tools/art/fx/heliostat.py OUTDIR      (preview sheet)  -- export goes through export.py / stage35.py
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (greeble, pipe, shift, grow, shrink, line, dot, disc, mass, lump, outline, quad_strip,
                       trim, grille, save, OL, STEEL, DARK, FLESH, CORE, BONE, FLAME, hx)
from layered import P, thin_vein
from stage35 import mk, reg, rplate, glowdisc, trim_poly, rivets_on, limb, GOLD, SUN, ICE, Z

TAU = 2 * math.pi
def ALLM(cv): return np.ones_like(cv.solid)
def sym(pts): return pts + [(-x, y) for x, y in reversed(pts)]
LENS = (0, -44)         # the sun-lens tower (design units, game x0.85)
CORE_Y = 10             # the caged sun under the bridge dome
TUR = (64, -34)         # the shoulder turrets that cross needles
POD = (100, 20)         # the flank gun pods

def can(cv, x, y, r, rim=CORE):
    """an engine can seen end-on: a ribbed drum, a coloured lip, a dark grate with a hot core"""
    d = disc(cv, x, y, r); rplate(cv, d, base=1, panel=False, rivets=False)
    cv.put(disc(cv, x, y, r - 1.2) & ~disc(cv, x, y, r - 2.6), rim[2]); cv.put(disc(cv, x - 0.6, y - 0.6, r - 1.2) & ~disc(cv, x, y, r - 1.8), rim[3])
    g = disc(cv, x, y, r - 3); cv.put(g, DARK)
    for k in range(-2, 3): line(cv, [(x + k * (r - 3) / 2.6, y - r + 3.4), (x + k * (r - 3) / 2.6, y + r - 3.4)], STEEL[1], 1, g)
    line(cv, [(x - r + 3.4, y), (x + r - 3.4, y)], STEEL[1], 1, g); glowdisc(cv, x, y, max(1.2, r * 0.22), SUN)
    for k in range(8): a = k * TAU / 8; dot(cv, x + math.cos(a) * (r - 0.6), y + math.sin(a) * (r - 0.6), STEEL[4])

def barrels(cv, x, y0, y1, n, gap, w=2):
    for k in range(n):
        bx = x + (k - (n - 1) / 2) * gap
        m = line(cv, [(bx, y0), (bx, y1)], None, w + 1); cv.put(m, STEEL[1]); cv.put(m & ~shift(m, 1, 0), STEEL[3])
        cv.put(disc(cv, bx, y1, w * 0.7 + 0.5), GOLD[2]); dot(cv, bx, y1, DARK)
        for yy in (y0 + (y1 - y0) * 0.35, y0 + (y1 - y0) * 0.7): cv.put(disc(cv, bx, yy, w * 0.7 + 0.4), STEEL[4])

def hs_hull_full(seed=81):
    rng = np.random.default_rng(seed); cv = mk(244, 226)
    def pl(pts, **k):
        rplate(cv, P(cv, pts), **k); rplate(cv, P(cv, [(-x, y) for x, y in pts]), **k)
    # solar collector vanes fanned out behind the outriggers: framed grids of dark cells with amber catch-lines
    def vane(sx, ox, oy, a0, ln, wd):
        c, s_ = math.cos(a0), math.sin(a0); px, py = -s_, c
        pts = [(ox + px * -wd / 2, oy + py * -wd / 2), (ox + c * ln + px * -wd / 2, oy + s_ * ln + py * -wd / 2),
               (ox + c * ln + px * wd / 2, oy + s_ * ln + py * wd / 2), (ox + px * wd / 2, oy + py * wd / 2)]
        pts = [(sx * x, y) for x, y in pts]
        vm = P(cv, pts); cv.put(vm, OL); inner = shrink(vm, 1); cv.put(inner, hx('#1c2a4a'))
        cv.put(inner & shift(inner, 1, 1) & ~shift(inner, -1, -1), hx('#2f4778'))
        for k in range(1, 8):
            f = k / 8; line(cv, [(sx * (ox + c * ln * f + px * -wd / 2), oy + s_ * ln * f + py * -wd / 2), (sx * (ox + c * ln * f + px * wd / 2), oy + s_ * ln * f + py * wd / 2)], GOLD[1], 1, inner)
        line(cv, [(sx * ox, oy), (sx * (ox + c * ln), oy + s_ * ln)], GOLD[3], 1, inner)
        dot(cv, sx * (ox + c * (ln - 3)), oy + s_ * (ln - 3), SUN[4]); dot(cv, sx * (ox + c * ln * 0.5), oy + s_ * ln * 0.5, SUN[3])
    for sx in (1, -1):
        for (a0, ln, wd) in ((-0.12, 44, 11), (-0.58, 40, 11), (-1.04, 32, 10)):
            vane(sx, 70, -62, a0, ln, wd)
        hub = disc(cv, sx * 70, -62, 7); rplate(cv, hub, base=2, panel=False, rivets=False); cv.put(disc(cv, sx * 70, -62, 3), GOLD[3])
    # outriggers under the wings: dark plate, flap slats on the trailing edge
    pl([(44, -44), (98, -34), (116, -14), (118, 12), (108, 34), (78, 46), (44, 42)], base=1)
    for q in quad_strip((116, -12), (108, 32), 5, 5, 1, 0.25): pl(q, base=1, panel=False)
    # the flank gun pods: armoured drums slung under the outriggers, triple barrels down at the player
    for sx in (1, -1):
        x, y = sx * POD[0], POD[1]
        barrels(cv, x, y + 6, y + 30, 3, 4.2, 2)
        pd = P(cv, reg(8, 13, math.pi / 8, x, y, 1.25)); rplate(cv, pd, base=3); trim_poly(cv, reg(8, 11.5, math.pi / 8, x, y, 1.25), pd, 1)
        cv.put(disc(cv, x, y - 2, 6), OL); rplate(cv, disc(cv, x, y - 2, 5), base=1, panel=False, rivets=False); glowdisc(cv, x, y - 2, 2.4, SUN)
        for yy in (y + 8, y + 12): line(cv, [(x - 7, yy), (x + 7, yy)], OL, 1, pd)
    # the main hull: a broad, deep armoured body tapering to the bow
    hull = P(cv, sym([(0, -94), (32, -92), (60, -80), (80, -58), (88, -28), (86, 4), (76, 30), (58, 54), (36, 74), (18, 88), (0, 94)]))
    rplate(cv, hull, base=2)
    # an armour belt round the rim, a shade darker, so the deck reads as raised
    belt = hull & ~shrink(hull, 6); rplate(cv, belt, base=1, panel=False)
    cv.put(shrink(hull, 6) & ~shrink(hull, 7), OL)
    # deck plates in courses, stepping down toward the bow
    for (y0, y1, w0, w1, b) in ((-86, -66, 34, 58, 3), (-64, -48, 62, 76, 2), (-4, 12, 80, 74, 3), (14, 30, 72, 62, 2), (32, 48, 60, 48, 3), (50, 64, 46, 32, 2), (66, 80, 30, 18, 3)):
        m = P(cv, sym([(0, y0), (w0, y0), (w1, y1), (0, y1)])) & hull; rplate(cv, m, base=b)
        line(cv, [(-w0 + 2, y0), (w0 - 2, y0)], OL, 1, m); line(cv, [(-w0 + 3, y0 + 1), (w0 - 3, y0 + 1)], STEEL[5], 1, m)
    # a raised armoured spine down the middle, ribbed
    sp = P(cv, sym([(0, -92), (14, -90), (16, -60), (12, 70), (0, 80)])) & hull; rplate(cv, sp, base=3)
    for y in range(-86, 70, 7): line(cv, [(-12, y), (12, y)], OL, 1, sp); line(cv, [(-11, y + 1), (11, y + 1)], STEEL[4], 1, sp)
    # trenches either side of the spine
    for sx in (1, -1): cv.put(P(cv, [(sx * 15, -84), (sx * 18, -84), (sx * 16, 70), (sx * 13, 70)]) & hull & ~sp, DARK)
    # raised armour blocks amidships between the turrets and the conduits, with hatches and warning bars
    for sx in (1, -1):
        ab = P(cv, [(sx * 24, -26), (sx * 52, -22), (sx * 56, -8), (sx * 24, -10)]) & hull; rplate(cv, ab, base=4)
        trim(cv, [(sx * 26, -25), (sx * 51, -21)], ab, 1)
        for k in range(3): x = sx * (30 + k * 8); cv.put(P(cv, [(x - 2.5, -19), (x + 2.5, -19), (x + 2.5, -13), (x - 2.5, -13)]), STEEL[2]); dot(cv, x, -16, SUN[3])
        cv.put(P(cv, [(sx * 60, -4), (sx * 74, -2), (sx * 74, 1), (sx * 60, -1)]) & hull, CORE[2])
        cv.put(P(cv, [(sx * 30, 52), (sx * 40, 50), (sx * 40, 53), (sx * 30, 55)]) & hull, CORE[2])
        cv.put(P(cv, [(sx * 66, -66), (sx * 74, -58), (sx * 72, -56), (sx * 64, -64)]) & hull, CORE[2])
    # heat radiators on the aft deck, louvred
    for sx in (1, -1):
        rd = P(cv, [(sx * 24, -82), (sx * 50, -76), (sx * 56, -60), (sx * 26, -64)]) & hull; rplate(cv, rd, base=1, panel=False)
        for k in range(6): f = k / 6; line(cv, [(sx * (25 + 2 * f), -81 + 17 * f), (sx * (50 + 6 * f), -75 + 15 * f)], OL, 1, rd)
        for k in range(6): f = k / 6 + 0.06; line(cv, [(sx * (25 + 2 * f), -80 + 17 * f), (sx * (50 + 6 * f), -74 + 15 * f)], SUN[1], 1, rd)
    # an engine block across the stern carrying four cans, flames trailing back
    eb = P(cv, sym([(0, -104), (56, -100), (60, -86), (0, -84)])); rplate(cv, eb, base=1)
    for (x, y, r) in ((20, -98, 11), (44, -93, 9.5)):
        for sx in (1, -1):
            for j, c in enumerate(FLAME[::-1]):
                cv.put(cv.cover(lambda X, Y, j=j, x=sx * x, y=y, r=r: (np.abs(X - x) < r * 0.55 - j * 1.1) & (Y < y - r + 3 + j * 0.5) & (Y > y - r - 6 + j * 1.8)), c)
            can(cv, sx * x, y, r)
    # the shoulder turrets: twin guns on armoured octagons
    for sx in (1, -1):
        x, y = sx * TUR[0], TUR[1]
        bs = P(cv, reg(8, 15, math.pi / 8, x, y)); rplate(cv, bs, base=3); trim_poly(cv, reg(8, 13, math.pi / 8, x, y), bs, 1)
        barrels(cv, x - sx * 0, y + 2, y + 22, 2, 5, 2)
        tt = disc(cv, x, y, 9); rplate(cv, tt, base=2, panel=False, rivets=False); cv.put(disc(cv, x, y, 9) & ~disc(cv, x, y, 8), OL)
        cv.put(P(cv, [(x - 5, y - 3), (x + 5, y - 3), (x + 4, y + 4), (x - 4, y + 4)]), STEEL[4]); glowdisc(cv, x, y - 0.5, 2, SUN)
        for k in range(8): a = k * TAU / 8; dot(cv, x + math.cos(a) * 12, y + math.sin(a) * 12, GOLD[4])
    # conduit bundles: three pipes each side from the reactor out to the gun pods, and coolant lines aft to the engines
    for sx in (1, -1):
        for j, dy in enumerate((0, 5, 10)):
            pipe(cv, [(sx * 22, 2 + dy), (sx * 42, -2 + dy), (sx * 62, 4 + dy), (sx * 84, 12 + dy)], cv.solid, 1)
        for j, x in enumerate((20, 26)):
            pipe(cv, [(sx * x, -24), (sx * (x + 2), -48), (sx * (x + 8), -72)], hull, 1)
        pipe(cv, [(sx * 18, 30), (sx * 34, 44), (sx * 44, 58)], hull, 1)
        # couplings: gold collars where the bundle meets the deck
        for (x, y) in ((42, 3), (62, 9)): cv.put(P(cv, [(sx * x - 1.5, y - 5), (sx * x + 1.5, y - 5), (sx * x + 1.5, y + 12), (sx * x - 1.5, y + 12)]) & cv.solid, GOLD[2])
        # broadside lamps along the flank
        for k, y in enumerate((-16, -4, 8, 20, 32)): glowdisc(cv, sx * (80 - k * 1.2 - (k > 2) * 3 * (k - 2)), y, 1.3, SUN)
        grille(cv, sx * 40 - 7, 36, 14, 10, hull, 5)
        grille(cv, sx * 50 - 6, -44, 12, 8, hull, 4)
        rivets_on(cv, [(sx * 56, -74), (sx * 74, -52), (sx * 82, -22), (sx * 44, 62), (sx * 30, 78)], hull)
    # the centre seam the hull splits along, with lock bars across it
    line(cv, [(0, -94), (0, 94)], OL, 1); line(cv, [(1, -92), (1, 92)], STEEL[1], 1, hull)
    for y in (-70, -24, 40, 60, 78):
        lb = P(cv, [(-7, y - 2), (7, y - 2), (7, y + 2), (-7, y + 2)]); rplate(cv, lb, base=4, panel=False, rivets=False); dot(cv, 0, y, SUN[3])
    # the bridge dome over the reactor: twelve armoured petals round a vent ring, split down the middle
    br = P(cv, reg(12, 27, 0, 0, CORE_Y)); rplate(cv, br, base=3); trim_poly(cv, reg(12, 25, 0, 0, CORE_Y), br, 1)
    for k in range(12):
        a = k * TAU / 12 + TAU / 24; line(cv, [(math.cos(a) * 12, CORE_Y + math.sin(a) * 12), (math.cos(a) * 23, CORE_Y + math.sin(a) * 23)], OL, 1, br)
        dot(cv, math.cos(a) * 21, CORE_Y + math.sin(a) * 21, STEEL[5])
    cv.put(disc(cv, 0, CORE_Y, 11), OL); cv.put(disc(cv, 0, CORE_Y, 10), STEEL[1])
    for k in range(8): a = k * TAU / 8; line(cv, [(math.cos(a) * 4, CORE_Y + math.sin(a) * 4), (math.cos(a) * 9, CORE_Y + math.sin(a) * 9)], SUN[1], 1)
    glowdisc(cv, 0, CORE_Y, 4.4, SUN)
    # the sun-lens tower: a stepped octagonal mast with a great amber lens in a gold bezel
    tw = P(cv, reg(8, 21, math.pi / 8, *LENS)); rplate(cv, tw, base=2)
    tw2 = P(cv, reg(8, 15.5, math.pi / 8, *LENS)); rplate(cv, tw2, base=3)
    cv.put(disc(cv, LENS[0], LENS[1], 11), OL); cv.put(disc(cv, LENS[0], LENS[1], 10.5) & ~disc(cv, LENS[0], LENS[1], 8.8), GOLD[3])
    glowdisc(cv, LENS[0], LENS[1], 8.4, SUN)
    for k in range(8): a = k * TAU / 8 + math.pi / 8; dot(cv, math.cos(a) * 18, LENS[1] + math.sin(a) * 18, STEEL[5])
    # the split ram at the bow
    for sx in (1, -1):
        tk = P(cv, [(sx * 4, 78), (sx * 22, 74), (sx * 20, 88), (sx * 9, 104), (sx * 4, 96)]); rplate(cv, tk, base=3)
        trim(cv, [(sx * 21, 76), (sx * 19, 88), (sx * 9, 103)], tk, 1)
        line(cv, [(sx * 8, 80), (sx * 7, 96)], OL, 1, tk); dot(cv, sx * 13, 82, SUN[4])
    trim(cv, [(-34, -91), (34, -91)], hull, 1)
    trim(cv, [(-76, 30), (-58, 54), (-36, 74), (-18, 88), (0, 94), (18, 88), (36, 74), (58, 54), (76, 30)], hull, 1)
    free = shrink(hull, 3) & ~cv.cover(lambda X, Y: np.hypot(X, Y - CORE_Y) < 30) & ~cv.cover(lambda X, Y: np.hypot(X, Y - LENS[1]) < 24) & ~cv.cover(lambda X, Y: np.abs(X) < 17)
    free &= ~cv.cover(lambda X, Y: np.hypot(np.abs(X) - TUR[0], Y - TUR[1]) < 18) & ~cv.cover(lambda X, Y: (np.abs(X) > 18) & (Y > -8) & (Y < 26))
    greeble(cv, free, rng, 22, ((4, 8), (2, 5)))
    # the graft: a wound across the right bow welling flesh, veins crawling along the conduits on both sides
    h_ = cv.solid.copy()
    for cr in ([(26, 40), (34, 48), (42, 54), (50, 50), (58, 42), (66, 34)],):
        m = line(cv, cr, None, 5, h_); g = grow(m, 1) & h_
        cv.put(shift(g, 0, -1) & ~g & h_, STEEL[5]); cv.put(shift(g, 0, 1) & ~g & h_, OL)
        lump(cv, g, rng=rng)
        mass(cv, [(x + rng.uniform(-1, 1), y + rng.uniform(-1, 1), rng.uniform(3.2, 4.8)) for (x, y) in cr[1:-1]], h_)
    mass(cv, [(46, 58, 5), (40, 60, 3.6), (52, 56, 3), (44, 64, 2.8), (62, 40, 3)], h_)
    for vp in ([(32, 44), (24, 30), (22, 14), (30, 0), (44, 6), (60, 12), (78, 20)], [(58, 42), (72, 30), (86, 26), (98, 30)],
               [(46, 60), (36, 72), (26, 82)], [(26, 30), (14, 26), (6, 40)], [(-24, 14), (-40, 18), (-58, 22), (-70, 26)], [(-30, -30), (-34, -50), (-30, -66)]):
        thin_vein(cv, vp, h_)
    for (x, y, r) in ((44, 10, 2.2), (62, 16, 2.4), (84, 24, 2), (-44, 18, 1.8), (-62, 22, 1.6)): mass(cv, [(x, y, r), (x + r * 0.6, y + r * 0.5, r * 0.6)], h_)
    return cv

def hs_half(side):
    cv = hs_hull_full()
    cut = (cv.x * side) < 0
    cv.px[cut] = 0; cv.solid &= ~cut
    outline(cv); return cv

def hs_core(seed=82):
    """the reactor between the halves: a caged sun in a ring of clamps, coolant coils and struts out to the hull"""
    rng = np.random.default_rng(seed); cv = mk(70, 190); C = CORE_Y
    for y in (-80, -50, -22, 44, 66, 86):
        s_ = P(cv, [(-30, y - 2.5), (30, y - 2.5), (30, y + 2.5), (-30, y + 2.5)]); rplate(cv, s_, base=1, panel=False, rivets=False)
        dot(cv, -24, y, SUN[3]); dot(cv, 24, y, SUN[3])
    sp = P(cv, [(-5, -92), (5, -92), (5, 92), (-5, 92)]); cv.put(sp, DARK)
    for x in (-12, -17, 12, 17): pipe(cv, [(x * 0.8, -90), (x, -40), (x, 60), (x * 0.8, 90)], ALLM(cv), 1)
    # coolant coils wound round the shaft above and below the cage
    for y0 in (-70, 46):
        for k in range(6):
            y = y0 + k * 4; m = line(cv, [(-10, y), (10, y + 2)], None, 2); cv.put(m, GOLD[2]); cv.put(m & ~shift(m, 0, 1), GOLD[4])
    ring = disc(cv, 0, C, 30) & ~disc(cv, 0, C, 23); rplate(cv, ring, base=3, panel=False)
    cv.put(disc(cv, 0, C, 30) & ~disc(cv, 0, C, 29), OL)
    for k in range(10):
        a = k * TAU / 10; c = P(cv, reg(4, 4.2, a + math.pi / 4, math.cos(a) * 26.5, C + math.sin(a) * 26.5)); rplate(cv, c, base=4, panel=False, rivets=False)
        dot(cv, math.cos(a) * 26.5, C + math.sin(a) * 26.5, SUN[4])
    sun = disc(cv, 0, C, 22.5); cv.put(sun, SUN[2])
    for r, c in ((20, SUN[3]), (15, SUN[4]), (8, SUN[5])): cv.put(disc(cv, -2 * (1 - r / 22), C - 2 * (1 - r / 22), r), c)
    for _ in range(22):
        a = rng.uniform(0, TAU); r = rng.uniform(9, 21); dot(cv, math.cos(a) * r, C + math.sin(a) * r, SUN[2] if rng.random() < 0.5 else SUN[5])
    # the cage bars across the sun
    for k in range(6):
        a = k * TAU / 6 + 0.3; line(cv, [(math.cos(a) * 23, C + math.sin(a) * 23), (math.cos(a) * 4, C + math.sin(a) * 4)], STEEL[1], 1)
    cv.put(disc(cv, 0, C, 4) & ~disc(cv, 0, C, 3), STEEL[2])
    outline(cv); return cv

def hs_sat(seed=86):
    """a mirror satellite: a faceted hex dish on a gimbal ring, two solar paddles, thruster nubs"""
    rng = np.random.default_rng(seed); cv = mk(76, 44)
    for sx in (1, -1):
        bm = P(cv, [(sx * 13, -1.5), (sx * 20, -1.5), (sx * 20, 1.5), (sx * 13, 1.5)]); rplate(cv, bm, base=2, panel=False, rivets=False)
        pd = P(cv, [(sx * 20, -9), (sx * 36, -8), (sx * 36, 8), (sx * 20, 9)]); cv.put(pd, OL); inner = shrink(pd, 1); cv.put(inner, hx('#1c2a4a'))
        cv.put(inner & shift(inner, 1, 1) & ~shift(inner, -1, -1), hx('#2f4778'))
        for k in range(1, 4): x = sx * (20 + k * 4); line(cv, [(x, -8), (x, 8)], GOLD[1], 1, inner)
        line(cv, [(sx * 20, 0), (sx * 36, 0)], GOLD[2], 1, inner); dot(cv, sx * 34, -6, SUN[4])
    fr = P(cv, reg(6, 17, 0)); rplate(cv, fr, base=2); trim_poly(cv, reg(6, 15.6, 0), fr, 1)
    for k in range(6):
        a = k * TAU / 6 + TAU / 12; n = P(cv, reg(4, 2.4, a, math.cos(a) * 16.5, math.sin(a) * 16.5)); rplate(cv, n, base=4, panel=False, rivets=False)
    R = 13.5
    for k in range(6):
        a0, a1 = math.pi / 6 + k * TAU / 6, math.pi / 6 + (k + 1) * TAU / 6
        tri = P(cv, [(0, 0), (math.cos(a0) * R, math.sin(a0) * R), (math.cos(a1) * R, math.sin(a1) * R)])
        lit = math.cos((a0 + a1) / 2 + 2.3)
        cv.put(tri, [ICE[2], ICE[3], ICE[4], ICE[5]][min(3, max(0, int((lit + 1) * 2)))])
        line(cv, [(0, 0), (math.cos(a0) * R, math.sin(a0) * R)], ICE[1], 1)
    for k in range(6):
        a0 = math.pi / 6 + k * TAU / 6; a1 = a0 + TAU / 6
        line(cv, [(math.cos(a0) * 7.5, math.sin(a0) * 7.5), (math.cos(a1) * 7.5, math.sin(a1) * 7.5)], ICE[1], 1)
    for _ in range(4): a = rng.uniform(0, TAU); r = rng.uniform(3, 11); dot(cv, math.cos(a) * r, math.sin(a) * r, ICE[5])
    glowdisc(cv, 0, 0, 2.6, SUN)
    outline(cv); return cv

ALL = {'hs_hullL': lambda: hs_half(-1), 'hs_hullR': lambda: hs_half(1), 'hs_core': hs_core, 'hs_sat': hs_sat}
if __name__ == '__main__':
    out = sys.argv[1]
    for n, f in ALL.items(): save(f(), os.path.join(out, n + '.png')); print(n)
