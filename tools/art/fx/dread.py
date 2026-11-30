# GRAFT v42 concept, second pass: the Hollow Dreadnought redrawn after Pat's two shape guides. Our own hull: a giant
# swept-wing bomber that overtakes the player from below and flies on ahead of them, so its tail and engines face the
# player and its blue afterburners and smoke trails pour down the screen. It is far wider than the screen.
#   a long central pod with a cockpit canopy near the nose (the graft eye lives behind the canopy); two tall pylons
#   either side, sensor spires at the front and big engine bells at the back; broad swept-back wings with a claw at
#   each tip and a notched trailing edge; an extra engine pod under each wing; missile racks poking past the leading
#   edge; dome turret seats on the wings; raked tail fins; brass pistons and conduits between pod and pylons; dense
#   panel lines, vents and rivets.
# The fight order:
#   phase 1, the armour: slabs over the wings and a shield over the canopy, held by glowing locks that only released
#     seeds break.
#   phase 2, guns and gristle: the slabs blow off and show raw flesh strung with gristle, six dome turrets grown in.
#   phase 3, the eye: the turrets are torn out, the canopy bursts and the eye opens.
# Design units are texels; +y is down the screen, toward the player.
#   python3 tools/art/fx/dread.py OUTDIR
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (Canvas, poly_fn, plate, line, dot, disc, lump, mass, eye, outline, grow, shrink, shift,
                       greeble, grille, trim, pipe, save, OL, STEEL, DARK, FLESH, CORE, AMBER, BONE, TRIM, hx)

def X(x): return x
def Y(y): return y
GUN = [hx(c) for c in ('#13171f', '#232a39', '#374155', '#56637c', '#8695ad', '#cdd6e3')]
BRASS = [hx(c) for c in ('#3a2608', '#7a5414', '#b8862a', '#e8c25a', '#fff0b0')]
GRISTLE = [hx(c) for c in ('#2a1418', '#6e4a48', '#a8847a', '#d8c0aa', '#f6ead8')]
PLUME = [hx(c) for c in ('#1b2f8a', '#2f62e8', '#6aa8ff', '#bfe2ff', '#ffffff')]
HALF_W, HALF_H = 212, 136
EYE = (0, -78)
TURRETS = [(94, -6), (118, 30), (170, 24)]
LOCKS = [(82, -18), (110, 40), (176, 20)]
ENGINES = [(44, 98, 9), (60, 98, 9), (144, 72, 8)]       # x, bell y, radius: the afterburners (both sides)

def mir(pts): return [(-x, y) for x, y in pts]

def dread(state='armour', seed=11, z=1.0, guns=True):
    rng = np.random.default_rng(seed + 7)
    saved = [c.copy() for c in STEEL]
    for i, c in enumerate(GUN): STEEL[i][:] = c          # greeble/pipe/grille read the module ramp: draw in gunmetal
    try:
        return _draw(state, rng, z, guns)
    finally:
        for i, c in enumerate(saved): STEEL[i][:] = c

def plume(cv, x, y, r, L):
    """a short afterburner cone out of an engine bell, white core to deep blue"""
    for j, c in enumerate(PLUME[1:]):
        rr = r * (1 - j * 0.22); LL = L * (1 - j * 0.24)
        cv.put(cv.cover(lambda X, Y, rr=rr, LL=LL: (Y > y) & (Y < y + LL) & (np.abs(X - x) < rr * (1 - 0.85 * np.clip((Y - y) / LL, 0, 1)))), c)

