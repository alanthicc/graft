# GRAFT v42 concept, second pass: the Stage 1 mid-boss trio, redrawn after Pat's fighter sheet (shape language only).
# The Halberd: a chunky, symmetrical gunship whose nose is a halberd head, a long centre spear between two hooked
# axe blades, all pointing at the player. A hexagonal core with a canopy gem, an engine pod out on each side with a
# bold blue flame, and swept wing blades behind the pods. Each of the three has been taken further by the graft:
#   variant 0: clean steel, flesh only in the seams, an amber gem   variant 1: one pod swallowed, veins over the hull
#   variant 2: both axe blades burst with growth, gristle cords, the gem turned into a swollen eye
# Design units, one texel each at z=1; +y is toward the player.
#   python3 tools/art/fx/fleet.py OUTDIR
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (Canvas, poly_fn, plate, line, dot, disc, lump, mass, veins, eye, outline, grow, shrink, shift,
                       greeble, grille, trim, save, OL, STEEL, DARK, FLESH, CORE, AMBER, BONE, hx)

PLUME = [hx(c) for c in ('#1b2f8a', '#2f62e8', '#6aa8ff', '#bfe2ff', '#ffffff')]
GEM = [hx(c) for c in ('#5a2a00', '#b05a00', '#ff9a1a', '#ffd060', '#fff6c8')]

def flame(cv, x, y, r, L, flicker=0.0):
    """a bold flame tongue pointing away from the player (-y): wide at the nozzle, a pinched waist, a pointed tip"""
    if L <= 0: return
    for j, c in enumerate(PLUME[1:]):
        rr = r * (1 - j * 0.24); LL = L * (1 - j * 0.22)
        def f(X, Y, rr=rr, LL=LL):
            u = np.clip((y - Y) / LL, 0, 1)
            w = rr * (1.05 - 0.55 * u - 0.5 * u * u + 0.18 * np.sin(u * 9 + flicker))
            return (Y < y) & (Y > y - LL) & (np.abs(X - x) < np.maximum(w, 0))
        cv.put(cv.cover(f), c)

def fleet_ship(variant=0, seed=40, z=1.0, flame_k=1.0, graft=True, base=None):
    rng = np.random.default_rng(seed + variant)
    cv = Canvas(int(132 * z) + 6, int(172 * z) + 6, z)
    P = lambda pts: cv.cover(poly_fn(pts))
    mir = lambda pts: [(-x, y) for x, y in pts]
    def pl(pts, **k): a = P(pts); b = P(mir(pts)); plate(cv, a, **k); plate(cv, b, **k); return a | b
    # flames out of the pods and a small one out of the core
    for sx in (-1, 1): flame(cv, sx * 36, -50, 8.5, 34 * flame_k, sx)
    flame(cv, 0, -42, 5.5, 22 * flame_k, 2)
    if base is not None: return fleet_graft(cv, rng, variant, base)
    # swept wing blades behind the pods
    pl([(40, -14), (58, -34), (64, -52), (60, -54), (52, -44), (40, -36)], base=2, panel=False)
    pl([(44, -18), (56, -32), (60, -46), (56, -46), (48, -36)], base=4, panel=False, bevel=False)
    # the hooked axe blades either side of the spear
    blade = [(10, 4), (26, -4), (34, 14), (38, 34), (40, 48), (34, 58), (30, 52), (32, 42), (24, 30), (16, 20)]
    bm = pl(blade, base=3)
    pl([(22, 8), (28, 18), (34, 32), (30, 32), (24, 20)], base=4, panel=False, bevel=False)
    # struts tying the pods to the core, with a lit top plate and a vent
    sm = pl([(12, -34), (30, -38), (40, -30), (42, 0), (32, 10), (14, 12)], base=2)
    pl([(14, -30), (30, -34), (34, -26), (16, -22)], base=4, panel=False)
    for sx in (-1, 1):
        g = P([(sx * 20, -14), (sx * 30, -14), (sx * 30, -2), (sx * 20, -2)]) & sm
        cv.put(g, DARK); grille(cv, min(sx * 20, sx * 30), -14, 10, 12, g, 4)
    # the engine pods
    for sx in (-1, 1):
        x = sx * 36
        pod = cv.cover(lambda X, Y, x=x: (np.abs(X - x) < 8.5) & (Y > -46) & (Y < 6)) | disc(cv, x, 6, 8.5)
        plate(cv, pod, base=2, light=(-1, -0.3))
        for yy in (-36, -22, -8):
            line(cv, [(x - 8, yy), (x + 8, yy)], OL, 1, pod); line(cv, [(x - 8, yy + 1), (x + 8, yy + 1)], STEEL[4], 1, pod)
        noz = P([(x - 6, -51), (x + 6, -51), (x + 8, -44), (x - 8, -44)]); plate(cv, noz, base=1, panel=False)
        line(cv, [(x - 6, -50), (x + 6, -50)], PLUME[3], 1, noz)
        intake = disc(cv, x, 8, 4.4); cv.put(intake, DARK); cv.put(intake & ~shrink(intake), OL); dot(cv, x - 1, 7, STEEL[3])
        trim(cv, [(x - 8, -14), (x + 8, -14)], pod, 1)
        dot(cv, x + sx * 7, -28, AMBER if sx > 0 else hx('#7cf2ff'))
    # the hexagonal core
    core = [(0, -44), (12, -40), (20, -24), (20, 6), (14, 18), (0, 22)]
    km = P(core + mir(core[::-1])[1:]); plate(cv, km, base=3)
    pl([(0, -40), (10, -36), (14, -24), (0, -20)], base=4, panel=False)
    for sx in (-1, 1):
        g = P([(sx * 12, -16), (sx * 19, -16), (sx * 19, 2), (sx * 12, 2)]) & km
        grille(cv, min(sx * 12, sx * 19), -14, 7, 14, g, 5)
        line(cv, [(sx * 4, 12), (sx * 14, 16)], OL, 1, km)
    # the spear, long and pointed, with a fuller down its middle
    sp = P([(-5, 4), (5, 4), (6, 40), (3, 60), (0, 68), (-3, 60), (-6, 40)]); cv.put(grow(sp) & ~sp, OL); plate(cv, sp, base=3, panel=False)
    line(cv, [(0, 10), (0, 58)], STEEL[1], 1, sp); line(cv, [(1, 10), (1, 56)], STEEL[5], 1, sp)
    trim(cv, [(-5, 14), (5, 14)], sp, 1)
    # canopy gem in a socket
    sock = disc(cv, 0, -6, 9.5, 1.15); cv.put(sock, DARK); cv.put(grow(sock) & ~sock, OL); plate(cv, sock & ~shrink(sock, 2), base=1, panel=False, bevel=False)
    gem = disc(cv, 0, -6, 6.5, 1.25)
    if variant < 2:
        d = np.hypot(cv.x + 2, cv.y + 9) / 7
        cv.put(gem, GEM[1]); cv.put(gem & (d < 1.0), GEM[2]); cv.put(gem & (d < 0.6), GEM[3]); cv.put(gem & ~shrink(gem), GEM[0])
        dot(cv, -2, -10, GEM[4]); dot(cv, -1, -10, GEM[4])
        if variant == 1:
            cv.put(gem & (np.abs(cv.x) < 1.2), CORE[2]); dot(cv, 0, -6, CORE[3])
    else:
        eye(cv, 0, -6, 8.5)
    hull = cv.solid.copy()
    free = shrink(hull, 2) & ~cv.cover(lambda X, Y: np.abs(X) < 22) & ~cv.cover(lambda X, Y: np.abs(np.abs(X) - 36) < 10)
    greeble(cv, free, rng, 3, ((3, 5), (2, 4)))
    if not graft: outline(cv); return cv   # the bare ship (the Gemini reference)
    _graft(cv, rng, variant, hull, sock)
    outline(cv)
    return cv

