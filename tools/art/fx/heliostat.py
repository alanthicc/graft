# GRAFT v36: HELIOSTAT, the Stage 3 end boss (replaces the Corona). A broad mirror-crane battleship seen from above,
# bow down at the player. A sun-lens tower amidships throws a beam; two jointed crane arms hold faceted mirrors that
# catch it and throw it down the screen. The hull is built in two halves on a centre seam: when the arms are gone
# the halves slide apart and show the reactor, a caged sun.
# Sprites: hs_hullL / hs_hullR (the same canvas, each half cleared of the other), hs_core (the reactor between them),
# hs_arm1 (upper arm, pivot at the shoulder, reaching +x), hs_arm2 (forearm, pivot at the elbow, reaching +x),
# hs_mirror (the dish, pivot at its centre).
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
SHOULDER = (84, -26)    # crane mounts, design units (game x0.85)
LENS = (0, -40)         # the sun-lens tower
ARM1, ARM2 = 46, 40     # arm segment lengths

def hs_hull_full(seed=81):
    rng = np.random.default_rng(seed); cv = mk(260, 180)
    def pl(pts, **k):
        rplate(cv, P(cv, pts), **k); rplate(cv, P(cv, [(-x, y) for x, y in pts]), **k)
    # an under-layer: sponsons and outriggers jutting past the main hull, dark plate with flap slats
    pl([(40, -54), (86, -44), (100, -30), (102, -10), (90, 6), (60, 14), (40, 10)], base=1)
    for q in quad_strip((100, -26), (88, 6), 4, 5, 1, 0.3): pl(q, base=1, panel=False)
    # solar collector vanes fanned out behind the outriggers: framed grids of dark cells with amber catch-lines
    def vane(sx, ox, oy, a0, ln, wd):
        c, s_ = math.cos(a0), math.sin(a0); px, py = -s_, c
        pts = [(ox + px * -wd / 2, oy + py * -wd / 2), (ox + c * ln + px * -wd / 2, oy + s_ * ln + py * -wd / 2),
               (ox + c * ln + px * wd / 2, oy + s_ * ln + py * wd / 2), (ox + px * wd / 2, oy + py * wd / 2)]
        pts = [(sx * x, y) for x, y in pts]
        vm = P(cv, pts); cv.put(vm, OL); inner = shrink(vm, 1); cv.put(inner, hx('#1c2a4a'))
        cv.put(inner & shift(inner, 1, 1) & ~shift(inner, -1, -1), hx('#2f4778'))
        for k in range(1, 7):
            f = k / 7; line(cv, [(sx * (ox + c * ln * f + px * -wd / 2), oy + s_ * ln * f + py * -wd / 2), (sx * (ox + c * ln * f + px * wd / 2), oy + s_ * ln * f + py * wd / 2)], GOLD[1], 1, inner)
        line(cv, [(sx * ox, oy), (sx * (ox + c * ln), oy + s_ * ln)], GOLD[3], 1, inner)
        dot(cv, sx * (ox + c * (ln - 3)), oy + s_ * (ln - 3), SUN[4]); dot(cv, sx * (ox + c * ln * 0.5), oy + s_ * ln * 0.5, SUN[3])
    for sx in (1, -1):
        for (a0, ln, wd) in ((-0.15, 38, 11), (-0.62, 34, 11), (-1.1, 28, 10)):
            vane(sx, 66, -50, a0, ln, wd)
        hub = disc(cv, sx * 66, -50, 6); rplate(cv, hub, base=2, panel=False, rivets=False)
    # the split ram at the bow: two gold-edged tusks either side of the seam
    for sx in (1, -1):
        tk = P(cv, [(sx * 4, 56), (sx * 22, 54), (sx * 18, 70), (sx * 8, 86), (sx * 4, 78)]); rplate(cv, tk, base=3)
        trim(cv, [(sx * 21, 56), (sx * 17, 70), (sx * 8, 85)], tk, 1)
        line(cv, [(sx * 8, 60), (sx * 7, 76)], OL, 1, tk); dot(cv, sx * 12, 62, SUN[4])
    # the main hull: a broad armoured deck tapering to the bow
    hull = P(cv, sym([(0, -72), (36, -70), (62, -58), (74, -36), (72, -8), (60, 20), (40, 46), (18, 64), (0, 72)])); rplate(cv, hull, base=2)
    # deck plates in courses, stepping down toward the bow
    for (y0, y1, w0, w1, b) in ((-66, -50, 40, 58, 3), (-2, 14, 66, 58, 3), (16, 32, 56, 46, 2), (34, 50, 42, 30, 3), (52, 64, 26, 16, 2)):
        m = P(cv, sym([(0, y0), (w0, y0), (w1, y1), (0, y1)])) & hull; rplate(cv, m, base=b)
        line(cv, [(-w0 + 2, y0), (w0 - 2, y0)], OL, 1, m); line(cv, [(-w0 + 3, y0 + 1), (w0 - 3, y0 + 1)], STEEL[5], 1, m)
    # the crane mounts: turntables on armoured bastions at the shoulders
    for sx in (1, -1):
        bs = P(cv, reg(8, 15, math.pi / 8, sx * SHOULDER[0], SHOULDER[1])); rplate(cv, bs, base=3)
        trim_poly(cv, reg(8, 13, math.pi / 8, sx * SHOULDER[0], SHOULDER[1]), bs, 1)
        tt = disc(cv, sx * SHOULDER[0], SHOULDER[1], 9); rplate(cv, tt, base=1, panel=False)
        cv.put(disc(cv, sx * SHOULDER[0], SHOULDER[1], 5), DARK)
        for k in range(8): a = k * TAU / 8; dot(cv, sx * SHOULDER[0] + math.cos(a) * 7, SHOULDER[1] + math.sin(a) * 7, GOLD[4])
        # a gantry from the mount back into the hull, conduits along it
        g = P(cv, [(sx * 46, -36), (sx * 72, -32), (sx * 72, -20), (sx * 46, -22)]); rplate(cv, g, base=2, panel=False)
        for k in range(5): x = sx * (49 + k * 5); line(cv, [(x, -34), (x + sx * 3, -21)], OL, 1, g)
        pipe(cv, [(sx * 30, -10), (sx * 50, -14), (sx * 70, -18)], hull, 1)
        # broadside batteries along the flank, three hatches with lamps
        for k, y in enumerate((-2, 12, 26)):
            x = sx * (60 - k * 6)
            h = P(cv, [(x - 5, y), (x + 5, y), (x + 4, y + 7), (x - 4, y + 7)]); rplate(cv, h, base=1, panel=False)
            glowdisc(cv, x, y + 3.5, 1.4, SUN)
        grille(cv, sx * 34 - 6, 36, 12, 8, hull, 4)
        rivets_on(cv, [(sx * 52, -60), (sx * 66, -44), (sx * 40, 54)], hull)
    # the centre seam the hull splits along, with lock bars across it
    line(cv, [(0, -72), (0, 72)], OL, 1); line(cv, [(1, -70), (1, 70)], STEEL[1], 1, hull)
    for y in (-24, 6, 30, 52):
        lb = P(cv, [(-6, y - 2), (6, y - 2), (6, y + 2), (-6, y + 2)]); rplate(cv, lb, base=4, panel=False, rivets=False); dot(cv, 0, y, SUN[3])
    # the bridge over the reactor: an armoured dome split down the middle, a vent ring
    br = P(cv, reg(10, 22, 0, 0, 14)); rplate(cv, br, base=3); trim_poly(cv, reg(10, 20, 0, 0, 14), br, 1)
    for k in range(10):
        a = k * TAU / 10; line(cv, [(math.cos(a) * 10, 14 + math.sin(a) * 10), (math.cos(a) * 18, 14 + math.sin(a) * 18)], OL, 1, br)
    cv.put(disc(cv, 0, 14, 8), STEEL[1]); glowdisc(cv, 0, 14, 4, SUN)
    # the sun-lens tower: a stepped octagonal mast with a great amber lens in a gold bezel
    tw = P(cv, reg(8, 18, math.pi / 8, *LENS)); rplate(cv, tw, base=2)
    tw2 = P(cv, reg(8, 13, math.pi / 8, *LENS)); rplate(cv, tw2, base=3)
    cv.put(disc(cv, LENS[0], LENS[1], 9.5), OL); cv.put(disc(cv, LENS[0], LENS[1], 9) & ~disc(cv, LENS[0], LENS[1], 7.6), GOLD[3])
    glowdisc(cv, LENS[0], LENS[1], 7.2, SUN)
    for k in range(8): a = k * TAU / 8 + math.pi / 8; dot(cv, math.cos(a) * 15.5, LENS[1] + math.sin(a) * 15.5, STEEL[5])
    # engines at the stern
    for x in (-40, -20, 20, 40):
        cv.put(P(cv, [(x - 6, -76), (x + 6, -76), (x + 6, -70), (x - 6, -70)]), STEEL[1])
        for j, c in enumerate(FLAME[::-1]):
            cv.put(cv.cover(lambda X, Y, j=j, x=x: (np.abs(X - x) < 4.6 - j * 1.0) & (Y < -76 + j * 0.5) & (Y > -84 + j * 2.0)), c)
    trim(cv, [(-34, -70), (34, -70)], hull, 1)
    trim(cv, [(-60, 22), (-40, 47), (-18, 65), (0, 72), (18, 65), (40, 47), (60, 22)], hull, 1)
    free = shrink(hull, 3) & ~cv.cover(lambda X, Y: np.hypot(X, Y - 14) < 25) & ~cv.cover(lambda X, Y: np.hypot(X, Y + 40) < 21) & ~cv.cover(lambda X, Y: np.abs(X) < 8)
    free &= ~cv.cover(lambda X, Y: np.hypot(np.abs(X) - SHOULDER[0], Y - SHOULDER[1]) < 18)
    greeble(cv, free, rng, 16, ((4, 8), (2, 5)))
    # the graft: a wound across the right bow welling flesh, veins along the deck
    h_ = cv.solid.copy()
    for cr in ([(24, 26), (32, 34), (40, 40), (48, 36), (56, 26), (62, 18)],):
        m = line(cv, cr, None, 5, h_); g = grow(m, 1) & h_
        cv.put(shift(g, 0, -1) & ~g & h_, STEEL[5]); cv.put(shift(g, 0, 1) & ~g & h_, OL)
        lump(cv, g, rng=rng)
        mass(cv, [(x + rng.uniform(-1, 1), y + rng.uniform(-1, 1), rng.uniform(3.2, 4.6)) for (x, y) in cr[1:-1]], h_)
    mass(cv, [(44, 44, 5), (38, 46, 3.4), (50, 42, 3), (42, 50, 2.6)], h_)
    thin_vein(cv, [(30, 30), (22, 18), (20, 0), (24, -20)], h_); thin_vein(cv, [(56, 26), (64, 6)], h_); thin_vein(cv, [(46, 46), (36, 58)], h_)
    return cv

