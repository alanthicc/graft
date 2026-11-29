# GRAFT v36: the Hive Matriarch redrawn. An armoured insect queen seen from above, facing down at the player:
# a long segmented brood abdomen at the back with eggs glowing between its bands, swept wing-cases (several
# stacked blades a side, gold leading edges, a red lamp at each tip), a broad thorax with heavy shoulder cowls
# where the claws hang, two pairs of thin folded legs that hang at her sides, and a crested head with a red
# graft crest over the maw. Densely layered plating: panels, hatches, conduits, grilles, rivets. The graft has
# her left side: flesh welling out of the cracks, veins spreading from the crest, tendrils off the left legs.
# One texel = one game unit at the boss's scale; the maw and the claws are their own sprites.
#   python3 tools/art/fx/matriarch.py OUTDIR      (preview sheet)  -- export goes through export.py / stage35.py
import math, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (greeble, pipe, Canvas, shift, grow, shrink, plate, line, dot, disc, mass, lump, eye, outline,
                       trim, grille, save, veins, OL, STEEL, DARK, FLESH, CORE, AMBER, TRIM, BONE, hx)
from layered import P, M, rivet, thin_vein, rot
from stage35 import mk, reg, rplate, glowdisc, limb, trim_poly, rivets_on, ACID, Z

TAU = 2 * math.pi
MAW_Y = 42 / Z           # the maw sprite is drawn 42 game units below her centre
SH = (75 / Z, 22 / Z)    # the claws hang from the shoulders, (34, 10) old sprite units times the boss scale

