# GRAFT v37: THE CHOIR, rebuilt as a choir group. A curved gallery of three tiers of small hooded singers (eight,
# seven and six) on an organ frame, with a bigger cantor at the front who leads them. Each singer's mouth opens
# when it sings; what they sing is a pink light.
# Sprites (all centred on their pivot):
#   ch_riser        the gallery: organ pipes behind, three curved tier ledges, horns at the ends, the bellows below
#   ch_head_a/b/c   three kinds of singer, mouth shut; ch_head_a_o/b_o/c_o the same singing
#   ch_cantor       the cantor, mouth shut; ch_cantor_o singing
#   python3 tools/art/fx/choir.py OUTDIR      (preview sheet)  -- export goes through export.py / stage35.py
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (shift, grow, shrink, line, dot, disc, mass, lump, outline, trim, grille, save, OL, STEEL, FLESH, BONE, hx)
from layered import P, thin_vein
from stage35 import mk, rplate, glowdisc, trim_poly, rivets_on, organ_pipe, GOLD, SEA, Z

TAU = 2 * math.pi
SONG = [hx(c) for c in ('#2a0618', '#6a1440', '#b0306e', '#ff6aa8', '#ffb4d8', '#fff0f8')]
ROBE = [hx(c) for c in ('#12060e', '#2a0c1e', '#4a1634', '#6e2a50', '#9a4a74', '#d48aae')]
def sym(pts): return pts + [(-x, y) for x, y in reversed(pts)]
# where the singers stand on the gallery, design units from its centre: back row 8, middle 7, front 6
def rows():
    out = []
    for r, (n, y0, half) in enumerate(((8, -30, 118), (7, -6, 100), (6, 18, 80))):
        for i in range(n):
            u = i / (n - 1) * 2 - 1; x = u * half
            out.append((x, y0 + 7 * (1 - u * u), r))
    return out
CANTOR = (0, 52)

def ledge(cv, y0, half, th=6):
    """one curved tier: a steel band bowed toward the player, gold along its top edge, rivets, flesh sagging under it"""
    f = lambda X: y0 + 7 * (1 - (X / half) ** 2)
    m = cv.cover(lambda X, Y: (np.abs(X) < half + 8) & (Y > f(X) + 5) & (Y < f(X) + 5 + th))
    rplate(cv, m, base=2, panel=False, rivets=False)
    xs = np.linspace(-half - 7, half + 7, 30)
    trim(cv, [(x, f(x) + 5.5) for x in xs], m, 1)
    rivets_on(cv, [(x, f(x) + 8.5) for x in np.linspace(-half, half, 9)], m)
    sag = [(x, f(x) + 5 + th + 2.2, 3.2) for x in np.linspace(-half, half, 14)]
    mass(cv, sag, cv.cover(lambda X, Y: (np.abs(X) < half + 6) & (Y > f(X) + 5 + th - 0.5)) & ~cv.solid, ramp=FLESH)
    return m