def hs_half(side):
    cv = hs_hull_full()
    cut = (cv.x * side) < 0
    cv.px[cut] = 0; cv.solid &= ~cut
    outline(cv); return cv

def hs_core(seed=82):
    """the reactor between the halves: a caged sun in a ring of clamps, struts out to the hull"""
    rng = np.random.default_rng(seed); cv = mk(60, 120)
    for y in (-46, -20, 30, 50):
        s_ = P(cv, [(-26, y - 2), (26, y - 2), (26, y + 2), (-26, y + 2)]); rplate(cv, s_, base=1, panel=False, rivets=False)
    sp = P(cv, [(-4, -60), (4, -60), (4, 60), (-4, 60)]); cv.put(sp, DARK)
    pipe(cv, [(-10, -56), (-14, -30), (-14, 40), (-10, 56)], ALLM(cv), 1); pipe(cv, [(10, -56), (14, -30), (14, 40), (10, 56)], ALLM(cv), 1)
    ring = disc(cv, 0, 4, 24) & ~disc(cv, 0, 4, 18); rplate(cv, ring, base=3, panel=False)
    for k in range(8):
        a = k * TAU / 8; c = P(cv, reg(4, 3.6, a + math.pi / 4, math.cos(a) * 21, 4 + math.sin(a) * 21)); rplate(cv, c, base=4, panel=False, rivets=False)
    sun = disc(cv, 0, 4, 17.5); cv.put(sun, SUN[2])
    for r, c in ((15, SUN[3]), (11, SUN[4]), (6, SUN[5])): cv.put(disc(cv, -1.5 * (1 - r / 17), 4 - 1.5 * (1 - r / 17), r), c)
    for _ in range(14):
        a = rng.uniform(0, TAU); r = rng.uniform(8, 16); dot(cv, math.cos(a) * r, 4 + math.sin(a) * r, SUN[2] if rng.random() < 0.5 else SUN[5])
    for k in range(4):
        a = k * TAU / 4 + 0.4; line(cv, [(math.cos(a) * 18, 4 + math.sin(a) * 18), (math.cos(a) * 3, 4 + math.sin(a) * 3)], STEEL[1], 1)
    outline(cv); return cv

