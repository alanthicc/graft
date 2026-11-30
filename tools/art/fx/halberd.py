# GRAFT v36: HALBERD, the Stage 1 mid-boss (replaces the Pollen Gate). A heavy gunship seen from above, nose down
# at the player: an engine block with twin thruster bells at the back, a long armoured fuselage with swept fins,
# a bay amidships whose two shutters slide apart to show the core, and a lance cannon down the nose: a ribbed
# barrel in gold coil bands ending in an amber emitter. Two pods hang off pylons either side and are parts of
# their own: a flak mortar drum on the left, a three-barrel gatling on the right whose gun turns on its own.
# The graft has crept in at the bay seam and along the left pylon.
# Design units here; the game draws them at Z (0.85), one texel = one game unit at the boss's scale.
#   python3 tools/art/fx/halberd.py OUTDIR      (preview sheet)  -- export goes through export.py / stage35.py
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (quad_strip, lump, greeble, pipe, Canvas, shift, grow, shrink, plate, line, dot, disc, mass, outline,
                       trim, grille, save, OL, STEEL, DARK, FLESH, CORE, AMBER, TRIM, BONE, FLAME, hx)
from layered import P, M, rivet, thin_vein, rot
from stage35 import mk, reg, rplate, glowdisc, trim_poly, rivets_on, GOLD, SUN, Z

TAU = 2 * math.pi
POD = (54, -24)        # pylon tips, design units (game x0.85)
BAY = (0, -24)         # bay centre
NOSE = (0, 116)        # lance emitter

def sym(pts): return pts + [(-x, y) for x, y in reversed(pts)]

