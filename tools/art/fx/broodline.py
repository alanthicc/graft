# GRAFT v36: BROODLINE, the Stage 2 mid-boss (replaces the Spindle). An armoured centipede of eight carriages that
# weaves down the screen. Each carriage is a steel shell over a ribbed flesh body: two dorsal armour leaves that
# part to show an acid pod (a glossy sac in a cradle with a launcher nozzle), side plates with spiked rims and
# lamps. The head is a wedge of plate with hooked mandibles and a cluster of sensor lenses; the tail ends in two
# cerci and a vent. Legs are a sprite of their own so they can paddle.
# All sprites point "forward" down the screen (+y); the game turns each carriage to its heading.
#   python3 tools/art/fx/broodline.py OUTDIR      (preview sheet)  -- export goes through export.py / stage35.py
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (greeble, pipe, shift, grow, shrink, line, dot, disc, mass, lump, outline,
                       trim, grille, save, OL, STEEL, DARK, FLESH, CORE, BONE, hx)
from layered import P, thin_vein
from stage35 import mk, reg, rplate, glowdisc, trim_poly, rivets_on, limb, GOLD, SEA, ICE, Z

TAU = 2 * math.pi
def sym(pts): return pts + [(-x, y) for x, y in reversed(pts)]

def flesh_body(cv, w, h, rng):
    """the ribbed flesh under a carriage's armour, showing at the seams"""
    b = P(cv, sym([(0, -h), (w * 0.7, -h + 2), (w, -h * 0.4), (w, h * 0.4), (w * 0.7, h - 2), (0, h)]))
    lump(cv, b, rng=rng)
    for y in np.linspace(-h + 3, h - 3, 5): line(cv, [(-w + 2, y), (w - 2, y)], FLESH[1], 1, b)
    return b

def bl_seg(open_=False, seed=71):
    rng = np.random.default_rng(seed); cv = mk(58, 40)
    flesh_body(cv, 20, 15, rng)
    # side armour: a plate down each flank with a spiked rim, two rivets, a lamp
    for sx in (1, -1):
        sp = P(cv, [(sx * 14, -15), (sx * 24, -12), (sx * 27, -4), (sx * 27, 5), (sx * 24, 12), (sx * 14, 15)]); rplate(cv, sp, base=2)
        for y in (-9, 0, 9):
            sk = P(cv, [(sx * 26, y - 2), (sx * 31, y), (sx * 26, y + 2)]); rplate(cv, sk, base=3, panel=False, rivets=False)
        line(cv, [(sx * 16, -12), (sx * 16, 12)], OL, 1, sp); line(cv, [(sx * 17, -12), (sx * 17, 12)], STEEL[4], 1, sp)
        rivets_on(cv, [(sx * 21, -9), (sx * 21, 9)], sp)
        glowdisc(cv, sx * 22, 0, 1.6, ICE)
    if open_:
        # the pod: an acid sac in a steel cradle, a launcher nozzle at its front
        cr = P(cv, sym([(0, -13), (9, -12), (12, -4), (11, 8), (6, 13), (0, 14)])); cv.put(cr, DARK)
        for y in (-8, 0, 8): line(cv, [(-11, y), (-8, y)], STEEL[2], 1, cr); line(cv, [(8, y), (11, y)], STEEL[2], 1, cr)
        sac = disc(cv, 0, -1, 8.2); lump(cv, sac, ramp=SEA, rng=rng)
        cv.put(disc(cv, -2.5, -4, 2.2), SEA[4]); dot(cv, -3, -5, SEA[5]); dot(cv, 3, 3, SEA[4])
        for a in (0.5, 2.2, 3.9): thin_vein(cv, [(math.cos(a) * 3, -1 + math.sin(a) * 3), (math.cos(a) * 7.5, -1 + math.sin(a) * 7.5)], sac)
        nz = P(cv, [(-3, 8), (3, 8), (2.5, 14), (-2.5, 14)]); rplate(cv, nz, base=3, panel=False, rivets=False)
        glowdisc(cv, 0, 14, 1.8, SEA)
        # the armour leaves, swung out to the sides over the flank plates
        for sx in (1, -1):
            lf = P(cv, [(sx * 13, -16), (sx * 21, -14), (sx * 22, 14), (sx * 13, 16), (sx * 12, 0)]); rplate(cv, lf, base=3)
            trim(cv, [(sx * 13, -15), (sx * 13, 15)], grow(lf, 1), 1)
            for y in (-8, 0, 8): line(cv, [(sx * 14, y), (sx * 20, y)], OL, 1, lf)
    else:
        # the shut dorsal leaves: two plates meeting on the spine, a seam with a lock bar, ridges and a lamp row
        for sx in (1, -1):
            lf = P(cv, [(0, -16), (sx * 13, -15), (sx * 17, -6), (sx * 17, 7), (sx * 12, 15), (0, 16)]); rplate(cv, lf, base=3)
            for y in (-9, -2, 5, 11): line(cv, [(sx * 2, y), (sx * 15, y + 1)], OL, 1, lf); line(cv, [(sx * 2, y + 1), (sx * 15, y + 2)], STEEL[5], 1, lf)
            rivets_on(cv, [(sx * 9, -13), (sx * 9, 13)], lf)
        line(cv, [(0, -16), (0, 16)], OL, 1); line(cv, [(1, -15), (1, 15)], STEEL[1], 1)
        lock = P(cv, [(-4, -2), (4, -2), (4, 2), (-4, 2)]); rplate(cv, lock, base=1, panel=False, rivets=False); dot(cv, 0, 0, ICE[4])
        trim(cv, [(-12, -15), (12, -15)], cv.solid, 1)
    # the graft bulging out of the joint at the back
    mass(cv, [(-9, -16, 2.6), (7, -17, 2.0)], None)
    outline(cv); return cv