def blade_plate(cv, pts, base, edge=None, ribs=0, rib_from=None, lamp=None, mask_out=None):
    """a wing-case blade: a plate with rib lines fanning from its root, a gold leading edge and a lamp at the tip"""
    m = P(cv, pts)
    if mask_out is not None: m &= ~mask_out
    rplate(cv, m, base=base, panel=False)
    if ribs and rib_from is not None:
        tip_side = pts[1:-1]; rl = []
        for i in range(ribs):
            q = tip_side[min(len(tip_side) - 1, int((i + 1) * len(tip_side) / (ribs + 1)))]
            rl.append(((rib_from[0] + (q[0] - rib_from[0]) * 0.18, rib_from[1] + (q[1] - rib_from[1]) * 0.18),
                       (rib_from[0] + (q[0] - rib_from[0]) * 0.86, rib_from[1] + (q[1] - rib_from[1]) * 0.86)))
        inn = shrink(m, 2)
        # the membrane between neighbouring ribs: a recessed cell with a lit top edge and a rivet at each end
        for (a0, b0), (a1, b1) in zip(rl[:-1], rl[1:]):
            L = lambda a, b, u: (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
            cell = P(cv, [L(a0, b0, 0.22), L(a0, b0, 0.8), L(a1, b1, 0.8), L(a1, b1, 0.22)]) & shrink(inn, 1)
            cv.put(cell, STEEL[max(0, base - 1)]); cv.put(cell & ~shift(cell, 1, 1), OL); cv.put(cell & ~shift(cell, -1, -1), STEEL[min(5, base + 1)])
            c2 = shrink(cell, 1); cv.put(c2 & ((np.floor(cv.x * 0.5 + cv.y * 0.9) % 5) == 0), DARK)
            for u in (0.3, 0.72): rivets_on(cv, [L(a0, b0, u)], inn)
        for a, b in rl:
            line(cv, [a, b], OL, 1, shrink(m, 1)); line(cv, [(a[0] + 1, a[1]), (b[0] + 1, b[1])], STEEL[min(5, base + 2)], 1, shrink(m, 1))
    if edge: trim(cv, edge, grow(m, 1), 1)
    # serrations along the trailing edge, from the second-last corner back to the root
    a, b = pts[-3], pts[-2]
    for k in range(1, 5):
        u = k / 5; x, y = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u
        dx, dy = b[0] - a[0], b[1] - a[1]; n = math.hypot(dx, dy) or 1; nx, ny = dy / n, -dx / n
        if ny < 0: nx, ny = -nx, -ny
        t = P(cv, [(x - dx / n * 2.5, y - dy / n * 2.5), (x + dx / n * 2.5, y + dy / n * 2.5), (x + nx * 4.5 - dx / n * 1.5, y + ny * 4.5 - dy / n * 1.5)])
        cv.put(t & ~m, STEEL[max(1, base)]); cv.put(t & ~m & ~shift(t, 1, 1), STEEL[min(5, base + 1)])
    if lamp: glowdisc(cv, lamp[0], lamp[1], 2.2, CORE)
    return m

def m_body(seed=51):
    rng = np.random.default_rng(seed); cv = mk(266, 226)
    my = MAW_Y
    legs = np.zeros((cv.h, cv.w), bool)
    # ---------------- the brood abdomen: armoured bands with the brood glowing between them ----------------
    abd = cv.cover(lambda X, Y: (X / 66) ** 2 + ((Y + 62) / 50) ** 2 <= 1)
    mass(cv, [(-34, -66, 26), (34, -66, 26), (0, -88, 26), (0, -46, 30), (-48, -48, 16), (48, -48, 16)], abd)
    # eggs showing through the flesh
    for (x, y, r) in [(-44, -60, 4), (44, -60, 4), (-20, -82, 3.6), (20, -82, 3.6), (-52, -40, 3), (52, -40, 3), (0, -100, 3), (-30, -38, 2.6), (30, -38, 2.6)]:
        glowdisc(cv, x, y, r, ACID)
    bands = np.zeros((cv.h, cv.w), bool)
    for k, (y, w, h) in enumerate([(-112, 18, 9), (-101, 34, 11), (-87, 48, 12), (-72, 58, 13), (-56, 62, 13), (-40, 58, 12)]):
        # each band is two curved plates either side of the spine, slightly overlapping the one behind
        for sx in (-1, 1):
            pts = [(sx * 3, y), (sx * w * 0.55, y - 2), (sx * w, y + 2), (sx * (w - 3), y + h), (sx * w * 0.55, y + h + 1), (sx * 3, y + h + 1)]
            m = P(cv, pts); rplate(cv, m, base=3 if (k + (sx > 0)) % 2 else 2); bands |= m
            trim(cv, [(sx * 4, y + 1), (sx * w * 0.55, y - 1), (sx * (w - 1), y + 3)], grow(m, 1), 1)
            if w > 30:
                for j in range(2, int(w / 8)):
                    x = sx * j * 8; rivets_on(cv, [(x, y + h - 3)], m)
                g = P(cv, [(sx * w * 0.3, y + 4), (sx * w * 0.6, y + 3), (sx * w * 0.6, y + h - 4), (sx * w * 0.3, y + h - 3)]) & shrink(m, 1)
                cv.put(g, DARK); cv.put(g & ~shift(g, 0, 1), STEEL[4])
                if k % 2: glowdisc(cv, sx * w * 0.45, y + h / 2, 1.3, ACID)
    spine = P(cv, [(-3, -116), (3, -116), (3, -28), (-3, -28)]); rplate(cv, spine, base=4, bevel=True)
    for y in range(-110, -30, 9): rivet(cv, -1, y)
    # the ovipositor at the very back: a tapered barb with a lamp
    ov = P(cv, [(-6, -116), (6, -116), (2, -126), (-2, -126)]); rplate(cv, ov, base=3); glowdisc(cv, 0, -118, 1.6, ACID)
    # ---------------- wing-cases: three stacked blades a side, swept up over the abdomen ----------------
    for sx in (-1, 1):
        S = lambda pts: [(sx * x, y) for x, y in pts]
        root = (sx * 34, -26)
        blade_plate(cv, S([(30, -18), (70, -74), (100, -100), (112, -96), (104, -66), (78, -30), (44, -6)]), 1, ribs=3, rib_from=root,
                    edge=S([(72, -74), (100, -98)]), lamp=(sx * 106, -96))
        blade_plate(cv, S([(32, -22), (78, -64), (118, -80), (126, -70), (110, -44), (80, -18), (44, 0)]), 2, ribs=4, rib_from=root,
                    edge=S([(80, -64), (118, -79)]), lamp=(sx * 121, -73))
        blade_plate(cv, S([(34, -24), (84, -46), (120, -44), (122, -32), (100, -18), (74, -4), (44, 6)]), 3, ribs=3, rib_from=root,
                    edge=S([(86, -46), (118, -43)]), lamp=(sx * 119, -37))
        greeble(cv, shrink(cv.cover(lambda X, Y, sx=sx: (sx * X > 60) & (Y < -20) & (Y > -100)) & cv.solid, 3), rng, 4, ((3, 6), (2, 4)), sym_x=False)
        # a heavy armoured root plate over the blades, with a hatch and a gold chevron
        r = P(cv, S([(26, -36), (56, -50), (70, -38), (60, -14), (34, -6)])); rplate(cv, r, base=3)
        h = P(cv, S([(40, -36), (54, -42), (60, -34), (52, -24), (42, -22)])) & shrink(r, 1); cv.put(h, STEEL[1]); cv.put(h & ~shift(h, 1, 1), STEEL[4])
        trim(cv, S([(30, -34), (56, -47), (66, -38)]), grow(r, 1), 1)
        rivets_on(cv, S([(36, -12), (48, -14), (58, -18)]), r)
    # ---------------- the thorax ----------------
    th = [(0, -46), (22, -44), (40, -34), (58, -10), (70, 8), (66, 30), (44, 40), (24, 34), (0, 30)]
    thm = P(cv, th + M(th)[::-1]); rplate(cv, thm, base=2, panel=True)
    # dorsal shield: stacked plates down the middle, each narrower, gold rims, honeycomb grilles
    for k, (y, w) in enumerate([(-44, 18), (-30, 26), (-15, 30), (0, 30), (14, 26)]):
        m = P(cv, [(-w, y), (w, y), (w - 4, y + 13), (-w + 4, y + 13)]); rplate(cv, m, base=4 if k % 2 == 0 else 3)
        trim(cv, [(-w + 2, y + 1), (w - 2, y + 1)], m, 1)
        for c in range(-w + 8, w - 6, 8):
            hm = P(cv, reg(6, 2.8, 0, c, y + 7)) & shrink(m, 2); cv.put(hm, DARK); cv.put(hm & ~shift(hm, 0, 1), STEEL[5])
    keel = P(cv, [(-2, -48), (2, -48), (2, 26), (-2, 26)]); rplate(cv, keel, base=4, bevel=False)
    # flank armour: layered scales stepping down each side of the thorax
    for sx in (-1, 1):
        for j, (x, y) in enumerate([(40, -26), (50, -12), (58, 2), (60, 16)]):
            s = P(cv, [(sx * (x - 10), y - 6), (sx * (x + 4), y - 8), (sx * (x + 8), y + 4), (sx * (x - 4), y + 8), (sx * (x - 12), y + 4)])
            rplate(cv, s, base=3 - (j % 2)); rivets_on(cv, [(sx * (x - 2), y)], s)
        pipe(cv, [(sx * 26, -40), (sx * 44, -28), (sx * 60, -6), (sx * 66, 14)], thm, 1)
        grille(cv, sx * 36 - 5, 18, 10, 10, thm, 4)
    # ---------------- shoulder cowls where the claws hang ----------------
    for sx in (-1, 1):
        cx_, cy_ = sx * SH[0], SH[1]
        cowl = P(cv, [(cx_ - sx * 22, cy_ - 22), (cx_ + sx * 10, cy_ - 26), (cx_ + sx * 26, cy_ - 10), (cx_ + sx * 24, cy_ + 8), (cx_ + sx * 8, cy_ + 16), (cx_ - sx * 18, cy_ + 12)])
        rplate(cv, cowl, base=3, panel=True)
        c2 = P(cv, [(cx_ - sx * 14, cy_ - 18), (cx_ + sx * 8, cy_ - 22), (cx_ + sx * 18, cy_ - 12), (cx_ + sx * 4, cy_ - 8), (cx_ - sx * 12, cy_ - 8)]); rplate(cv, c2, base=4)
        trim(cv, [(cx_ - sx * 20, cy_ - 21), (cx_ + sx * 10, cy_ - 25), (cx_ + sx * 25, cy_ - 10)], grow(cowl, 1), 1)
        sock = disc(cv, cx_, cy_ + 2, 11); rplate(cv, sock, base=1); cv.put(disc(cv, cx_, cy_ + 2, 7), DARK); cv.put(disc(cv, cx_, cy_ + 2, 7) & ~shrink(disc(cv, cx_, cy_ + 2, 7)), OL)
        for a in np.linspace(0, TAU, 8, endpoint=False): rivet(cv, cx_ + math.cos(a) * 9, cy_ + 2 + math.sin(a) * 9)
        glowdisc(cv, cx_ + sx * 18, cy_ - 4, 1.6, CORE)
        greeble(cv, shrink(cowl, 3) & ~grow(sock, 2) & ~grow(c2, 1), rng, 3, ((3, 6), (2, 4)), sym_x=False)
    # ---------------- the head: crested helm, eye clusters, mandibles, the maw socket ----------------
    hd = [(0, 12), (22, 14), (38, 26), (42, 44), (36, 62), (22, 74), (0, 76)]
    hm = P(cv, hd + M(hd)[::-1]); rplate(cv, hm, base=3, panel=False)
    for sx in (-1, 1):
        # mandibles: hooked blades round the maw, gold on the cutting edge, a dark joint where each meets the head
        md = P(cv, [(sx * 20, 58), (sx * 36, 58), (sx * 40, 74), (sx * 30, 92), (sx * 14, 98), (sx * 22, 84), (sx * 24, 70)]); rplate(cv, md, base=4)
        trim(cv, [(sx * 23, 70), (sx * 21, 84), (sx * 15, 96)], grow(md, 1), 1)
        line(cv, [(sx * 34, 62), (sx * 34, 76), (sx * 28, 88)], STEEL[2], 1, shrink(md, 1))
        for k in range(3): dot(cv, sx * (22 - k * 2), 86 + k * 3, STEEL[5])
        jt = disc(cv, sx * 30, 58, 4.5); rplate(cv, jt, base=2); dot(cv, sx * 30, 58, STEEL[5])
        # brow horns sweeping back from the crest, gold-edged
        hn = P(cv, [(sx * 12, 14), (sx * 30, 4), (sx * 46, -8), (sx * 40, 4), (sx * 26, 18)]); rplate(cv, hn, base=4)
        trim(cv, [(sx * 14, 13), (sx * 30, 4), (sx * 45, -7)], grow(hn, 1), 1)
        # cheek plates and the eye clusters: four red beads in a dark setting either side of the maw
        ck = P(cv, [(sx * 24, 22), (sx * 40, 30), (sx * 44, 46), (sx * 34, 50), (sx * 24, 38)]); rplate(cv, ck, base=4)
        st = P(cv, [(sx * 27, 29), (sx * 38, 33), (sx * 41, 45), (sx * 30, 43)]); cv.put(st, OL); cv.put(shrink(st, 1), DARK)
        for (x, y, r) in ((30, 33, 1.8), (35, 35, 2.2), (38, 41, 1.8), (33, 40, 1.5)): glowdisc(cv, sx * x, y, r, CORE)
        grille(cv, sx * 37 - 3, 52, 6, 8, hm & ~grow(md, 1), 3)
    # the graft crest: a jagged red chevron of living core on her brow, in a gold frame
    cr = [(0, 4), (7, 8), (16, 4), (13, 14), (7, 22), (0, 19)]
    crm = P(cv, cr + M(cr)[::-1]); fr = grow(crm, 1) & ~crm
    cv.put(fr, TRIM[1]); cv.put(fr & ~shift(grow(crm, 1), 0, 1), TRIM[2]); cv.put(fr & ~shift(grow(crm, 1), 0, -1), TRIM[0])
    cv.put(crm, CORE[2]); cv.put(crm & (cv.y < 13), CORE[3]); cv.put(crm & (cv.y < 9) & (np.abs(cv.x) < 6), CORE[4]); cv.put(crm & ~shrink(crm), CORE[1])
    dot(cv, -3, 7, CORE[5]); dot(cv, 0, 24, TRIM[2]); dot(cv, 0, 26, TRIM[1])
    sock = disc(cv, 0, my, 22); cv.put(sock, OL); cv.put(shrink(sock, 1), DARK)
    trim(cv, [(math.cos(a) * 22.5, my + math.sin(a) * 22.5) for a in np.linspace(0, TAU, 48)], grow(sock, 1) & ~shrink(sock, 1), 1)
    for a in np.linspace(0, TAU, 10, endpoint=False): rivet(cv, math.cos(a) * 25, my + math.sin(a) * 25)
    # ---------------- greebles over the free plating ----------------
    hull = cv.solid.copy()
    free = shrink(thm, 2) & ~cv.cover(lambda X, Y: np.abs(X) < 32) & ~grow(legs, 1)
    greeble(cv, free, rng, 6, ((3, 7), (2, 5)))
    # ---------------- the graft: it has her left side ----------------
    hull = cv.solid.copy()
    def jag(pts):
        out = [pts[0]]
        for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):
            for u in (0.33, 0.66, 1.0):
                j = 0 if u == 1.0 else rng.uniform(-3, 3)
                dx, dy = x1 - x0, y1 - y0; n = math.hypot(dx, dy) or 1
                out.append((x0 + dx * u - dy / n * j, y0 + dy * u + dx / n * j))
        return out
    for crk in ([(-40, -18), (-58, -30), (-76, -36), (-96, -40)], [(-52, -62), (-62, -72), (-80, -84)], [(-48, 4), (-60, 12), (-64, 24)], [(-24, -72), (-32, -84), (-40, -94)]):
        crk = jag(crk)
        m = line(cv, crk, None, 2, hull); g = grow(m, 1) & hull
        cv.put(shift(g, 0, -1) & ~g & hull, STEEL[5]); cv.put(shift(g, 0, 1) & ~g & hull, OL)
        lump(cv, g, rng=rng)
        mass(cv, [(x + rng.uniform(-1, 1), y + rng.uniform(-1, 1), rng.uniform(3, 4.8)) for (x, y) in crk[1:-1]], hull)
    mass(cv, [(-70, 0, 7), (-77, -5, 5), (-64, -8, 4.5), (-75, 7, 4)], grow(hull, 2))
    # the brood bulging out between the abdomen's bands on the infected side
    mass(cv, [(-50, -76, 6), (-56, -60, 6.5), (-44, -90, 5), (-58, -46, 5), (-36, -100, 4)], grow(hull, 3))
    for (x, y) in ((-56, -61), (-50, -77)): glowdisc(cv, x, y, 2, ACID)
    for (x, y) in ((-71, -1), (-62, -10)):
        e = disc(cv, x, y, 2.4); cv.put(e, CORE[3]); dot(cv, x - 1, y - 1, CORE[5]); cv.put(e & ~shrink(e), FLESH[0])
    for a in (3.3, 3.8, 2.7, 4.2):
        veins(cv, rng, -8 + math.cos(a) * 6, 14 + math.sin(a) * 6, a, 34, 1, rng.choice([-1, 1]), hull & ~sock & ~crm)
    for a in (-0.4, 0.0):
        veins(cv, rng, 10, 14, a, 14, 1, 1, hull & ~sock & ~crm)
    # beads starting on the clean side
    for (x, y, r) in [(44, -52, 2.6), (58, 10, 2.2), (30, -96, 2.4)]: mass(cv, [(x, y, r)], hull)
    # tendrils hanging off the left legs
    for (x, y, n) in ((-104, -48, 12), (-112, 8, 10), (-118, 12, 8)):
        pts = [(x, y)]
        for i in range(n): pts.append((x + math.sin(i * 0.7) * 2, y + 2 + i * 1.6))
        line(cv, pts, FLESH[0], 2); line(cv, pts[:-2], FLESH[3], 1)
    outline(cv); return cv

