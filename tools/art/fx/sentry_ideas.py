# GRAFT v45: three concepts for the flyer that replaces the Stage 2 hull turrets (Pat: "Can we get more creative?").
# Each keeps the turret's three volleys (a fan, an aimed burst, a ring with a gap); only the body and how it moves differ.
#   python3 tools/art/fx/sentry_ideas.py OUTDIR
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (Canvas, poly_fn, plate, line, dot, disc, mass, eye, outline, grow, shrink, shift, trim,
                       save, OL, STEEL, DARK, FLESH, CORE, AMBER, BONE, hx)
from fleet import flame, PLUME, GEM

def P(cv, pts): return cv.cover(poly_fn(pts))

# ---------- A. the Reliquary: an armoured bell that pulses through space like a jellyfish ----------
# fan: the four tentacle tips flare and spit; burst: the heart under the bell; ring: the bell slams shut and
# throws a ring out from its rim.
def reliquary(squeeze=0.0, seed=41):
    rng = np.random.default_rng(seed); cv = Canvas(64, 76)
    W = 19 * (1 - 0.18 * squeeze); top = -24 + 3 * squeeze; rim = 2 - 2 * squeeze
    # the tentacles first, behind the bell: chains of steel links with flesh between, glowing tips
    for k, x0 in enumerate((-13, -5, 5, 13)):
        sway = (1 if k % 2 else -1) * (2 + 2 * squeeze)
        pts = [(x0 * (1 - 0.25 * squeeze) + math.sin(i * 0.7 + k) * sway * i / 6, rim + 2 + i * (4.6 + 0.9 * squeeze)) for i in range(7)]
        line(cv, pts, FLESH[1], 2); line(cv, pts, FLESH[3], 1)
        for i, (x, y) in enumerate(pts[1:-1]):
            l = disc(cv, x, y, 1.9 - i * 0.18); plate(cv, l, base=2, panel=False, seam=False)
        tx, ty = pts[-1]; tip = disc(cv, tx, ty + 1, 2.1, 1.3); cv.put(tip, CORE[2]); cv.put(disc(cv, tx - 0.4, ty + 0.4, 1.0), CORE[4]); dot(cv, tx - 0.6, ty, CORE[5])
    # the heart hanging under the bell, wrapped in flesh, one eye looking down
    mass(cv, [(0, rim + 4, 6.5), (-5, rim + 2, 3.6), (5, rim + 2, 3.6), (0, rim + 9, 3.2)])
    eye(cv, 0, rim + 5, 3.4, slit=True)
    # the bell: a dome of armour plates split by ribs from the crown, a scalloped rim, a crown spike
    bell = cv.cover(lambda X, Y: ((X / W) ** 2 + ((Y - rim) / (rim - top)) ** 2 <= 1) & (Y <= rim + 0.5))
    ang = np.arctan2((cv.y - rim) / (rim - top), cv.x / W)   # -pi (left) .. 0 (right) over the dome
    for i in range(6):
        seg = bell & (ang >= -math.pi + i * math.pi / 6 - 1e-6) & (ang < -math.pi + (i + 1) * math.pi / 6 + (1e-6 if i == 5 else 0))
        if i == 5: seg |= bell & (ang >= 0)
        plate(cv, seg, base=3 if i in (1, 2) else 2, panel=False)
    for i in range(1, 6):
        a = math.pi + i * math.pi / 6; line(cv, [(0, top + 3), (math.cos(a) * W * 0.98, rim + math.sin(a) * (rim - top) * 0.98)], OL, 1, bell)
    band = bell & cv.cover(lambda X, Y: ((X / (W - 3)) ** 2 + ((Y - rim) / (rim - top - 3)) ** 2 > 1))
    plate(cv, band, base=1, panel=False, bevel=False)
    for i in range(7):
        x = -W + 3 + i * (2 * W - 6) / 6; s = disc(cv, x, rim + 1, 2.4, 0.8); plate(cv, s, base=2, panel=False, bevel=False)
        dot(cv, x, rim - 1, AMBER if i % 3 == 1 else STEEL[5])
    sp = P(cv, [(-2, top + 2), (2, top + 2), (0.5, top - 5), (-0.5, top - 5)]); plate(cv, sp, base=4, panel=False, bevel=False)
    # the graft breaking through the bell: a seam of bulbs and a vein down the plates
    hull = cv.solid.copy()
    mass(cv, [(-9, rim - 9, 2.2), (-11, rim - 6, 1.6), (-7, rim - 12, 1.3)], hull)
    line(cv, [(-4, top + 5), (-6, top + 10), (-8, top + 15)], FLESH[3], 1, hull)
    outline(cv); return cv