def bl_wreck(seed=73):
    """a carriage whose pod was shot out: the leaves blown open and scorched, an empty torn cradle"""
    rng = np.random.default_rng(seed); cv = bl_seg(True, seed)
    cr = P(cv, sym([(0, -11), (8, -10), (10, -3), (9, 7), (5, 11), (0, 12)])); cv.put(cr, DARK)
    for (x, y) in ((-4, -5), (3, -2), (-1, 5), (5, 6)): dot(cv, x, y, FLESH[1])
    mass(cv, [(-3, 2, 2.4), (4, -4, 1.8)], cr, ramp=[FLESH[0], FLESH[0], FLESH[1], FLESH[1], FLESH[2], FLESH[3]])
    scorch = cv.solid & cv.cover(lambda X, Y: np.hypot(X, Y) < 15) & ~cr
    cv.put(scorch & (rng.random((cv.h, cv.w)) < 0.25), STEEL[0])
    outline(cv); return cv

def bl_head(seed=74):
    rng = np.random.default_rng(seed); cv = mk(76, 98)
    flesh_body(cv, 18, 14, rng)
    # the mandibles: two big hooked blades sweeping in ahead of the head, serrated with bone teeth on the inside
    for sx in (1, -1):
        limb(cv, [(sx * 16, 2), (sx * 27, 14), (sx * 26, 28), (sx * 16, 37), (sx * 6, 39)], 5.4, 1.4, 5, base=(2, 3), gold=True, rivet_=False)
        for k in range(4):
            y = 18 + k * 5; x = 21 - k * 2.4 - (k == 3) * 3
            tooth = P(cv, [(sx * x, y), (sx * (x - 4.5), y + 1.5), (sx * x, y + 3)]); cv.put(tooth, BONE[2]); dot(cv, sx * (x - 3), y + 1, BONE[4])
    # palps: short jointed feelers between the mandibles
    for sx in (1, -1):
        limb(cv, [(sx * 6, 16), (sx * 8, 24), (sx * 5, 30)], 2, 1.2, 2, base=(1, 2), gold=False, rivet_=False)
    # horns swept back off the crown
    for sx in (1, -1):
        hn = P(cv, [(sx * 12, -18), (sx * 20, -20), (sx * 27, -32), (sx * 22, -22), (sx * 16, -14)]); rplate(cv, hn, base=3, panel=False, rivets=False)
        line(cv, [(sx * 16, -18), (sx * 25, -30)], STEEL[5], 1, hn)
    # the skull: an armoured prow of stacked carapace plates, broad at the back, coming to a ridge at the front
    sk = P(cv, sym([(0, -24), (16, -23), (25, -14), (27, 0), (22, 12), (12, 19), (0, 22)])); rplate(cv, sk, base=2)
    for sx in (1, -1):
        cp = P(cv, [(sx * 3, -22), (sx * 15, -21), (sx * 22, -12), (sx * 21, -3), (sx * 4, -6)]); rplate(cv, cp, base=3)
        line(cv, [(sx * 6, -17), (sx * 19, -13)], STEEL[5], 1, cp); line(cv, [(sx * 6, -12), (sx * 19, -8)], OL, 1, cp)
        cheek = P(cv, [(sx * 20, -2), (sx * 27, 1), (sx * 24, 11), (sx * 17, 13)]); rplate(cv, cheek, base=1)
        for y in (2, 5, 8): line(cv, [(sx * 19, y), (sx * 25, y + 1)], OL, 1, cheek)
        glowdisc(cv, sx * 22, 10, 1.1, ICE)
        rivets_on(cv, [(sx * 12, -19), (sx * 19, 6)], sk)
    trim(cv, [(-15, -23), (15, -23)], sk, 1)
    line(cv, [(0, -24), (0, -7)], OL, 1, sk); line(cv, [(1, -23), (1, -7)], STEEL[5], 1, sk)
    # the visor: a dark slit across the brow with a row of small cyan lenses, a brow plate hooded over it
    vs = P(cv, sym([(0, -2), (17, -1), (15, 4), (0, 5)])); cv.put(vs, OL)
    for x in (-12, -7, -2.5, 2.5, 7, 12): cv.put(disc(cv, x, 1.6, 1.5), ICE[2]); dot(cv, x, 1.2, ICE[4])
    dot(cv, -2.5, 1, ICE[5]); dot(cv, 2.5, 1, ICE[5])
    hood = P(cv, sym([(0, -7), (18, -5), (18, -2), (0, -3)])); rplate(cv, hood, base=4, panel=False, rivets=False)
    jaw = P(cv, sym([(0, 6), (14, 6), (11, 15), (0, 19)])); rplate(cv, jaw, base=2, panel=False)
    grille(cv, -7, 8, 14, 8, jaw, 3)
    # the graft has taken the left cheek and crept over the skull
    mass(cv, [(-23, 4, 3.4), (-26, -2, 2.4), (-20, 11, 2.2)], cv.solid)
    thin_vein(cv, [(-21, 0), (-15, -10), (-6, -18)], cv.solid)
    outline(cv); return cv

