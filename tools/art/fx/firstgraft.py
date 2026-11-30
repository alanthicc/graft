# GRAFT v36: THE FIRST GRAFT, the Stage 4 guardian, redrawn as a multi-part fight. The hive's first graft was a
# ship like yours; it has lived in the heart ever since and grown. Here it is your own hull, nose down at you and
# three times the size: the needle nose with its canopy strip, the seed socket, two pairs of swept wings with red
# leading edges, twin engine pods. The graft has it: flesh welling out of the socket round a great eye, veins down
# the spine, and four graft limbs bursting out of the wings, curling down round you like ribs. Each limb is your
# own graft cells grown wild over steel bones, and each ends in a twisted copy of one of your weapons.
# Sprites (all centred on their pivot):
#   fg_hullL / fg_hullR  the hull, cut down the centre seam (the halves part to show the heart)
#   fg_seg               one limb segment, pivot at its back joint, pointing +x
#   fg_wing / fg_lance / fg_seed / fg_shard   the weapon heads, pivot at the stem, pointing +y (down)
#   fg_heart2            the heart inside the hull
#   python3 tools/art/fx/firstgraft.py OUTDIR      (preview sheet)  -- export goes through export.py / stage35.py
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (greeble, pipe, shift, grow, shrink, line, dot, disc, mass, lump, outline, eye,
                       trim, grille, save, OL, STEEL, DARK, FLESH, CORE, BONE, FLAME, hx)
from layered import P, thin_vein, rot
from stage35 import mk, reg, rplate, glowdisc, trim_poly, rivets_on, gem, ICE, Z

TAU = 2 * math.pi
def sym(pts): return pts + [(-x, y) for x, y in reversed(pts)]
def ALLM(cv): return np.ones_like(cv.solid)
# your hull's own greys, a touch warmer than the warships' blue steel
GREY = [hx(c) for c in ('#14161e', '#2a2e3c', '#474d62', '#6f778e', '#a2aabf', '#e2e8f2')]
CELL = [hx(c) for c in ('#06222c', '#0e4a5c', '#1c7e96', '#3cbcd8', '#9fd8ff', '#effcff')]   # your graft cells
SLIME = hx('#ffe8e0'); WET = [FLESH[0], FLESH[2], FLESH[3], hx('#d84a5a'), FLESH[4], SLIME]
EYE = (0, -6)                  # the seed socket, now an eye (design units; game = x0.85)
SOCK = [(-112, -58), (112, -58), (-62, -14), (62, -14)]   # limb roots: the main wing tips, then mid-wing

def redtrim(cv, pts, mask, w=1):
    """your ship's red leading-edge stripe"""
    m = line(cv, pts, None, w, mask); cv.put(m, CORE[2]); cv.put(m & ~shift(m, 1, 1), CORE[3]); cv.put(shift(m, 0, 1) & mask & ~m, CORE[0])

def slick(cv, m=None):
    """a pale glint on the upper-left rim of the wet flesh, and nowhere else"""
    px = cv.px[..., :3].astype(int); wet = np.zeros(cv.solid.shape, bool)
    for c in (WET[2], WET[3], WET[4]): wet |= (np.abs(px - np.array(c[:3])).sum(-1) < 6)
    if m is not None: wet &= m
    cv.put(wet & ~shift(wet, 1, 1) & ~shift(wet, 2, 2), SLIME)

def cell(cv, x, y, r):
    """one of your graft cells: a glassy cyan bead with a bright core"""
    glowdisc(cv, x, y, r, CELL)

def wing(cv, root0, tip, root1, lead, base=2):
    """one swept wing: plate, a darker trailing strip, panel lines, the red stripe down its leading edge"""
    w = P(cv, [root0, tip, root1]); rplate(cv, w, base=base, ramp=GREY)
    # trailing-edge strip, a shade down
    tr = P(cv, [tip, root1, (root1[0] + (tip[0] - root1[0]) * 0.1, root1[1] + (tip[1] - root1[1]) * 0.1 - 7), (tip[0] - (tip[0] - root1[0]) * 0.1, tip[1] + 3)]) & w
    rplate(cv, tr, base=max(1, base - 1), ramp=GREY, panel=False, rivets=False)
    for f in (0.3, 0.55, 0.78):
        a = (root0[0] + (tip[0] - root0[0]) * f, root0[1] + (tip[1] - root0[1]) * f)
        b = (root1[0] + (tip[0] - root1[0]) * f, root1[1] + (tip[1] - root1[1]) * f)
        line(cv, [a, b], OL, 1, w); line(cv, [(a[0] + 1, a[1]), (b[0] + 1, b[1])], GREY[4], 1, w)
    redtrim(cv, lead, w, 2)
    return w