def hb_hull(seed=61):
    rng = np.random.default_rng(seed); cv = mk(204, 268)
    def pl(pts, **k):
        rplate(cv, P(cv, pts), **k); rplate(cv, P(cv, [(-x, y) for x, y in pts]), **k)
    # the stern fluke: the halberd's back spike, a ridged blade between the engines
    fl = P(cv, sym([(0, -132), (5, -122), (9, -100), (12, -88)])); rplate(cv, fl, base=3)
    line(cv, [(0, -128), (0, -90)], STEEL[5], 1, fl); trim(cv, [(-4, -118), (0, -130), (4, -118)], grow(fl, 1), 1)
    # the axe blades: a dark under-layer of crescent armour sweeping out from the waist, flap slats on the beard
    blade = [(22, -36), (52, -56), (78, -66), (92, -54), (98, -30), (97, -4), (90, 22), (78, 46), (70, 52), (66, 42), (72, 20), (72, -2), (64, -18), (44, -14), (24, 4)]
    pl(blade, base=1)
    for q in quad_strip((97, -2), (72, 50), 6, -6, -1, 0.1): pl(q, base=1, panel=False)
    up = [(24, -30), (52, -48), (76, -56), (88, -46), (92, -26), (90, -2), (84, 20), (74, 38), (66, 34), (66, 16), (66, -6), (58, -20), (40, -14), (24, -2)]
    pl(up, base=2)
    for q in quad_strip((26, -32), (86, -52), 6, 5, 0.25, 1): pl(q, base=3, panel=False)
    bm = cv.solid.copy()
    for sx in (1, -1):
        # the cutting edge: a gold-bright bevel round the outer crescent, struts across the blade, a channel
        trim(cv, [(sx * 78, -64), (sx * 95, -44), (sx * 98, -10), (sx * 92, 18), (sx * 79, 44)], bm, 2)
        for (p0, p1) in (((34, -18), (60, -46)), ((52, -14), (82, -44)), ((62, 0), (90, -16)), ((66, 14), (86, 16))):
            line(cv, [(sx * p0[0], p0[1]), (sx * p1[0], p1[1])], OL, 1, bm); line(cv, [(sx * p0[0] + sx, p0[1]), (sx * p1[0] + sx, p1[1])], STEEL[4], 1, bm)
        ch = P(cv, [(sx * 70, -40), (sx * 84, -34), (sx * 82, 14), (sx * 76, 22), (sx * 74, -24)]) & bm
        cv.put(ch, DARK); cv.put(ch & ~shift(ch, 0, 1), OL)
        for k in range(7): dot(cv, sx * (78 - k * 0.3), -30 + k * 6, STEEL[3]); dot(cv, sx * (78 - k * 0.3) + 1, -30 + k * 6, CORE[3] if k % 3 == 0 else STEEL[2])
        for (x, y) in ((88, -48), (94, -12), (84, 30)):
            d = disc(cv, sx * x, y, 2.6); rplate(cv, d, base=3, panel=False); dot(cv, sx * x - 1, y - 1, STEEL[5])
        pipe(cv, [(sx * 26, -10), (sx * 46, -22), (sx * 64, -34), (sx * 80, -46)], bm, 1)
    # pylons where the pods hang: a socket ring on each blade root
    for sx in (1, -1):
        sk = disc(cv, sx * POD[0], POD[1], 11); rplate(cv, sk, base=1, panel=False)
        hole = disc(cv, sx * POD[0], POD[1], 7.5); cv.put(hole, DARK); cv.put(hole & ~shrink(hole), OL)
        for k in range(8): a = k * TAU / 8; dot(cv, sx * POD[0] + math.cos(a) * 9.4, POD[1] + math.sin(a) * 9.4, STEEL[4])
    free = shrink(bm, 2) & ~cv.cover(lambda X, Y: np.hypot(np.abs(X) - POD[0], Y - POD[1]) < 14) & ~cv.cover(lambda X, Y: np.abs(X) < 30)
    greeble(cv, free, rng, 14, ((4, 9), (3, 5)))
    # the engine stern: three slot nozzles in an armoured transom, flames trailing back
    eng = P(cv, sym([(0, -100), (20, -100), (30, -94), (32, -76), (26, -66)])); rplate(cv, eng, base=2)
    for x in (-17, 0, 17):
        cv.put(P(cv, [(x - 6, -104), (x + 6, -104), (x + 6, -98), (x - 6, -98)]), STEEL[1])
        cv.put(P(cv, [(x - 5, -104), (x + 5, -104), (x + 5, -103), (x - 5, -103)]), OL)
        for j, c in enumerate(FLAME[::-1]):
            cv.put(cv.cover(lambda X, Y, j=j, x=x: (np.abs(X - x) < 4.6 - j * 1.0) & (Y < -104 + j * 0.5) & (Y > -112 + j * 2.0)), c)
    for sx in (1, -1):
        grille(cv, sx * 19 - 5, -94, 10, 12, eng, 5)
        rivets_on(cv, [(sx * 28, -88), (sx * 28, -76), (sx * 8, -96)], eng)
    # the fuselage: a long keel with stepped plates, side skirts, and the spine
    fus = sym([(0, -84), (22, -82), (28, -60), (30, -30), (30, 0), (26, 30), (20, 52), (14, 64)])
    keel = P(cv, fus); rplate(cv, keel, base=3)
    pl([(0, -80), (12, -78), (16, -62), (14, -48), (0, -46)], base=3)
    for yy in (-72, -64, -56):
        for sx in (1, -1): line(cv, [(sx * 3, yy), (sx * 12, yy - 1)], OL, 1, keel); line(cv, [(sx * 3, yy + 1), (sx * 12, yy)], STEEL[5], 1, keel)
    pl([(24, -60), (34, -56), (36, -28), (30, -18), (26, -24)], base=2, panel=False)
    pl([(24, 14), (32, 10), (32, 30), (24, 42), (21, 36)], base=2, panel=False)
    for (y0, y1, w0, w1, b) in ((2, 18, 29, 28, 2), (20, 36, 27, 23, 3), (38, 52, 22, 18, 2), (54, 64, 17, 14, 3)):
        pl_ = P(cv, sym([(0, y0), (w0, y0), (w1, y1), (0, y1)])); rplate(cv, pl_, base=b)
        line(cv, [(-w0 + 1, y0), (w0 - 1, y0)], OL, 1, pl_); line(cv, [(-w0 + 2, y0 + 1), (w0 - 2, y0 + 1)], STEEL[5], 1, pl_)
    for sx in (1, -1):
        for k, yy in enumerate((-74, -66, -58, -50)): dot(cv, sx * 9, yy, STEEL[5]); dot(cv, sx * 9, yy + 1, STEEL[1])
        grille(cv, sx * 20 - 3, -44, 6, 14, keel, 5)
        glowdisc(cv, sx * 30, -40, 1.5, CORE)
        for y in (-52, -40, -30): line(cv, [(sx * 26, y), (sx * 34, y + 1)], OL, 1, keel)
    trim(cv, [(-21, -82), (21, -82)], keel, 1)
    for sx in (1, -1):
        # hatches, vents and conduit runs over the forward plates
        h_ = P(cv, [(sx * 8, 6), (sx * 18, 6), (sx * 17, 14), (sx * 8, 14)]); rplate(cv, h_, base=1, panel=False); grille(cv, min(sx * 9, sx * 16), 8, 7, 5, h_, 3)
        pipe(cv, [(sx * 22, 22), (sx * 18, 32), (sx * 14, 46)], keel, 1)
        h2 = P(cv, [(sx * 5, 40), (sx * 12, 40), (sx * 11, 48), (sx * 5, 48)]); rplate(cv, h2, base=4, panel=False); dot(cv, sx * 8, 44, CORE[3])
        for y in (24, 30): dot(cv, sx * 6, y, STEEL[5]); dot(cv, sx * 6, y + 1, OL)
        glowdisc(cv, sx * 16, 57, 1.2, SUN)
    kfree = shrink(keel, 2) & cv.cover(lambda X, Y: (np.abs(X) > 4) & (np.abs(X) < 24) & (Y > 16) & (Y < 40)) & ~cv.cover(lambda X, Y: np.abs(np.abs(X) - 18) < 4)
    greeble(cv, kfree, rng, 6, ((3, 5), (2, 3)))
    line(cv, [(0, -46), (0, -40)], STEEL[5], 1, keel); line(cv, [(0, 0), (0, 62)], STEEL[5], 1, keel)
    # the bay: a deep recess, ribbed walls, the core in a cradle of pipes, gold rim
    bay = P(cv, [(-18, -40), (18, -40), (18, -6), (-18, -6)]); cv.put(bay, DARK)
    for y in range(-37, -8, 4): line(cv, [(-17, y), (-13, y)], STEEL[1], 1, bay); line(cv, [(13, y), (17, y)], STEEL[1], 1, bay)
    pipe(cv, [(-12, -36), (-6, -30), (-6, -16), (-12, -10)], bay, 1); pipe(cv, [(12, -36), (6, -30), (6, -16), (12, -10)], bay, 1)
    cv.put(disc(cv, BAY[0], BAY[1] + 1, 10), OL); glowdisc(cv, BAY[0], BAY[1] + 1, 8.6, CORE)
    cv.put(disc(cv, 0, BAY[1] + 1, 10) & ~disc(cv, 0, BAY[1] + 1, 9), STEEL[3])
    for a in np.linspace(0, TAU, 6, endpoint=False): dot(cv, math.cos(a) * 9.6, BAY[1] + 1 + math.sin(a) * 9.6, GOLD[4])
    trim_poly(cv, [(-19, -41), (19, -41), (19, -5), (-19, -5)], grow(bay, 2) & ~bay, 1)
    # the lance: a heavy housing on the nose, a ribbed barrel in coil bands, a leaf spearhead round the emitter
    hou = P(cv, sym([(0, 56), (18, 58), (18, 76), (12, 86), (0, 88)])); rplate(cv, hou, base=3)
    grille(cv, -10, 62, 20, 14, hou, 5)
    for sx in (1, -1): pl_ = P(cv, [(sx * 18, 62), (sx * 24, 64), (sx * 22, 78), (sx * 16, 80)]); rplate(cv, pl_, base=2, panel=False); glowdisc(cv, sx * 20, 72, 1.4, CORE)
    bar = P(cv, [(-6, 86), (6, 86), (5, 118), (-5, 118)]); rplate(cv, bar, base=2)
    line(cv, [(-3, 88), (-3, 116)], STEEL[4], 1, bar); line(cv, [(3, 88), (3, 116)], STEEL[1], 1, bar)
    for y in (90, 98, 106, 114):
        coil = P(cv, [(-8, y), (8, y), (7.5, y + 3), (-7.5, y + 3)]); cv.put(coil, GOLD[3]); cv.put(coil & ~shift(coil, 0, 1), GOLD[4]); cv.put(coil & ~shift(coil, 0, -1), GOLD[1])
    tip = P(cv, sym([(0, 116), (10, 120), (12, 126), (6, 134), (0, 140)])); rplate(cv, tip, base=3)
    trim(cv, [(-11, 124), (-5, 134), (0, 139), (5, 134), (11, 124)], grow(tip, 1), 1)
    cv.put(disc(cv, 0, 126, 4.6), OL); glowdisc(cv, 0, 126, 3.4, SUN)
    # the graft: a crack across the left blade root with flesh welling up, veins down the flank, a growth at the bay seam
    hull = cv.solid.copy()
    for cr in ([(-30, -8), (-42, -16), (-54, -22), (-62, -34)], [(-68, 6), (-78, 14), (-84, 26)]):
        m = line(cv, cr, None, 4, hull); g = grow(m, 1) & hull
        cv.put(shift(g, 0, -1) & ~g & hull, STEEL[5]); cv.put(shift(g, 0, 1) & ~g & hull, OL)
        lump(cv, g, rng=rng)
        mass(cv, [(x + rng.uniform(-1, 1), y + rng.uniform(-1, 1), rng.uniform(2.8, 4.2)) for (x, y) in cr[1:-1]], hull)
    mass(cv, [(-21, -8, 4), (-24, -14, 2.8), (-18, -2, 2.6), (-26, -4, 2.2)], hull)
    thin_vein(cv, [(-22, -4), (-28, 10), (-26, 30), (-20, 46)], hull); thin_vein(cv, [(-20, 0), (-12, 14)], hull)
    for (x, y) in ((-46, -18), (-23, -11)):
        e = disc(cv, x, y, 2.0); cv.put(e, CORE[3]); dot(cv, x - 1, y - 1, CORE[5])
    outline(cv); return cv