def ch_riser(seed=71):
    rng = np.random.default_rng(seed); cv = mk(312, 150)
    # the organ behind the back row: pipes tallest in the middle, stepping down to the ends
    for i in range(-9, 10):
        x = i * 13.5; top = -72 + abs(i) * 3.6 + (abs(i) % 2) * 3
        organ_pipe(cv, x, top, -30 + abs(i) * 0.6, 4.6 if i % 2 == 0 else 3.8, base=3 if i % 2 else 2)
    # a crest of steel over the pipes' feet, and a ribbed membrane behind the tiers
    back = cv.cover(lambda X, Y: ((X / 150) ** 2 + ((Y - 2) / 40) ** 2 < 1) & (Y > -38))
    lump(cv, back & ~cv.solid | back & (cv.y > -32), ramp=ROBE, rng=rng)
    for k in range(17):
        x = -144 + k * 18; line(cv, [(x, -34), (x * 0.92, 40)], ROBE[1], 1, back); line(cv, [(x + 1, -34), (x * 0.92 + 1, 40)], ROBE[3], 1, back)
    for x in (-110, -60, 0, 60, 110): thin_vein(cv, [(x, -30), (x + 6, -6), (x - 4, 20), (x + 2, 38)], back)
    # the bellows below the front row: a flesh sac breathing in a steel cradle, a sea-green eye of a hub
    mass(cv, [(0, 52, 22), (-18, 46, 14), (18, 46, 14), (-8, 62, 12), (8, 62, 12)], None, ramp=FLESH)
    for sx in (-1, 1):
        cr = P(cv, [(sx * 8, 34), (sx * 30, 38), (sx * 34, 58), (sx * 26, 66), (sx * 22, 56), (sx * 22, 44)]); rplate(cv, cr, base=3)
        trim(cv, [(sx * 9, 35), (sx * 30, 39), (sx * 33, 56)], cr, 1)
    for a in (0.6, 1.3, 1.9, 2.6): thin_vein(cv, [(math.cos(a) * 8, 52 + math.sin(a) * 6), (math.cos(a) * 20, 52 + math.sin(a) * 14)], cv.solid)
    # horns at the ends of the gallery, flared out and down, glowing inside
    for sx in (-1, 1):
        hn = P(cv, [(sx * 128, -18), (sx * 142, -22), (sx * 156, -6), (sx * 158, 26), (sx * 148, 30), (sx * 140, 10), (sx * 126, 4)])
        rplate(cv, hn, base=3)
        bell = cv.cover(lambda X, Y: ((X - sx * 151) / 7) ** 2 + ((Y - 22) / 9) ** 2 < 1); cv.put(bell, SONG[1]); cv.put(bell & shrink(bell, 2), SONG[3]); cv.put(bell & shrink(bell, 4), SONG[4])
        trim(cv, [(sx * 129, -17), (sx * 142, -21), (sx * 155, -6)], hn, 1)
        rivets_on(cv, [(sx * 136, -10), (sx * 146, -6), (sx * 150, 6)], hn)
        grille(cv, sx * 136 - 4, -4, 8, 8, hn, 3)
    # the three tiers
    for (y0, half) in ((-30, 118), (-6, 100), (18, 80)): ledge(cv, y0, half)
    # struts between the tiers
    for sx in (-1, 1):
        for x in (40, 84):
            st = P(cv, [(sx * x - 2, -18), (sx * x + 2, -18), (sx * (x - 6) + 2, 26), (sx * (x - 6) - 2, 26)]); rplate(cv, st, base=2, panel=False, rivets=False)
    # the cantor's pedestal at the front
    pd = P(cv, sym([(0, 36), (16, 36), (20, 44), (12, 48), (0, 48)])); rplate(cv, pd, base=3)
    trim_poly(cv, sym([(0, 36), (16, 36), (20, 44), (12, 48), (0, 48)]), grow(pd, 1), 1); glowdisc(cv, 0, 42, 2.4, SEA)
    outline(cv); return cv

def singer(cv, kind, open_, s=1.0):
    """a small hooded singer: a robe-cloth hood, a steel mask with two sea-green eye slits, a mouth that opens on a
    pink light. kind a: a tall pointed hood with a pipe for a crest; b: a round hood with a veil of ridges;
    c: a narrow hood with two horns"""
    S = lambda pts: [(x * s, y * s) for x, y in pts]
    if kind == 'a':
        hood = S([(0, -15), (6, -10), (9, -1), (8, 8), (4, 13), (0, 14), (-4, 13), (-8, 8), (-9, -1), (-6, -10)])
        cr = P(cv, S([(-1.4, -21), (1.4, -21), (1.4, -13), (-1.4, -13)])); rplate(cv, cr, base=3, panel=False, rivets=False)
        dot(cv, 0, -19 * s, GOLD[4])
    elif kind == 'b':
        hood = S([(0, -12), (7, -10), (10, -3), (10, 6), (6, 12), (0, 14), (-6, 12), (-10, 6), (-10, -3), (-7, -10)])
    else:
        hood = S([(0, -12), (5, -10), (8, -2), (7, 8), (3, 13), (0, 14), (-3, 13), (-7, 8), (-8, -2), (-5, -10)])
        for sx in (-1, 1):
            hn = P(cv, S([(sx * 4, -10), (sx * 11, -19), (sx * 7, -8)])); cv.put(hn, BONE[3]); cv.put(hn & ~shift(hn, 0, 1), BONE[4])
    h = P(cv, hood); lump(cv, h, ramp=ROBE, spec=False)
    if kind == 'b':
        for x in (-6, -3, 3, 6): line(cv, [(x * s, -9 * s), (x * 1.2 * s, 11 * s)], ROBE[1], 1, h)
    face = S([(0, -8), (5, -6), (6, 0), (4, 7), (0, 9), (-4, 7), (-6, 0), (-5, -6)])
    f = P(cv, face); rplate(cv, f, base=3, panel=False, rivets=False)
    for sx in (-1, 1):
        sl = P(cv, S([(sx * 1.2, -3.6), (sx * 4.6, -4.4), (sx * 4.2, -2.2), (sx * 1.4, -1.8)])); cv.put(sl, SEA[4])
    if open_:
        mo = cv.cover(lambda X, Y: (X / (2.6 * s)) ** 2 + ((Y - 3.6 * s) / (4.2 * s)) ** 2 < 1)
        cv.put(mo, SONG[2]); cv.put(mo & shrink(mo, 1), SONG[4]); cv.put(mo & shrink(mo, 2), SONG[5]); cv.put(mo & ~shrink(mo), OL)
    else:
        line(cv, S([(-2.4, 3.6), (2.4, 3.6)]), OL, 1, f); line(cv, S([(-1.6, 4.6), (1.6, 4.6)]), STEEL[1], 1, f)
    # a gold collar at the hood's hem
    line(cv, S([(-4, 13), (0, 14.2), (4, 13)]), GOLD[3], 1)