def fg_hull_full(seed=101):
    rng = np.random.default_rng(seed); cv = mk(256, 270)
    # the rear wing pair (sweeps up toward the stern), under everything
    for sx in (1, -1):
        wing(cv, (sx * 26, -40), (sx * 98, -112), (sx * 34, -94), [(sx * 30, -44), (sx * 96, -110)], base=2)
    # the main wings: broad deltas swept back from the waist
    for sx in (1, -1):
        wing(cv, (sx * 24, 28), (sx * 122, -66), (sx * 34, -50), [(sx * 28, 24), (sx * 118, -64)], base=3)
        # a gun fairing along the wing root and a fence at mid-span
        fr = P(cv, [(sx * 30, 10), (sx * 74, -26), (sx * 76, -20), (sx * 34, 18)]); rplate(cv, fr, base=4, ramp=GREY, panel=False, rivets=False)
        fn = P(cv, [(sx * 86, -50), (sx * 90, -52), (sx * 60, -22), (sx * 56, -22)]); rplate(cv, fn, base=1, ramp=GREY, panel=False, rivets=False)
        rivets_on(cv, [(sx * 70, -36), (sx * 96, -54), (sx * 50, -10), (sx * 104, -62)], cv.solid)
    # twin engine pods at the stern with their flames trailing up
    for sx in (1, -1):
        x = sx * 16
        for j, c in enumerate(FLAME[::-1]):
            cv.put(cv.cover(lambda X, Y, j=j, x=x: (np.abs(X - x) < 7 - j * 1.4) & (Y < -126 + j * 0.6) & (Y > -142 + j * 3)), c)
        pd = P(cv, [(x - 10, -128), (x + 10, -128), (x + 12, -96), (x + 10, -70), (x - 10, -70), (x - 12, -96)]); rplate(cv, pd, base=2, ramp=GREY)
        for y in (-120, -112, -104): line(cv, [(x - 10, y), (x + 10, y)], OL, 1, pd); line(cv, [(x - 9, y + 1), (x + 9, y + 1)], GREY[4], 1, pd)
        cv.put(P(cv, [(x - 6, -132), (x + 6, -132), (x + 7, -127), (x - 7, -127)]), DARK)
        dot(cv, x - 3, -130, CELL[4]); dot(cv, x + 3, -130, CELL[4])
    # the fuselage: a long body from the stern to the waist, narrowing into the nose
    body = P(cv, sym([(0, -104), (22, -100), (34, -70), (40, -30), (38, 10), (30, 40), (18, 60), (10, 78), (0, 82)]))
    rplate(cv, body, base=3, ramp=GREY)
    belt = body & ~shrink(body, 4); rplate(cv, belt, base=2, ramp=GREY, panel=False, rivets=False)
    cv.put(shrink(body, 4) & ~shrink(body, 5), OL)
    # the spine aft of the socket: your chevrons, stacked
    for k in range(6):
        y = -46 - k * 9; ch = P(cv, [(-14, y + 6), (0, y - 2), (14, y + 6), (14, y + 9), (0, y + 1), (-14, y + 9)]) & body
        rplate(cv, ch, base=4, ramp=GREY, panel=False, rivets=False); cv.put(ch & ~shift(ch, 0, 1), GREY[5])
    # intakes either side of the socket
    for sx in (1, -1):
        it = P(cv, [(sx * 26, -40), (sx * 38, -34), (sx * 38, -10), (sx * 28, -14)]) & body; cv.put(it, DARK)
        for y in range(-36, -12, 4): line(cv, [(sx * 28, y), (sx * 37, y + 1)], GREY[1], 1, it)
    # the needle nose, down at you, with the canopy strip along it
    ns = P(cv, sym([(0, 50), (12, 54), (10, 78), (6, 108), (2, 132), (0, 138)])); rplate(cv, ns, base=3, ramp=GREY)
    cv.put(ns & cv.cover(lambda X, Y: X > 1), GREY[2]); cv.put(ns & cv.cover(lambda X, Y: (X < -1) & (X > -5)), GREY[4])
    cn = P(cv, [(-2.5, 60), (2.5, 60), (2, 104), (0, 112), (-2, 104)]); cv.put(cn, CELL[2]); cv.put(cn & cv.cover(lambda X, Y: X < 0), CELL[4])
    for y in (70, 86): line(cv, [(-3, y), (3, y)], OL, 1, cn)
    redtrim(cv, [(0, 112), (0, 136)], ns, 1)
    for sx in (1, -1):   # canards beside the nose
        ca = P(cv, [(sx * 10, 56), (sx * 26, 70), (sx * 24, 74), (sx * 9, 68)]); rplate(cv, ca, base=3, ramp=GREY, panel=False, rivets=False)
        redtrim(cv, [(sx * 11, 57), (sx * 25, 70)], ca, 1)
    # the waist plates between socket and nose
    for (y0, y1, w0, w1, b) in ((18, 32, 36, 30, 4), (34, 46, 29, 20, 3)):
        m = P(cv, sym([(0, y0), (w0, y0), (w1, y1), (0, y1)])) & body; rplate(cv, m, base=b, ramp=GREY)
        line(cv, [(-w0 + 2, y0), (w0 - 2, y0)], OL, 1, m); line(cv, [(-w0 + 3, y0 + 1), (w0 - 3, y0 + 1)], GREY[5], 1, m)
    free = shrink(cv.solid, 3) & ~cv.cover(lambda X, Y: np.hypot(X - EYE[0], Y - EYE[1]) < 40) & ~cv.cover(lambda X, Y: np.abs(X) < 15) & ~cv.cover(lambda X, Y: Y > 48)
    greeble(cv, free, rng, 26, ((3, 7), (2, 4)), tones=(2, 3, 4))
    # the centre seam the hull parts along, and the clamps across it
    line(cv, [(0, -104), (0, 50)], OL, 1); line(cv, [(1, -102), (1, 48)], GREY[1], 1, body)
    for y in (-96, -86, 30, 42):
        lb = P(cv, [(-6, y - 2), (6, y - 2), (6, y + 2), (-6, y + 2)]); rplate(cv, lb, base=4, ramp=GREY, panel=False, rivets=False); dot(cv, 0, y, CORE[3])
    # the graft: flesh welling out of the seed socket, a great eye in it
    h_ = cv.solid.copy(); ex, ey = EYE
    cv.put(disc(cv, ex, ey, 34), OL)
    mass(cv, [(ex, ey, 30), (ex - 22, ey - 18, 12), (ex + 22, ey - 18, 12), (ex - 26, ey + 10, 11), (ex + 26, ey + 10, 11), (ex, ey + 28, 10), (ex - 12, ey - 30, 8), (ex + 12, ey - 30, 8)], ramp=WET)
    for sx in (1, -1):
        # ridges of flesh running out along the wing roots to the limb sockets
        mass(cv, [(sx * (34 + k * 9), ey - 4 - k * 5.4, 9 - k * 0.8) for k in range(8)], h_, ramp=WET)
        mass(cv, [(sx * 34, ey + 18, 6), (sx * 44, ey + 24, 4.5), (sx * 52, ey + 26, 3.5)], h_, ramp=WET)
        # graft cells grown into the flesh
        for (x, y, r) in ((40, -14, 2.6), (54, -22, 2.2), (70, -32, 2.4), (86, -42, 2), (30, 12, 2.2), (20, -34, 2.4)): cell(cv, sx * x, y, r)
        # veins crawling out over the plates
        thin_vein(cv, [(sx * 30, 26), (sx * 44, 38), (sx * 50, 52), (sx * 46, 66)], h_)
        thin_vein(cv, [(sx * 60, -36), (sx * 70, -58), (sx * 74, -84), (sx * 84, -100)], h_)
        thin_vein(cv, [(sx * 96, -50), (sx * 104, -36), (sx * 110, -24)], h_)
        # bone spurs through the wings
        for (x, y, a, L) in ((80, -40, -1.1, 11), (92, -48, -1.3, 9), (66, -80, -1.2, 9)):
            tip = (sx * (x + math.cos(a) * L), y + math.sin(a) * L)
            sp = P(cv, [(sx * x - 2, y + 1.5), (sx * x + 2, y - 1.5), tip]); cv.put(sp, BONE[3]); cv.put(sp & ~shift(sp, 1, 1), BONE[4]); cv.put(sp & ~shift(sp, -1, -1), BONE[1])
        # the sockets: torn plate rimmed with flesh where each limb bursts out
        for (x, y, r) in ((sx * 112, -58, 9), (sx * 62, -14, 8)):
            mass(cv, [(x, y, r), (x - 4, y + 3, r * 0.6), (x + 4, y + 3, r * 0.6)], ramp=WET)
            cv.put(disc(cv, x, y + 1, r * 0.45), FLESH[0])
    mass(cv, [(0, 26, 6), (-3, 34, 4.5), (2, 40, 3.5)], h_, ramp=WET)
    eye(cv, ex, ey, 18)
    for a in (-2.4, -1.57, -0.75, 0.75, 2.4): thin_vein(cv, [(ex + math.cos(a) * 20, ey + math.sin(a) * 20), (ex + math.cos(a) * 28, ey + math.sin(a) * 30)], h_)
    # the slick on the flesh
    slick(cv)
    return cv