def hb_shut(seed=62):
    """the left bay shutter (the right is mirrored): an armoured leaf with a hinge rib, rivets and a hazard notch"""
    cv = mk(24, 46)
    s_ = P(cv, [(-10, -21), (10, -21), (10, 21), (-10, 21)]); rplate(cv, s_, base=3)
    for y in (-13, -3, 7, 15): line(cv, [(-8, y), (8, y)], OL, 1, s_); line(cv, [(-8, y + 1), (8, y + 1)], STEEL[4], 1, s_)
    line(cv, [(-9, -20), (-9, 20)], STEEL[5], 1, s_)
    rivets_on(cv, [(-6, -18), (6, -18), (-6, 18), (6, 18)], s_)
    for k in range(3):
        st = P(cv, [(10, -6 + k * 5), (7, -4 + k * 5), (7, -2 + k * 5), (10, -4 + k * 5)]); cv.put(st & s_, AMBER)
    outline(cv); return cv

def hb_flak(seed=63):
    """the left pod: a squat flak drum on a collar, a mortar tube down its front, a belt feed and vents; the graft
    has the pylon socket"""
    rng = np.random.default_rng(seed); cv = mk(50, 64)
    drum = P(cv, reg(8, 19, math.pi / 8, 0, -4)); rplate(cv, drum, base=3); trim_poly(cv, reg(8, 16, math.pi / 8, 0, -4), drum, 1)
    for i in range(8):
        a = i * TAU / 8; line(cv, [(math.cos(a) * 9, -4 + math.sin(a) * 9), (math.cos(a) * 15, -4 + math.sin(a) * 15)], OL, 1, drum)
    cv.put(disc(cv, 0, -4, 8.5), STEEL[1]); cv.put(disc(cv, 0, -4, 8.5) & ~disc(cv, 0, -4, 7.5), OL)
    rivets_on(cv, reg(8, 17.5, 0, 0, -4))
    tube = P(cv, [(-6, 6), (6, 6), (5, 28), (-5, 28)]); rplate(cv, tube, base=2)
    for y in (12, 20): line(cv, [(-6, y), (6, y)], GOLD[3], 1, tube)
    cv.put(disc(cv, 0, 28, 4.6), OL); glowdisc(cv, 0, 28, 3.2, SUN)
    belt = P(cv, [(-24, -12), (-17, -10), (-15, 6), (-22, 8)]); rplate(cv, belt, base=1)
    for y in range(-10, 8, 3): dot(cv, -19, y, GOLD[4])
    glowdisc(cv, -6, -10, 2.2, CORE)
    mass(cv, [(14, -20, 4), (19, -16, 3), (11, -24, 2.4)])
    outline(cv); return cv