def _draw(state, rng, z, guns=True):
    cv = Canvas(int(2 * HALF_W * z) + 8, int(2 * HALF_H * z) + 8, z)
    P = lambda pts: cv.cover(poly_fn(pts))
    def pl(pts, **k):
        k.setdefault('ramp', GUN); a = P(pts); b = P(mir(pts)); plate(cv, a, **k); plate(cv, b, **k); return a | b
    def ln2(pts, c, w=1, mask=None):
        line(cv, pts, c, w, mask); line(cv, mir(pts), c, w, mask)
    def bevel_line(pts, mask, lit=4):
        ln2(pts, OL, 1, mask); ln2([(x + 1, y + 1) for x, y in pts], GUN[lit], 1, mask)

    # ---- afterburners first, so the bells sit over them
    for sx in (-1, 1):
        for (x, y, r) in ENGINES: plume(cv, sx * x, y + 2, r, 30)

    # ---- raked tail fins outboard of the pylons
    pl([(66, 50), (80, 48), (104, 96), (100, 106), (90, 104), (70, 76)], base=1)
    pl([(72, 56), (82, 56), (98, 92), (92, 94)], base=3, panel=False)

    # ---- wings: a dark under-layer, then the main swept-back wing with a claw at each tip
    under = [(60, -66), (120, -40), (180, -12), (210, 6), (210, 44), (204, 84), (190, 70), (150, 76), (110, 74), (60, 72)]
    pl(under, base=1, panel=False)
    wing = [(62, -62), (100, -46), (140, -26), (180, -6), (204, 8), (206, 40), (200, 78), (192, 60), (180, 56),
            (160, 62), (130, 62), (100, 64), (62, 66)]
    wm = pl(wing, base=2)
    for (a, b) in (((168, 58), (148, 62)), ((134, 62), (114, 63)), ((100, 64), (80, 65))):
        q = [a, b, (b[0] + 1, b[1] - 8), (a[0] - 1, a[1] - 8)]
        n = (P(q) | P(mir(q))) & wm; plate(cv, n, base=3, panel=False, ramp=GUN)
    pl([(174, -2), (200, 10), (202, 40), (196, 66), (186, 50), (176, 46)], base=3)
    lead = pl([(64, -66), (100, -50), (140, -30), (180, -10), (204, 4), (204, 10), (180, -3), (140, -23), (100, -43), (64, -58)], base=4, panel=False)
    wm = cv.solid.copy()
    for (a, b) in (((86, -54), (86, 64)), ((112, -40), (112, 63)), ((168, -12), (168, 58))):
        bevel_line([a, b], wm)
    bevel_line([(64, -20), (110, -6), (160, 14), (202, 28)], wm)
    bevel_line([(64, 30), (120, 36), (190, 48)], wm, 3)
    for k in range(36):
        x = 66 + k * 3.8
        for (y0, sl) in ((-20, 0.35), (30, 0.13)):
            y = y0 + (x - 64) * sl + 3
            if x < 200:
                for sx in (-1, 1): dot(cv, sx * x, y, GUN[5]); dot(cv, sx * x + 1, y + 1, GUN[0])
    for sx in (-1, 1):
        for (x0, y0, w, h, n) in ((90, 8, 12, 14, 7), (120, -14, 14, 10, 5), (160, 34, 12, 10, 5), (184, 14, 10, 10, 5)):
            xs = x0 if sx > 0 else -x0 - w
            g = cv.cover(lambda X, Y, xs=xs, y0=y0, w=w, h=h: (X > xs - 1) & (X < xs + w + 1) & (Y > y0 - 1) & (Y < y0 + h + 1))
            cv.put(g & wm, DARK); grille(cv, xs, y0, w, h, g & wm, n)
        dot(cv, sx * 200, 76, AMBER if sx > 0 else hx('#7cf2ff')); dot(cv, sx * 205, 10, AMBER if sx > 0 else hx('#7cf2ff'))

    # ---- missile racks poking past the leading edge, noses forward (up)
    for (x, y0) in ((100, -56), (108, -52), (164, -24), (172, -20)):
        for sx in (-1, 1):
            px = sx * x
            m = cv.cover(lambda X, Y, px=px, y0=y0: (np.abs(X - px) < 2.6) & (Y > y0) & (Y < y0 + 24))
            m |= cv.cover(lambda X, Y, px=px, y0=y0: ((X - px) / 2.6) ** 2 + ((Y - y0) / 5) ** 2 <= 1)
            cv.put(grow(m) & ~m, OL); plate(cv, m, base=3, panel=False, ramp=GUN, light=(-1, -0.1))
            cv.put(m & (cv.y < y0 - 1), CORE[2]); cv.put(m & (cv.y < y0 - 1) & (cv.x < px), CORE[4])
            band = m & (np.abs(cv.y - (y0 + 6)) < 1); cv.put(band, BRASS[3])
            for fx in (-4, 4): line(cv, [(px, y0 + 18), (px + fx, y0 + 23)], GUN[3], 1)

    # ---- the under-wing engine pods
    for sx in (-1, 1):
        x = sx * 144
        q = [(x - 9, -20), (x + 9, -20), (x + 11, 6), (x + 10, 66), (x + 8, 72), (x - 8, 72), (x - 10, 66), (x - 11, 6)]
        pod = P(q); cv.put(grow(pod) & ~pod, OL); plate(cv, pod, base=3, ramp=GUN, light=(-1, -0.2))
        intake = P([(x - 7, -24), (x + 7, -24), (x + 9, -14), (x - 9, -14)]); cv.put(intake, DARK); cv.put(intake & ~shrink(intake), OL)
        for yy in (8, 30, 52): line(cv, [(x - 10, yy), (x + 10, yy)], OL, 1, pod); line(cv, [(x - 10, yy + 1), (x + 10, yy + 1)], GUN[5], 1, pod)
        trim(cv, [(x - 10, 20), (x + 10, 20)], pod, 1)
        bell = P([(x - 8, 70), (x + 8, 70), (x + 9, 78), (x - 9, 78)]); plate(cv, bell, base=1, panel=False, ramp=GUN)
        line(cv, [(x - 8, 75), (x + 8, 75)], GUN[4], 1, bell)

    # ---- brass pistons and conduits in the gap between pod and pylons
    gap = cv.cover(lambda X, Y: (np.abs(X) > 20) & (np.abs(X) < 38) & (Y > -60) & (Y < 70))
    cv.put(gap, DARK)
    for (y0, y1) in ((-52, -34), (-26, -8), (0, 18), (26, 44), (50, 66)):
        for sx in (-1, 1):
            rod = line(cv, [(sx * 23, y0), (sx * 35, y1)], None, 3)
            cv.put(rod & gap, BRASS[2]); cv.put(rod & ~shift(rod, 1, 1) & gap, BRASS[4]); cv.put(shift(rod, 1, 1) & ~rod & gap, BRASS[0])
            cyl = line(cv, [(sx * 23, y0), (sx * 28, y0 + 7)], None, 5)
            cv.put(grow(cyl) & ~cyl & gap, OL); cv.put(cyl & gap, BRASS[1]); cv.put(cyl & ~shift(cyl, 1, 1) & gap, BRASS[3])
    for sx in (-1, 1):
        pipe(cv, [(sx * 33, -58), (sx * 33, -20), (sx * 31, 20), (sx * 33, 68)], gap, 1)

    # ---- the pylons: tall boxes, sensor spires at the front, twin engine bells at the back
    for sx in (-1, 1):
        x = sx * 52
        q = [(x - 12, -96), (x + 12, -96), (x + 16, -76), (x + 16, 80), (x + 14, 94), (x - 14, 94), (x - 16, 80), (x - 16, -76)]
        py = P(q); plate(cv, py, base=2, ramp=GUN)
        nose = P([(x - 12, -96), (x + 12, -96), (x + 15, -78), (x - 15, -78)]); plate(cv, nose, base=3, panel=False, ramp=GUN)
        side = P([(x + sx * 9, -76), (x + sx * 16, -76), (x + sx * 16, 80), (x + sx * 10, 90)]); plate(cv, side, base=1, panel=False, ramp=GUN, bevel=False)
        top = P([(x - 7, -72), (x + 7, -72), (x + 8, 70), (x - 8, 70)]); plate(cv, top, base=3, panel=False, ramp=GUN)
        for yy in (-50, -26, -2, 22, 46):
            line(cv, [(x - 7, yy), (x + 7, yy)], OL, 1, top); line(cv, [(x - 7, yy + 1), (x + 7, yy + 1)], GUN[5], 1, top)
        for yy in (-62, -40, -14, 10, 34, 58):
            for dx in (-3, 3): dot(cv, x + dx, yy, GUN[1]); dot(cv, x + dx, yy + 1, GUN[0])
        g = cv.cover(lambda X, Y, x=x: (np.abs(X - x) < 6) & (Y > -92) & (Y < -80)); cv.put(g, DARK); grille(cv, x - 6, -92, 12, 12, g, 5)
        trim(cv, [(x - 15, -74), (x + 15, -74)], py, 1)
        trim(cv, [(x - 15, 74), (x + 15, 74)], py, 1)
        dot(cv, x + sx * 13, -70, CORE[3])
        # sensor spires at the front
        for (bx, L) in ((-5, 30), (5, 20)):
            X0 = x + bx * sx
            b = line(cv, [(X0, -96), (X0, -96 - L)], None, 3); cv.put(grow(b) & ~b, OL)
            cv.put(b, GUN[2]); cv.put(b & ~shift(b, 1, 0), GUN[4])
            for cy in range(-100, -96 - L, -7):
                c = line(cv, [(X0 - 2, cy), (X0 + 2, cy)], None, 2); cv.put(c, GUN[3]); cv.put(c & ~shift(c, 0, 1), GUN[5])
            line(cv, [(X0, -96 - L), (X0, -96 - L - 6)], BRASS[3], 1); dot(cv, X0, -96 - L - 7, AMBER)
        # twin engine bells at the back
        for (ex, ey, r) in ENGINES[:2]:
            bx = sx * ex
            bell = cv.cover(lambda X, Y, bx=bx, ey=ey, r=r: (np.abs(X - bx) < r * (0.75 + 0.25 * np.clip((Y - ey + 10) / 10, 0, 1))) & (Y > ey - 10) & (Y < ey + 2))
            cv.put(grow(bell) & ~bell, OL); plate(cv, bell, base=2, panel=False, ramp=GUN, light=(-1, -0.2))
            for yy in (ey - 6, ey - 2): line(cv, [(bx - r, yy), (bx + r, yy)], OL, 1, bell)
            line(cv, [(bx - r + 1, ey + 1), (bx + r - 1, ey + 1)], PLUME[3], 1, bell)

    # ---- the central pod: a long armoured fuselage, a cockpit canopy near the nose, chevrons down the spine
    pod = [(0, -132), (8, -126), (16, -110), (22, -86), (24, -40), (26, 20), (24, 76), (18, 104), (10, 116), (0, 118)]
    pm = P(pod + mir(pod[::-1])[1:]); plate(cv, pm, base=2, ramp=GUN)
    spine = P([(0, -50), (7, -48), (9, 60), (6, 96), (0, 100), (-6, 96), (-9, 60), (-7, -48)]); plate(cv, spine, base=3, panel=False, ramp=GUN)
    for yy in range(-40, 96, 12):
        line(cv, [(-6, yy + 4), (0, yy), (6, yy + 4)], OL, 1, spine); line(cv, [(-6, yy + 5), (0, yy + 1), (6, yy + 5)], GUN[5], 1, spine)
    for sx in (-1, 1):
        cheek = P([(sx * 11, -40), (sx * 23, -36), (sx * 24, -4), (sx * 12, -8)]); plate(cv, cheek, base=3, panel=False, ramp=GUN)
        grille(cv, min(sx * 13, sx * 21), -32, 8, 18, cheek & shrink(cheek, 2), 6)
        for yy in (30, 50, 70): line(cv, [(sx * 10, yy), (sx * 24, yy + 4)], OL, 1, pm); line(cv, [(sx * 10, yy + 1), (sx * 24, yy + 5)], GUN[4], 1, pm)
    tailcone = P([(-10, 100), (10, 100), (8, 114), (0, 118), (-8, 114)]); plate(cv, tailcone, base=1, panel=False, ramp=GUN)
    dot(cv, 0, 108, CORE[3])
    # the canopy frame (the canopy itself is drawn per phase)
    frame = P([(0, -112), (12, -100), (15, -70), (10, -54), (0, -50), (-10, -54), (-15, -70), (-12, -100)])
    cv.put(grow(frame) & ~frame, OL); plate(cv, frame, base=1, panel=False, ramp=GUN)
    glass = shrink(frame, 2)

    hull = cv.solid.copy()
    free = shrink(hull, 2) & ~cv.cover(lambda X, Y: np.abs(X) < 70) & ~grow(lead, 2)
    free &= ~cv.cover(lambda X, Y: (np.abs(np.abs(X) - 144) < 14))
    for (x, y) in TURRETS: free &= ~cv.cover(lambda X, Y, x=x, y=y: (np.abs(np.abs(X) - x) < 14) & (np.abs(Y - y) < 14))
    greeble(cv, free, rng, 40, ((4, 10), (3, 6)))

    # ---- dome turret seats on the wings
    for sx in (-1, 1):
        for (x, y) in TURRETS:
            r = disc(cv, sx * x, y, 9); cv.put(grow(r) & ~r, OL); plate(cv, r, base=1, panel=False, ramp=GUN)
            cv.put(r & ~shrink(r) & (cv.y > y), GUN[0])

    if state == 'armour':
        cv.put(glass, hx('#10283c')); cv.put(glass & (cv.x < -2) & (cv.y < -80), hx('#3a7aa0')); cv.put(glass & (np.abs(cv.x + 6) < 1.2) & (cv.y < -70), hx('#a8e4ff'))
        for sx in (-1, 1):
            for (pts, b) in (([(66, -54), (100, -40), (124, -28), (124, 54), (66, 58)], 3),
                             ([(178, -2), (200, 10), (200, 40), (194, 60), (176, 52)], 3)):
                q = [(sx * x, y) for x, y in pts]; sl = P(q); cv.put(grow(sl) & ~sl, OL); plate(cv, sl, base=b, ramp=GUN)
                trim(cv, [q[0], q[1], q[2]], sl, 1)
                for k in range(1, 4):
                    u = k / 4; a = (q[0][0] + (q[-1][0] - q[0][0]) * u, q[0][1] + (q[-1][1] - q[0][1]) * u)
                    c = (q[2][0] + (q[3][0] - q[2][0]) * u, q[2][1] + (q[3][1] - q[2][1]) * u)
                    line(cv, [a, c], GUN[1], 1, shrink(sl, 2)); line(cv, [(a[0], a[1] + 1), (c[0], c[1] + 1)], GUN[5], 1, shrink(sl, 2))
        shield = P([(0, -118), (18, -104), (20, -66), (12, -46), (0, -42), (-12, -46), (-20, -66), (-18, -104)])
        cv.put(grow(shield) & ~shield, OL); plate(cv, shield, base=3, ramp=GUN)
        for yy in (-96, -84, -72, -60): line(cv, [(-14, yy), (14, yy)], GUN[1], 1, shield); line(cv, [(-13, yy + 1), (13, yy + 1)], GUN[5], 1, shield)
        for (x, y) in LOCKS + mir(LOCKS) + [EYE]:
            lk = disc(cv, x, y, 5.5); cv.put(grow(lk) & ~lk, OL); plate(cv, lk, base=1, panel=False, ramp=GUN)
            g = disc(cv, x, y, 3.2); cv.put(g, hx('#ff9a3a')); cv.put(disc(cv, x - 1, y - 1, 1.3), hx('#fff2c0'))
            cv.put(g & ~shrink(g), hx('#a0300c'))
        for (x, y, r) in [(-124, -20, 3.5), (124, 52, 3), (-180, 50, 3), (184, 0, 2.5), (-24, -40, 3), (52, 80, 2.5), (-66, 56, 3)]:
            mass(cv, [(x, y, r), (x + r * 0.6, y + r * 0.5, r * 0.6)], grow(hull, 1))
    else:
        for sx in (-1, 1):
            viscera(cv, rng, sx * 96, 14, 24, 32, hull)
            viscera(cv, rng, sx * 188, 30, 10, 24, hull)
            gristle(cv, [(sx * 64, -52), (sx * 110, -34), (sx * 160, -10), (sx * 200, 8)], 2)
            gristle(cv, [(sx * 66, 60), (sx * 110, 56), (sx * 150, 60), (sx * 194, 64)], 2)
            gristle(cv, [(sx * 36, -56), (sx * 24, -20), (sx * 36, 20), (sx * 24, 60)], 2)
            mass(cv, [(sx * 30, -30, 6), (sx * 28, -14, 5), (sx * 31, 2, 5), (sx * 27, 40, 5)], grow(gap, 2) & hull)
        if state == 'gristle':
            for sx in (-1, 1):
                for (x, y) in TURRETS: turret(cv, sx * x, y, gun=guns)
            cv.put(glass, hx('#10283c'))
            crack = line(cv, [(-8, -104), (-2, -92), (4, -86), (0, -72), (6, -60)], None, 2) & glass
            cv.put(glass & grow(crack, 2), CORE[1]); cv.put(crack, CORE[3])
            mass(cv, [(0, -78, 7), (-4, -66, 5), (5, -92, 4)], glass)
            eye(cv, 0, -80, 5)
        else:
            for sx in (-1, 1):
                for (x, y) in TURRETS:
                    X0, Y0 = sx * x, y
                    cr = disc(cv, X0, Y0, 10); cv.put(cr, FLESH[0]); lump(cv, shrink(cr), ramp=[FLESH[0], FLESH[1], FLESH[1], FLESH[2], FLESH[3], FLESH[4]])
                    for k in range(6):
                        t = k * 1.05 + sx
                        pts = [(X0 + math.cos(t) * 8, Y0 + math.sin(t) * 8)] + [(X0 + math.cos(t) * (10 + i * 2) + math.sin(i) * 1.4, Y0 + math.sin(t) * (10 + i * 2) + i * 1.4) for i in range(7)]
                        line(cv, pts, FLESH[0], 3); line(cv, pts[:-2], FLESH[3], 1)
            ex, ey = EYE
            sock = disc(cv, ex, ey, 26)
            mass(cv, [(ex - 16, ey - 12, 10), (ex + 16, ey - 10, 10), (ex - 14, ey + 14, 9), (ex + 14, ey + 14, 9), (0, ey - 22, 8), (0, ey + 22, 8)], sock)
            eye(cv, ex, ey, 18, slit=False)
            for k in range(16):
                t = k * 2 * math.pi / 16
                line(cv, [(math.cos(t) * 17, ey + math.sin(t) * 16), (math.cos(t) * 23, ey + math.sin(t) * 22)], BONE[3], 2)
            pup = disc(cv, 0, ey + 1, 6); cv.put(pup, CORE[0]); cv.put(disc(cv, -2, ey - 2, 1.6), CORE[5])
            for (fx, fy) in ((-12, -100), (13, -94), (-14, -58), (12, -56)):
                f = P([(fx - 3, fy), (fx + 3, fy - 2), (fx + 5, fy + 5), (fx - 1, fy + 6)]); plate(cv, f, base=4, panel=False, ramp=GUN)
    for (x, y, n) in ((-96, 66, 14), (-196, 76, 10), (80, 66, 10 if state == 'armour' else 16), (176, 58, 9), (-140, 64, 8)):
        pts = [(x, y)] + [(x + math.sin(i * 0.7) * 2.4, y + 2 + i * 1.8) for i in range(n)]
        line(cv, pts, FLESH[0], 3); line(cv, pts[:-2], GRISTLE[3] if n % 2 else FLESH[3], 1)
    outline(cv)
    return cv