def fg_half(side):
    cv = fg_hull_full()
    cut = (cv.x * side) < 0
    cv.px[cut] = 0; cv.solid &= ~cut
    outline(cv); return cv

def fg_seg(seed=102):
    """a graft limb segment: a knuckle of wet muscle wound round a dark steel bone, one clamp, a few cells in it"""
    rng = np.random.default_rng(seed); cv = mk(44, 38)
    mass(cv, [(0, 0, 11), (-2, 4, 7)], ramp=WET)
    bone = P(cv, [(4, -7), (28, -6), (33, 0), (28, 6), (4, 7)]); rplate(cv, bone, base=2, ramp=GREY, panel=False, rivets=False)
    mass(cv, [(10, -2, 8.5), (18, 1, 9), (25, -1, 7.5), (30, 1, 5.5)], ramp=WET)
    for k, x in enumerate((12, 21)):   # creases between the swells
        line(cv, [(x, -7), (x + 1, 7)], FLESH[1], 1, cv.solid)
    cl = P(cv, [(26, -9), (29.5, -9), (29.5, 9), (26, 9)]); rplate(cv, cl, base=2, ramp=GREY, panel=False, rivets=False)
    dot(cv, 27.7, -6.5, GREY[4]); dot(cv, 27.7, 6, CORE[3])
    for (x, y, r) in ((14, -5, 2.2), (20, 4.5, 2.6)): cell(cv, x, y, r)
    thin_vein(cv, [(3, -5), (14, -8.5), (24, -6)], cv.solid)
    slick(cv)
    outline(cv); return cv