def hs_arm1(seed=83):
    """the upper crane arm: a lattice boom from the shoulder (centre) out along +x to the elbow"""
    cv = mk(2 * ARM1 + 20, 30)
    limb(cv, [(0, 0), (ARM1 * 0.5, -1), (ARM1, 0)], 6.5, 5, 4, base=(2, 3), gold=True, rivet_=True)
    for k in range(5):
        x = 6 + k * 8; line(cv, [(x, -3), (x + 6, 3)], OL, 1); line(cv, [(x + 6, -3), (x, 3)], STEEL[1], 1)
    pipe(cv, [(2, 6), (ARM1 - 4, 5)], ALLM(cv), 1)
    cv.put(disc(cv, 0, 0, 7), OL); rplate(cv, disc(cv, 0, 0, 6), base=3, panel=False, rivets=False); glowdisc(cv, 0, 0, 2.2, SUN)
    cv.put(disc(cv, ARM1, 0, 6), OL); rplate(cv, disc(cv, ARM1, 0, 5), base=2, panel=False, rivets=False); cv.put(disc(cv, ARM1, 0, 2), GOLD[3])
    outline(cv); return cv

def hs_arm2(seed=84):
    """the forearm: a piston-braced boom from the elbow (centre) out along +x to the mirror's wrist"""
    cv = mk(2 * ARM2 + 18, 26)
    limb(cv, [(0, 0), (ARM2, 0)], 5, 3.6, 3, base=(3, 2), gold=True, rivet_=True)
    line(cv, [(4, -6), (ARM2 - 6, -4)], OL, 2); line(cv, [(4, -6), (ARM2 - 6, -4)], STEEL[4], 1)
    for x in (10, 20, 30): cv.put(disc(cv, x, -5.5, 1.4), GOLD[3])
    cv.put(disc(cv, ARM2, 0, 4.6), OL); rplate(cv, disc(cv, ARM2, 0, 3.8), base=3, panel=False, rivets=False)
    outline(cv); return cv