def turret(cv, x, y, a=math.pi / 2, s=1.3, flesh=True, gun=True):
    """a dome turret grown into the flesh: twin barrels on a ring, gristle cords tying it down"""
    ca, sa = math.cos(a), math.sin(a)
    if flesh:
        mass(cv, [(x, y, 10 * s), (x - 8 * s, y + 5 * s, 6 * s), (x + 7 * s, y - 5 * s, 5 * s)])
        for k in range(4):
            t = k * math.pi / 2 + 0.6
            pts = [(x + math.cos(t) * 6 * s, y + math.sin(t) * 6 * s), (x + math.cos(t) * 14 * s, y + math.sin(t) * 13 * s)]
            line(cv, pts, GRISTLE[0], 4); line(cv, pts, GRISTLE[3], 2)
    if not gun: return
    for bx in (-3.2, 3.2):
        p0 = (x + (-sa) * bx * s + ca * 5 * s, y + ca * bx * s + sa * 5 * s); p1 = (p0[0] + ca * 11 * s, p0[1] + sa * 11 * s)
        line(cv, [p0, p1], OL, 5); line(cv, [p0, p1], GUN[3], 3); line(cv, [p0, (p0[0] + ca * 9 * s, p0[1] + sa * 9 * s)], GUN[4], 1)
        dot(cv, p1[0], p1[1], DARK)
    r = disc(cv, x, y, 7.5 * s); cv.put(grow(r) & ~r, OL); plate(cv, r, base=2, panel=False, ramp=GUN)
    top = disc(cv, x - 1, y - 1, 4.2 * s); plate(cv, top, base=4, panel=False, bevel=False, ramp=GUN)
    dot(cv, x, y, CORE[3]); dot(cv, x - 1, y - 1, CORE[5])