# ---------- B. the Orrery: a bare eye with three armoured moons swinging round it on a tilted orbit ----------
# fan: each moon fires along the way it travels; burst: the eye; ring: the moons fling out wide and fire as they go.
def orrery(phase=0.0, spread=1.0, seed=43):
    cv = Canvas(72, 60)
    rx, ry = 24 * spread, 9 * spread
    moons = []
    for k in range(3):
        a = phase + k * 2 * math.pi / 3; moons.append((math.cos(a) * rx, math.sin(a) * ry, math.sin(a), a))
    track = cv.cover(lambda X, Y: np.abs((X / rx) ** 2 + (Y / ry) ** 2 - 1) < 0.07)
    def moon(x, y, z, a):
        r = 5.6 * (1 + 0.12 * z)
        hexp = [(x + math.cos(i * math.pi / 3 + 0.5) * r, y + math.sin(i * math.pi / 3 + 0.5) * r * 0.9) for i in range(6)]
        m = P(cv, hexp); plate(cv, m, base=3 if z > 0 else 2, panel=False)
        inner = P(cv, [(x + math.cos(i * math.pi / 3 + 0.5) * r * 0.55, y + math.sin(i * math.pi / 3 + 0.5) * r * 0.5) for i in range(6)])
        plate(cv, inner, base=4 if z > 0 else 3, panel=False, bevel=False)
        g = disc(cv, x, y, 1.6); cv.put(g, GEM[2]); dot(cv, x - 0.5, y - 0.6, GEM[4])
        # a little blade trailing behind along the orbit
        tx, ty = -math.sin(a), math.cos(a) * ry / rx; n = math.hypot(tx, ty) or 1; tx, ty = tx / n, ty / n
        bl = P(cv, [(x - tx * r * 0.6 - ty * 1.5, y - ty * r * 0.6 + tx * 1.5), (x - tx * (r + 6), y - ty * (r + 6)), (x - tx * r * 0.6 + ty * 1.5, y - ty * r * 0.6 - tx * 1.5)])
        plate(cv, bl, base=2, panel=False, bevel=False)
    for mo in sorted(moons, key=lambda m: m[2]):
        if mo[2] < 0: moon(*mo)
    cv.put(track & ~cv.solid, STEEL[2])
    # the eye in a cracked socket: a steel collar broken open by flesh, short stub fins
    for sx in (-1, 1):
        fin = P(cv, [(sx * 7, -4), (sx * 14, -9), (sx * 15, -6), (sx * 9, 2)]); plate(cv, fin, base=2, panel=False)
        dot(cv, sx * 14, -7, AMBER if sx > 0 else hx('#7cf2ff'))
    col = disc(cv, 0, 0, 10.5) & ~P(cv, [(-2, 3), (2, 3), (5, 12), (-5, 12)])
    plate(cv, col, base=3, panel=False)
    for i in range(10):
        a = i * math.pi / 5; dot(cv, math.cos(a) * 9, math.sin(a) * 9, STEEL[1])
    mass(cv, [(0, 7, 3.2), (-3, 9, 2.2), (3, 9.5, 2.0), (0, 11.5, 1.6)])
    sock = disc(cv, 0, 0, 7.4); cv.put(sock, DARK)
    eye(cv, 0, 0, 6.2, slit=True)
    for mo in sorted(moons, key=lambda m: m[2]):
        if mo[2] >= 0: moon(*mo)
    outline(cv); return cv