def hb_gpod(seed=64):
    """the right pod body: an armoured cowl round the gatling's turning ring, layered side armour, cooling ribs"""
    rng = np.random.default_rng(seed); cv = mk(44, 58)
    body = P(cv, sym([(0, -25), (11, -24), (16, -12), (16, 12), (10, 23), (0, 25)])); rplate(cv, body, base=2)
    for sx in (1, -1):
        arm = P(cv, [(sx * 13, -18), (sx * 20, -14), (sx * 20, 10), (sx * 14, 18)]); rplate(cv, arm, base=1)
        for k in range(5): y = -12 + k * 5; line(cv, [(sx * 15, y), (sx * 19, y)], OL, 1, arm); dot(cv, sx * 17, y + 1, STEEL[4])
        glowdisc(cv, sx * 17, 14, 1.2, CORE)
    trim(cv, [(-10, -23), (10, -23)], body, 1)
    grille(cv, -7, -20, 14, 6, body, 3)
    cv.put(disc(cv, 0, 0, 11.5), OL); ring = disc(cv, 0, 0, 10.5) & ~disc(cv, 0, 0, 7.5); rplate(cv, ring, base=3, panel=False)
    cv.put(disc(cv, 0, 0, 7.5), DARK)
    for a in np.linspace(0, TAU, 10, endpoint=False): dot(cv, math.cos(a) * 9, math.sin(a) * 9, GOLD[3] if int(a * 10) % 2 else STEEL[5])
    pipe(cv, [(-12, 16), (-6, 21), (6, 21), (12, 16)], body, 1)
    outline(cv); return cv