def gristle(cv, pts, w=3):
    line(cv, pts, GRISTLE[0], w + 2); line(cv, pts, GRISTLE[2], w); line(cv, pts[:-1], GRISTLE[4], 1)

def viscera(cv, rng, x, y, w, h, hull):
    """a wound of raw flesh where armour was: packed bulbs with ribs of gristle across it"""
    circ = [(x + rng.uniform(-w, w), y + rng.uniform(-h, h), rng.uniform(4, 7)) for _ in range(int(w * h / 22) + 4)]
    m = mass(cv, circ, hull)
    for k in range(3):
        u = (k + 0.5) / 3
        gristle(cv, [(x - w + 2 * w * u - 4, y - h), (x - w + 2 * w * u, y), (x - w + 2 * w * u + 4, y + h)], 2)
    for _ in range(2):
        ex, ey = x + rng.uniform(-w * 0.6, w * 0.6), y + rng.uniform(-h * 0.5, h * 0.5)
        e = disc(cv, ex, ey, 2.2); cv.put(e, CORE[3]); dot(cv, ex - 1, ey - 1, CORE[5]); cv.put(e & ~shrink(e), FLESH[0])
    return m

def dread_turret(z=1.0):
    """the twin-barrelled dome on its own, barrels along +x, so the game can turn it to aim"""
    saved = [c.copy() for c in STEEL]
    for i, c in enumerate(GUN): STEEL[i][:] = c
    try:
        cv = Canvas(int(44 * z) + 6, int(44 * z) + 6, z)
        turret(cv, 0, 0, a=0.0, flesh=False); outline(cv); return cv
    finally:
        for i, c in enumerate(saved): STEEL[i][:] = c

def dread_shadow(z=1.0):
    """the hull as a flat dark silhouette, for the shadow that crosses the screen before it arrives"""
    cv = dread('armour', z=z)
    a = cv.px[..., 3] > 0
    cv.px[..., :3] = (8, 6, 14); cv.px[..., 3] = np.where(a, 255, 0)
    return cv

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    for st in ('armour', 'gristle', 'eye'): save(dread(st), os.path.join(out, f'dread_{st}.png'))
    print('ok')