# ---------- C. the Nautilus: a coiled armoured shell with the graft spilling out of its mouth ----------
# fan: the tentacles fan out and spit; burst: the eye in the mouth; ring: the shell spins once and sheds a ring.
NAUT_TH1 = 2.6 * math.pi; NAUT_CY = -12
def naut_at(th):
    R = 2.2 * math.exp(0.21 * th); phi = math.pi / 2 - NAUT_TH1
    return (math.cos(th + phi) * R * 1.1, NAUT_CY + math.sin(th + phi) * R), R
def naut_mouth():
    """where the flesh sits: (x, y) of the mouth's centre of flesh, and the mouth chamber's radius"""
    (mx, my), R = naut_at(NAUT_TH1); mr = 1.2 + 0.62 * R
    return mx, my + mr * 0.45, mr

def nautilus(seed=47, part='all'):
    """part: 'all' (the concept, tentacles drawn in), 'shell' (spins in the game), 'body' (the flesh and eye at the mouth)"""
    rng = np.random.default_rng(seed); cv = Canvas(66, 78)
    th1 = NAUT_TH1; cy0 = NAUT_CY
    if part in ('all', 'shell'):
        # the shell: a coil of chambers, each a plated bulb a little bigger than the last, ending in a wide mouth
        # that faces the player; drawn smallest first so each chamber sits over the one before it
        N = 12; mouth = None
        cv.put(disc(cv, 0, cy0, 3), DARK)
        for i in range(N):
            th = th1 * (i + 1) / N; (x, y), R = naut_at(th); r = 1.2 + 0.62 * R
            plate(cv, disc(cv, x, y, r), base=2 + (i % 2), panel=False, light=(-0.7, -0.7))
            # a chamber line across each bulb toward the coil's centre, with a bead of amber on every third
            line(cv, [(x, y), (x + (0 - x) * 0.6, y + (cy0 - y) * 0.6)], STEEL[1], 1, disc(cv, x, y, r - 1))
            if i % 3 == 2 and i < N - 2: dot(cv, x, y, AMBER)
            mouth = (x, y, r)
        mx, my, mr = mouth
        trim(cv, [(mx + math.cos(a) * (mr - 1.2), my + math.sin(a) * (mr - 1.2)) for a in np.linspace(-2.6, -0.5, 10)], cv.solid.copy(), 1)
        hull = cv.solid.copy()
        mass(cv, [(-12, -12, 1.8), (-13, -9, 1.3)], hull)
    mx, oy, mr = naut_mouth()
    if part == 'all':
        for k, ang in enumerate((-0.95, -0.5, 0.0, 0.5, 0.95)):
            x0, y0 = mx + ang * 8, oy + 2
            pts = [(x0 + math.sin(ang) * i * 3.0 + math.sin(i * 1.1 + k) * 1.1, y0 + i * 3.6 * math.cos(ang * 0.6)) for i in range(7)]
            line(cv, pts, FLESH[1], 3 if abs(ang) < 0.6 else 2); line(cv, pts[:-1], FLESH[3], 1)
            tx, ty = pts[-1]; cv.put(disc(cv, tx, ty, 1.6), CORE[3]); dot(cv, tx - 0.4, ty - 0.5, CORE[5])
    if part in ('all', 'body'):
        # the graft spilling out of the mouth: a mass of flesh round one big eye
        mass(cv, [(mx, oy, 7.5), (mx - 6.5, oy - 1, 4.2), (mx + 6.5, oy - 1, 4.2), (mx, oy + 4.5, 3.8)])
        eye(cv, mx, oy, 4.4, slit=True)
    outline(cv); return cv

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    os.makedirs(out, exist_ok=True)
    save(reliquary(), os.path.join(out, 'idea_reliquary.png')); save(reliquary(squeeze=1.0), os.path.join(out, 'idea_reliquary_pulse.png'))
    save(orrery(0.3), os.path.join(out, 'idea_orrery.png')); save(orrery(1.35, spread=1.25), os.path.join(out, 'idea_orrery_wide.png'))
    save(nautilus(), os.path.join(out, 'idea_nautilus.png'))
    print('ok')