def ch_head(kind, open_=False):
    cv = mk(26, 46); singer(cv, kind, open_); outline(cv); return cv

def ch_cantor(open_=False, seed=73):
    """the cantor: a big hood under a crown of five pipes, a mask with three eyes, a mouth of reeds that gapes"""
    rng = np.random.default_rng(seed); cv = mk(54, 72)
    for i, (x, top) in enumerate(((-12, -30), (-6, -34), (0, -36), (6, -34), (12, -30))):
        organ_pipe(cv, x, top, -16, 2.3 if i % 2 else 2.6, base=3 if i % 2 else 2)
    hood = [(0, -20), (12, -16), (19, -4), (18, 12), (11, 24), (0, 28), (-11, 24), (-18, 12), (-19, -4), (-12, -16)]
    h = P(cv, hood); lump(cv, h, ramp=ROBE, rng=rng)
    for x in (-13, -8, 8, 13): line(cv, [(x, -12), (x * 1.15, 22)], ROBE[1], 1, h)
    face = [(0, -13), (9, -10), (11, 0), (8, 12), (0, 17), (-8, 12), (-11, 0), (-9, -10)]
    f = P(cv, face); rplate(cv, f, base=3, panel=False)
    trim(cv, face[:5], grow(f, 1) & ~shrink(f, 1), 1); trim(cv, face[4:] + [face[0]], grow(f, 1) & ~shrink(f, 1), 1)
    for sx in (-1, 1):
        sl = P(cv, [(sx * 2, -5.5), (sx * 8, -7), (sx * 7.4, -3.6), (sx * 2.4, -3)]); cv.put(sl, SEA[4]); cv.put(sl & ~shift(sl, 0, -1), SEA[5])
    glowdisc(cv, 0, -9.5, 1.7, SEA)
    if open_:
        mo = cv.cover(lambda X, Y: (X / 5) ** 2 + ((Y - 6) / 8) ** 2 < 1)
        cv.put(mo, SONG[2]); cv.put(mo & shrink(mo, 1), SONG[3]); cv.put(mo & shrink(mo, 3), SONG[4]); cv.put(mo & shrink(mo, 5), SONG[5]); cv.put(mo & ~shrink(mo), OL)
        for x in (-3, 0, 3): line(cv, [(x, -1), (x * 0.8, 3)], STEEL[4], 1, mo)
    else:
        mo = P(cv, [(-5, 4), (5, 4), (4, 8), (-4, 8)]); cv.put(mo, OL)
        for x in (-3, -1, 1, 3): line(cv, [(x, 4), (x, 8)], STEEL[3], 1, mo)
    for sx in (-1, 1): thin_vein(cv, [(sx * 12, -8), (sx * 16, 4), (sx * 14, 16)], h)
    line(cv, [(-9, 24), (0, 28.5), (9, 24)], GOLD[3], 1); rivets_on(cv, [(-6, 26), (6, 26)])
    outline(cv); return cv

ALL = {'ch_riser': ch_riser, 'ch_cantor': ch_cantor, 'ch_cantor_o': lambda: ch_cantor(True)}
for _k in 'abc':
    ALL['ch_head_' + _k] = (lambda k: lambda: ch_head(k))(_k)
    ALL['ch_head_' + _k + '_o'] = (lambda k: lambda: ch_head(k, True))(_k)
if __name__ == '__main__':
    out = sys.argv[1]
    for n, f in ALL.items(): save(f(), os.path.join(out, n + '.png')); print(n)