def _graft(cv, rng, variant, hull, sock):
    # the graft, taken further on each ship
    for (x, y, r) in [(-14, -30, 2.2), (14, 10, 2.0), (-26, 24, 2.0)]:
        mass(cv, [(x, y, r), (x + r * 0.6, y + r * 0.5, r * 0.6)], hull)
    if variant >= 1:
        mass(cv, [(-36, -18, 10), (-42, -28, 7), (-30, -6, 7), (-40, 2, 6), (-32, -34, 5), (-44, -10, 5)], grow(hull, 2))
        e = disc(cv, -37, -18, 2.6); cv.put(e, CORE[3]); dot(cv, -38, -19, CORE[5]); cv.put(e & ~shrink(e), FLESH[0])
        for a in (-2.6, -0.6, 2.2 if variant == 2 else -1.8):
            veins(cv, rng, math.cos(a) * 9, math.sin(a) * 9 - 6, a, 28, 2, rng.choice([-1, 1]), hull & ~sock)
    if variant == 2:
        for sx in (-1, 1):
            mass(cv, [(sx * 28, 26, 8), (sx * 34, 40, 6), (sx * 22, 16, 5), (sx * 36, 50, 4), (sx * 30, 34, 5)], grow(hull, 2))
            e = disc(cv, sx * 29, 27, 2.4); cv.put(e, CORE[3]); dot(cv, sx * 29 - 1, 26, CORE[5]); cv.put(e & ~shrink(e), FLESH[0])
            pts = [(sx * 60, -50), (sx * 46, -30), (sx * 40, 0), (sx * 36, 40)]
            line(cv, pts, FLESH[0], 3); line(cv, pts, BONE[2], 1)
        for (x, y) in ((22, -40), (-8, 60)):
            pts = [(x, y)] + [(x + math.sin(i * 0.8) * 1.6, y + 2 + i * 1.6) for i in range(8)]
            line(cv, pts, FLESH[0], 2); line(cv, pts[:-2], FLESH[3], 1)

def fleet_graft(cv, rng, variant, base):
    """Dec 2: the hull is Pat's Gemini picture (gemini_halberd.hull(), on this canvas at z=0.62); the flames are
    already drawn under it, then the gem or eye goes in the socket and each ship's graft over it as before"""
    assert base.shape[:2] == cv.px.shape[:2]
    a = base[..., 3] > 0
    cv.px[a] = base[a]; cv.solid |= a
    sock = disc(cv, 0, -6, 9.5, 1.15)
    gem = disc(cv, 0, -6, 6.5, 1.25)
    if variant < 2:
        d = np.hypot(cv.x + 2, cv.y + 9) / 7
        cv.put(gem, GEM[1]); cv.put(gem & (d < 1.0), GEM[2]); cv.put(gem & (d < 0.6), GEM[3]); cv.put(gem & ~shrink(gem), GEM[0])
        dot(cv, -2, -10, GEM[4]); dot(cv, -1, -10, GEM[4])
        if variant == 1:
            cv.put(gem & (np.abs(cv.x) < 1.2), CORE[2]); dot(cv, 0, -6, CORE[3])
    else:
        eye(cv, 0, -6, 8.5)
    hull = cv.solid.copy()
    _graft(cv, rng, variant, hull, sock)
    outline(cv)
    return cv

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    for v in range(3): save(fleet_ship(v), os.path.join(out, f'fleet_{v}.png'))
    print('ok')