def m_claw(seed=52):
    """the left claw: a shoulder ball at the top, an upper arm and forearm of stacked plates with a piston, a
    wrist with a lamp and a pincer of two serrated hooked blades. Pivot at the shoulder."""
    rng = np.random.default_rng(seed); cv = mk(108, 170)
    top = -70
    # hydraulic piston behind the arm
    pipe(cv, [(10, top + 12), (16, top + 40), (12, top + 74)], np.ones((cv.h, cv.w), bool), 2)
    upper = limb(cv, [(0, top + 6), (-10, top + 34), (-8, top + 62)], 12, 9, 4, base=(3, 2))
    elbow = disc(cv, -8, top + 64, 10); rplate(cv, elbow, base=3); cv.put(disc(cv, -8, top + 64, 4.5), STEEL[1]); glowdisc(cv, -8, top + 64, 2.2, ACID)
    fore = limb(cv, [(-8, top + 70), (-2, top + 96), (2, top + 112)], 10, 8, 4, base=(4, 3))
    # armour fins on the outer edge of the forearm
    for j in range(3):
        y = top + 74 + j * 12
        f = P(cv, [(-14, y), (-24, y + 2), (-16, y + 9), (-10, y + 8)]); rplate(cv, f, base=2)
    shoulder = disc(cv, 0, top, 13); rplate(cv, shoulder, base=3); cv.put(disc(cv, 0, top, 7), STEEL[1])
    for a in np.linspace(0, TAU, 6, endpoint=False): rivet(cv, math.cos(a) * 10, top + math.sin(a) * 10)
    glowdisc(cv, 0, top, 3.4, ACID)
    wr = P(cv, reg(6, 12, math.pi / 6, 2, top + 118)); rplate(cv, wr, base=3); trim_poly(cv, reg(6, 10, math.pi / 6, 2, top + 118), wr, 1)
    glowdisc(cv, 2, top + 118, 3.2, CORE)
    # the pincer: an outer hooked blade and an inner one, serrated, gold on both cutting edges
    o = [(-10, top + 124), (8, top + 128), (2, top + 146), (-12, top + 162), (-34, top + 160), (-22, top + 148), (-16, top + 136)]
    outer = P(cv, o); rplate(cv, outer, base=4)
    inner = P(cv, [(8, top + 124), (22, top + 128), (32, top + 146), (24, top + 162), (14, top + 146)]); rplate(cv, inner, base=3)
    trim(cv, [(-18, top + 142), (-28, top + 154)], grow(outer, 1), 1); trim(cv, [(12, top + 142), (18, top + 156)], grow(inner, 1), 1)
    for k in range(4):
        dot(cv, -20 - k * 3, top + 148 + k * 3, STEEL[5]); dot(cv, 14 + k * 2, top + 144 + k * 4, STEEL[5])
    line(cv, [(-4, top + 130), (-10, top + 146), (-22, top + 156)], STEEL[2], 1, shrink(outer, 1))
    mass(cv, [(-4, top + 128, 4), (6, top + 130, 3.4)], grow(wr, 3) & ~wr & ~outer & ~inner)
    greeble(cv, shrink(upper | fore, 2), rng, 3, ((2, 4), (2, 4)), sym_x=False)
    outline(cv); return cv