def collar(cv, y=-18):
    """the flesh-and-steel stem every head grows from"""
    mass(cv, [(0, y, 8), (-4, y + 4, 5), (4, y + 4, 5)], ramp=WET)
    c = P(cv, [(-9, y + 5), (9, y + 5), (8, y + 10), (-8, y + 10)]); rplate(cv, c, base=4, ramp=GREY, panel=False, rivets=False)
    redtrim(cv, [(-8, y + 9), (8, y + 9)], c, 1)

def fg_wing(seed=103):
    """your wing guns, grown into a claw: two swept blades, each carrying a twin barrel"""
    rng = np.random.default_rng(seed); cv = mk(60, 56); collar(cv)
    for sx in (1, -1):
        bl = P(cv, [(sx * 4, -8), (sx * 24, 4), (sx * 26, 22), (sx * 20, 24), (sx * 8, 10)]); rplate(cv, bl, base=3, ramp=GREY, rivets=False)
        redtrim(cv, [(sx * 5, -7), (sx * 24, 5), (sx * 26, 20)], bl, 2)
        for bx in (14, 19):
            m = line(cv, [(sx * bx, 10), (sx * bx, 28)], None, 3); cv.put(m, GREY[1]); cv.put(m & ~shift(m, 1, 0), GREY[4])
            cv.put(disc(cv, sx * bx, 28, 2), CELL[3]); dot(cv, sx * bx, 28, CELL[5])
        mass(cv, [(sx * 8, 2, 4.5), (sx * 13, 8, 3.5)], ramp=WET); cell(cv, sx * 11, 4, 2)
    cv.put(disc(cv, 0, 0, 5), OL); glowdisc(cv, 0, 0, 4, CORE)
    outline(cv); return cv