def bl_tail(seed=75):
    rng = np.random.default_rng(seed); cv = mk(50, 52)
    flesh_body(cv, 16, 12, rng)
    # the cerci: two long barbed spikes trailing back (up the screen)
    for sx in (1, -1):
        limb(cv, [(sx * 8, -8), (sx * 14, -18), (sx * 18, -26)], 3.4, 1.2, 3, base=(2, 3), rivet_=False)
        dot(cv, sx * 18, -26, ICE[4])
    tp = P(cv, sym([(0, -12), (12, -11), (17, -2), (15, 8), (8, 14), (0, 15)])); rplate(cv, tp, base=2)
    for y in (-6, 0, 6): line(cv, [(-14, y), (14, y)], OL, 1, tp); line(cv, [(-14, y + 1), (14, y + 1)], STEEL[4], 1, tp)
    rivets_on(cv, [(-10, -8), (10, -8), (-8, 10), (8, 10)], tp)
    vent = P(cv, [(-5, -14), (5, -14), (4, -10), (-4, -10)]); cv.put(vent, DARK); glowdisc(cv, 0, -12, 2.2, ICE)
    trim(cv, [(-7, 13), (0, 15), (7, 13)], tp, 1)
    outline(cv); return cv

def bl_leg(seed=76):
    """one leg, pointing out to the right from its hip at the sprite's centre: a thick thigh, a knee joint, a hooked foot"""
    cv = mk(56, 26)
    limb(cv, [(0, 0), (10, -5), (17, -5)], 3.8, 3.0, 2, base=(2, 3), gold=True, rivet_=False)
    limb(cv, [(17, -5), (22, 1), (25, 9)], 2.8, 1.2, 2, base=(3, 2), gold=False, rivet_=False)
    cv.put(disc(cv, 17, -5, 2.8), OL); cv.put(disc(cv, 17, -5, 1.8), GOLD[3]); dot(cv, 16, -6, GOLD[5])
    tip = P(cv, [(24, 8), (27, 11), (23, 11)]); cv.put(tip, BONE[3])
    outline(cv); return cv

ALL = {'bl_seg': bl_seg, 'bl_open': lambda: bl_seg(True), 'bl_wreck': bl_wreck, 'bl_head': bl_head, 'bl_tail': bl_tail, 'bl_leg': bl_leg}
if __name__ == '__main__':
    out = sys.argv[1]
    for n, f in ALL.items(): save(f(), os.path.join(out, n + '.png')); print(n)