def m_maw(open_=False, seed=53):
    """the maw: an armoured iris of eight shutters in a gold-rimmed octagon; open, the shutters fold back on a
    ring of teeth round a hot throat"""
    rng = np.random.default_rng(seed); cv = mk(54, 52); a0 = math.pi / 8; F = 0.64
    rim = P(cv, reg(8, 23, a0)); rplate(cv, rim, base=2)
    trim_poly(cv, reg(8, 20.5, a0), rim, 1)
    for (x, y) in reg(8, 21.7, 0): rivet(cv, x, y)
    hole = P(cv, reg(8, 18.5, a0)); cv.put(hole, DARK)
    if open_:
        throat = disc(cv, 0, 0, 16); mass(cv, [(0, 0, 16), (-5, -4, 7), (5, 4, 6)], throat, ramp=FLESH)
        for i in range(12):
            a = i * TAU / 12; tooth = P(cv, rot([(14.5, -2.4), (14.5, 2.4), (8, 0)], a)); cv.put(tooth, BONE[3]); cv.put(tooth & ~shift(tooth, -1, -1), BONE[4]); cv.put(tooth & ~shift(tooth, 1, 1), BONE[1])
        glowdisc(cv, 0, 0, 6.5, CORE)
        for i in range(8):
            a = i * TAU / 8 + a0; sh = P(cv, rot([(16, -6.5), (20, -8.5), (20, 8.5), (16, 6.5)], a)) & hole; rplate(cv, sh, base=1)
    else:
        for i in range(8):
            a = i * TAU / 8
            sh = P(cv, rot([(0, 0), (20, -9), (20, 9)], a)) & hole; sh &= ~line(cv, [(0, 0), (math.cos(a + a0) * 21, math.sin(a + a0) * 21)], None, 1)
            rplate(cv, sh, base=3 if i % 2 else 2)
            dot(cv, math.cos(a) * 12, math.sin(a) * 12, STEEL[5])
        glowdisc(cv, 0, 0, 3, ACID)
    outline(cv); return cv

if __name__ == '__main__':
    out = sys.argv[1]
    for n, f in (('m_body', m_body), ('m_claw', m_claw), ('m_maw_open', lambda: m_maw(True)), ('m_maw_closed', m_maw)):
        save(f(), os.path.join(out, n + '.png')); print(n)