def fg_lance(seed=104):
    """your heavy lance, grown long: a barrel in coil rings between two bone prongs, a cyan crystal at the muzzle"""
    rng = np.random.default_rng(seed); cv = mk(40, 74); collar(cv, -30)
    for sx in (1, -1):
        pr = P(cv, [(sx * 6, -18), (sx * 13, -8), (sx * 12, 20), (sx * 8, 30), (sx * 7, 10)]); cv.put(pr, BONE[3]); cv.put(pr & ~shift(pr, 1, 1), BONE[4]); cv.put(pr & ~shift(pr, -1, -1), BONE[1])
    br = P(cv, [(-4, -20), (4, -20), (4, 26), (-4, 26)]); rplate(cv, br, base=3, ramp=GREY, panel=False, rivets=False)
    for y in range(-14, 22, 6):
        ring = P(cv, [(-6, y), (6, y), (6, y + 3), (-6, y + 3)]); cv.put(ring, CELL[2]); cv.put(ring & ~shift(ring, 0, 1), CELL[4])
    gem(cv, [(0, 24), (5, 30), (0, 38), (-5, 30)], CELL)
    mass(cv, [(-5, -18, 4), (5, -16, 3.5)], ramp=WET)
    outline(cv); return cv

def fg_seed(seed=105):
    """your seed ring, gone wild: a flesh pod split open on a cluster of ripening seeds"""
    rng = np.random.default_rng(seed); cv = mk(58, 58); collar(cv, -20)
    pod = cv.cover(lambda X, Y: (X / 22) ** 2 + ((Y - 4) / 20) ** 2 < 1); cv.put(pod, OL)
    mass(cv, [(-14, 2, 10), (14, 2, 10), (-8, 14, 9), (8, 14, 9), (0, -6, 9)], ramp=WET)
    cav = cv.cover(lambda X, Y: (X / 12) ** 2 + ((Y - 6) / 11) ** 2 < 1); cv.put(cav, hx('#12040c'))
    for (x, y, r) in ((0, 6, 4), (-6, 2, 3.2), (6, 2, 3.2), (-5, 11, 3), (5, 11, 3), (0, -1, 2.6)):
        m = disc(cv, x, y, r); cv.put(m, hx('#8a5208')); cv.put(m & disc(cv, x - r * 0.25, y - r * 0.25, r * 0.75), hx('#d88a1c')); cv.put(disc(cv, x - r * 0.3, y - r * 0.3, r * 0.35), hx('#ffd27a'))
        cv.put(m & ~shrink(m), OL)
    for a in (-0.5, 0.5, 2.6, 3.7): thin_vein(cv, [(math.cos(a) * 14, 6 + math.sin(a) * 12), (math.cos(a) * 20, 6 + math.sin(a) * 18)], pod)
    outline(cv); return cv

def fg_shard(seed=106):
    """your released grafts, turned to crystal: three cyan shards fanned in a flesh claw"""
    rng = np.random.default_rng(seed); cv = mk(66, 66); collar(cv, -24)
    for k, a in enumerate((-0.55, 0.55, 0)):
        L = 36 if k == 2 else 29; c, s_ = math.sin(a), math.cos(a)
        bx, by = c * 4, s_ * 4 - 8
        pts = [(bx - s_ * 6, by + c * 6), (bx + c * L * 0.55 - s_ * 7, by + s_ * L * 0.55 + c * 7), (bx + c * L, by + s_ * L), (bx + c * L * 0.55 + s_ * 7, by + s_ * L * 0.55 - c * 7), (bx + s_ * 6, by - c * 6)]
        gem(cv, pts, CELL)
    mass(cv, [(0, -8, 8), (-8, -6, 5), (8, -6, 5)], ramp=WET)
    for sx in (1, -1):
        hk = P(cv, [(sx * 7, -10), (sx * 19, -6), (sx * 22, 4), (sx * 17, -1), (sx * 7, -4)]); cv.put(hk, BONE[3]); cv.put(hk & ~shift(hk, 1, 1), BONE[4]); cv.put(hk & ~shift(hk, -1, -1), BONE[1])
    cv.put(disc(cv, 0, -8, 3.4), OL); glowdisc(cv, 0, -8, 2.8, CORE)
    slick(cv)
    outline(cv); return cv