def hs_mirror(seed=85):
    """the mirror: a faceted hexagonal dish in a gold-trimmed frame, bright silver facets, a hot focus at the centre"""
    rng = np.random.default_rng(seed); cv = mk(54, 54)
    fr = P(cv, reg(6, 24, 0)); rplate(cv, fr, base=2); trim_poly(cv, reg(6, 22.5, 0), fr, 1)
    for k in range(6):
        a = k * TAU / 6; br = P(cv, reg(4, 3, a, math.cos(a) * 23, math.sin(a) * 23)); rplate(cv, br, base=4, panel=False, rivets=False)
    dish = reg(6, 20, math.pi / 6)
    for k in range(6):
        a0, a1 = math.pi / 6 + k * TAU / 6, math.pi / 6 + (k + 1) * TAU / 6
        tri = P(cv, [(0, 0), (math.cos(a0) * 20, math.sin(a0) * 20), (math.cos(a1) * 20, math.sin(a1) * 20)])
        lit = math.cos((a0 + a1) / 2 + 2.3)
        ramp = [ICE[2], ICE[3], ICE[4], ICE[5]]
        cv.put(tri, ramp[min(3, max(0, int((lit + 1) * 2)))])
        line(cv, [(0, 0), (math.cos(a0) * 20, math.sin(a0) * 20)], ICE[1], 1)
    for k in range(6):
        a0 = math.pi / 6 + k * TAU / 6; a1 = a0 + TAU / 6
        line(cv, [(math.cos(a0) * 11, math.sin(a0) * 11), (math.cos(a1) * 11, math.sin(a1) * 11)], ICE[1], 1)
    for _ in range(5): a = rng.uniform(0, TAU); r = rng.uniform(4, 17); dot(cv, math.cos(a) * r, math.sin(a) * r, ICE[5])
    glowdisc(cv, 0, 0, 3.2, SUN)
    # the wrist clamp on the back edge
    cl = P(cv, [(-26, -5), (-21, -5), (-21, 5), (-26, 5)]); rplate(cv, cl, base=1, panel=False, rivets=False)
    outline(cv); return cv

ALL = {'hs_hullL': lambda: hs_half(-1), 'hs_hullR': lambda: hs_half(1), 'hs_core': hs_core, 'hs_arm1': hs_arm1, 'hs_arm2': hs_arm2, 'hs_mirror': hs_mirror}
if __name__ == '__main__':
    out = sys.argv[1]
    for n, f in ALL.items(): save(f(), os.path.join(out, n + '.png')); print(n)