def hb_gun(seed=65):
    """the gatling: three barrels in a clamp shroud, pointing down from the pivot, muzzle brake and hot muzzles"""
    cv = mk(24, 64)
    hub = disc(cv, 0, 0, 7.5); rplate(cv, hub, base=3, panel=False); glowdisc(cv, 0, 0, 2.4, SUN)
    for a in np.linspace(0, TAU, 6, endpoint=False): dot(cv, math.cos(a) * 5.6, math.sin(a) * 5.6, STEEL[5])
    sh = P(cv, [(-8, 4), (8, 4), (7, 12), (-7, 12)]); rplate(cv, sh, base=2, panel=False); grille(cv, -6, 6, 12, 5, sh, 2)
    for dx, b in ((-5, 2), (0, 3), (5, 2)):
        br = P(cv, [(dx - 1.8, 12), (dx + 1.8, 12), (dx + 1.8, 31), (dx - 1.8, 31)]); rplate(cv, br, base=b, panel=False, rivets=False)
        line(cv, [(dx - 1, 13), (dx - 1, 30)], STEEL[5 if b == 3 else 4], 1, br)
    for y in (17, 24):
        cl = P(cv, [(-8, y), (8, y), (8, y + 2.5), (-8, y + 2.5)]); cv.put(cl, GOLD[3]); cv.put(cl & ~shift(cl, 0, 1), GOLD[4]); cv.put(cl & ~shift(cl, 0, -1), GOLD[1])
    mb = P(cv, [(-8, 30), (8, 30), (8, 34), (-8, 34)]); rplate(cv, mb, base=1, panel=False, rivets=False)
    for dx in (-5, 0, 5): cv.put(disc(cv, dx, 32, 1.9), OL); dot(cv, dx, 32, SUN[3])
    outline(cv); return cv

ALL = {'hb_hull': hb_hull, 'hb_shut': hb_shut, 'hb_flak': hb_flak, 'hb_gpod': hb_gpod, 'hb_gun': hb_gun}
if __name__ == '__main__':
    out = sys.argv[1]
    for n, f in ALL.items(): save(f(), os.path.join(out, n + '.png')); print(n)