def fg_heart2(seed=107):
    """the heart: a great wet four-chambered heart, its vessels clamped in steel, your cells grown through it"""
    rng = np.random.default_rng(seed); cv = mk(104, 112)
    # the great vessels out of the top: the aortic arch, the pulmonary trunk and a vena, darker than the chambers, clamped
    VES = [FLESH[0], FLESH[1], FLESH[2], hx('#a02436'), FLESH[3], FLESH[4]]
    for ch, cap in (([(-12, -20, 7), (-14, -30, 6.5), (-20, -36, 6), (-28, -36, 5.5), (-34, -30, 5)], (-35, -27)),
                    ([(6, -22, 8.5), (6, -33, 8), (2, -42, 7.5), (-6, -46, 7), (-14, -46, 6.5)], (-17, -46)),
                    ([(22, -16, 5.5), (28, -24, 5), (32, -32, 4.5)], (33, -35))):
        mass(cv, ch, ramp=VES)
        x, y, r = ch[-1]; cv.put(disc(cv, cap[0], cap[1], r * 0.55), OL)
        x2, y2, r2 = ch[len(ch) // 2]
        cl = disc(cv, x2, y2, r2 + 1.2) & ~disc(cv, x2, y2, r2 - 0.6) & cv.cover(lambda X, Y, x2=x2: np.abs(X - x2) < 2.2)
        rplate(cv, cl, base=4, ramp=GREY, panel=False, rivets=False)
    # the chambers
    mass(cv, [(-14, -4, 22), (14, -2, 21), (-6, 18, 20), (8, 22, 17), (0, 36, 12), (2, 44, 7), (-22, -14, 11), (22, -14, 10)], ramp=WET)
    hrt = cv.solid.copy()
    # the dividing groove down the front, with a vessel in it
    line(cv, [(-2, -16), (2, 4), (-2, 24), (2, 42)], FLESH[0], 2, hrt); thin_vein(cv, [(-1, -14), (3, 4), (-1, 24), (2, 40)], hrt)
    for vp in ([(-8, -10), (-20, 0), (-26, 14)], [(8, -8), (20, 4), (24, 16)], [(-4, 18), (-14, 28), (-12, 38)], [(6, 26), (14, 34)]): thin_vein(cv, vp, hrt)
    # your cells grown through it, and steel staples where the graft was sewn
    for (x, y, r) in ((-18, 4, 2.8), (16, 10, 2.6), (-8, 30, 2.4), (10, -12, 2.2), (-22, -8, 2), (6, 36, 2)): cell(cv, x, y, r)
    for (x, y, a) in ((-26, 10, 0.3), (24, -2, -0.4), (-10, -18, 1.2), (14, 30, -0.8)):
        st = P(cv, [(x + px, y + py) for px, py in rot([(-5, -1.4), (5, -1.4), (5, 1.4), (-5, 1.4)], a)]); rplate(cv, st, base=2, ramp=GREY, panel=False, rivets=False); cv.put(st & ~shift(st, 0, 1), GREY[4])
    slick(cv, hrt)
    ys, xs = np.nonzero(shrink(hrt, 2) & (cv.px[..., 0] > 160))
    for j in rng.choice(len(ys), min(len(ys), 10), replace=False): cv.px[ys[j], xs[j]] = SLIME
    outline(cv); return cv

ALL = {'fg_hullL': lambda: fg_half(-1), 'fg_hullR': lambda: fg_half(1), 'fg_seg': fg_seg, 'fg_wing': fg_wing, 'fg_lance': fg_lance,
       'fg_seed': fg_seed, 'fg_shard': fg_shard, 'fg_heart2': fg_heart2}

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    full = fg_hull_full(); outline(full); save(full, os.path.join(out, 'fg_hull.png'))
    for n in ('fg_seg', 'fg_wing', 'fg_lance', 'fg_seed', 'fg_shard', 'fg_heart2'): save(ALL[n](), os.path.join(out, n + '.png')); print(n)
