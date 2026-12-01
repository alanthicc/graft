# GRAFT v43 concept: the Stage 1 regulars redrawn to match the Halberd fleet and the Dreadnought.
# Same jobs, hit boxes and moving parts as the v35 sprites (layered.py), but built from the fleet's shape language:
# chunky symmetrical hulls, a hexagonal core with an amber gem in a socket, ribbed engine pods with bold blue flames,
# hooked axe blades and spear noses pointing at the player, grilles and amber trim, and the graft showing as flesh
# in one seam. The sower, the heaviest of them, has had its gem swallowed by an eye.
# One texel = one game unit; +y is toward the player. Part names match layered.py so the game hooks stay the same.
#   python3 tools/art/fx/regulars.py OUTDIR
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (Canvas, poly_fn, plate, line, dot, disc, mass, eye, outline, grow, shrink, shift,
                       trim, grille, save, OL, STEEL, DARK, FLESH, CORE, AMBER, hx)
from fleet import flame, PLUME, GEM
CYAN = hx('#7cf2ff')

def P(cv, pts): return cv.cover(poly_fn(pts))
def M(pts): return [(-x, y) for x, y in pts]
def pl(cv, pts, sides=(1, -1), **k):
    out = np.zeros((cv.h, cv.w), bool)
    for sx in sides:
        m = P(cv, pts if sx > 0 else M(pts)); plate(cv, m, **k); out |= m
    return out
def rot(pts, a): return [(x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)) for x, y in pts]
def ribs(cv, x0, x1, ys, mask):
    for yy in ys: line(cv, [(x0, yy), (x1, yy)], OL, 1, mask); line(cv, [(x0, yy + 1), (x1, yy + 1)], STEEL[4], 1, mask)
def gem(cv, x, y, r, sq=1.2):
    """an amber gem in a dark socket with a steel rim, lit from the top left"""
    sock = disc(cv, x, y, r + 1.6, sq * 0.96); cv.put(sock, DARK); cv.put(grow(sock) & ~sock & cv.solid, OL)
    plate(cv, sock & ~shrink(sock, 1), base=1, panel=False, bevel=False)
    g = disc(cv, x, y, r, sq); d = np.hypot(cv.x - x + r * 0.3, cv.y - y + r * 0.45) / r
    cv.put(g, GEM[1]); cv.put(g & (d < 1.0), GEM[2]); cv.put(g & (d < 0.55), GEM[3]); cv.put(g & ~shrink(g), GEM[0])
    dot(cv, x - r * 0.35, y - r * 0.6, GEM[4])
    return sock
def pod(cv, x, y0, y1, r, light_side=-1):
    """a ribbed engine pod from y0 (back, nozzle) to y1 (front, round intake)"""
    m = cv.cover(lambda X, Y: (np.abs(X - x) < r) & (Y > y0) & (Y < y1)) | disc(cv, x, y1, r)
    plate(cv, m, base=2, light=(light_side, -0.3), panel=False)
    n = max(1, int((y1 - y0) / 7))
    ribs(cv, x - r, x + r, [y0 + 4 + i * (y1 - y0 - 4) / n for i in range(n)], m)
    noz = P(cv, [(x - r * 0.7, y0 - 2), (x + r * 0.7, y0 - 2), (x + r, y0 + 2), (x - r, y0 + 2)]); plate(cv, noz, base=1, panel=False, bevel=False)
    dot(cv, x, y0 - 1, PLUME[3])
    it = disc(cv, x, y1 + 0.5, r * 0.5); cv.put(it, DARK); cv.put(it & ~shrink(it), OL)
    return m
def graft(cv, beads, vein, hull, strand=None):
    """the organism in a seam: wet beads, a thin vein, and maybe one strand hanging toward the player"""
    for (x, y, r) in beads: mass(cv, [(x, y, r), (x + r * 0.6, y + r * 0.5, r * 0.6)], hull)
    if vein:
        m = line(cv, vein, None, 1, hull); cv.put(shift(m, 0, 1) & hull & ~m, FLESH[0]); cv.put(m, FLESH[3])
    if strand:
        x, y = strand; pts = [(x, y)] + [(x + math.sin(i * 0.9) * 1.1, y + 1.5 + i * 1.3) for i in range(6)]
        line(cv, pts, FLESH[0], 1); line(cv, pts[:-2], FLESH[3], 1)

# ---------------- drone: a little halberd dart that comes in waves ----------------
def drone(seed=3):
    rng = np.random.default_rng(seed); cv = Canvas(56, 60)
    for sx in (-1, 1): flame(cv, sx * 10, -16, 3.4, 12, sx)
    # swept blades behind the pods, then the hooked axe wings reaching forward
    pl(cv, [(12, -6), (21, -15), (25, -22), (23, -23), (17, -17), (12, -13)], base=2, panel=False)
    pl(cv, [(6, 0), (14, -3), (19, 5), (22, 14), (20, 21), (17, 17), (17, 11), (11, 7)], base=3, panel=False)
    pl(cv, [(13, 1), (17, 7), (19, 14), (17, 14), (14, 7)], base=4, panel=False, bevel=False)
    # struts from the core out to the pods
    pl(cv, [(5, -12), (12, -12), (14, -2), (6, 2)], base=2, panel=False)
    for sx in (-1, 1):
        pod(cv, sx * 10, -14, 3, 3.4, -sx)
        dot(cv, sx * 21, -20, AMBER if sx > 0 else CYAN)
    # the hexagonal core, a lit top plate, grilles down its flanks
    core = [(0, -15), (6, -12), (8, -4), (8, 5), (5, 10), (0, 12)]
    km = P(cv, core + M(core[::-1])[1:]); plate(cv, km, base=3, panel=False)
    pl(cv, [(0, -13), (4, -11), (5, -7), (0, -6)], base=4, panel=False)
    for sx in (-1, 1): grille(cv, min(sx * 5, sx * 8), -4, 3, 8, km, 3)
    # the spear nose, with a fuller down the middle
    sp = P(cv, [(-2.5, 8), (2.5, 8), (3, 16), (1.5, 23), (0, 27), (-1.5, 23), (-3, 16)])
    cv.put(grow(sp) & ~sp, OL); plate(cv, sp, base=3, panel=False)
    line(cv, [(0, 11), (0, 23)], STEEL[1], 1, sp); line(cv, [(1, 11), (1, 21)], STEEL[5], 1, sp)
    trim(cv, [(-3, 13), (3, 13)], sp, 1)
    gem(cv, 0, -2, 3.2)
    hull = cv.solid.copy()
    graft(cv, [(-7, 3, 1.9), (-14, 9, 1.5)], [(-4, 4), (-8, 7), (-12, 10), (-16, 14), (-18, 18)], hull, strand=(-19, 19))
    outline(cv); return cv

# ---------------- needler: a lancer that hovers, then dives stinger first ----------------
def needler(seed=5, part='all'):
    """part: 'all', 'body' (no wings), 'wL' or 'wR' (one wing alone, for the game to fold)"""
    rng = np.random.default_rng(seed); cv = Canvas(64, 68)
    if part != 'body':
        # hooked blade wings: swept back to a point, an axe hook coming forward, a pod with a charging tip
        for sx in ((1, -1) if part == 'all' else (-1,) if part == 'wL' else (1,)):
            w = P(cv, [(sx * 4, -15), (sx * 16, -22), (sx * 28, -29), (sx * 31, -27), (sx * 27, -19), (sx * 21, -13), (sx * 25, -4), (sx * 24, 1), (sx * 16, -6), (sx * 5, -6)])
            plate(cv, w, base=2, panel=False)
            plate(cv, P(cv, [(sx * 5, -14), (sx * 16, -20), (sx * 27, -27), (sx * 26, -24), (sx * 15, -17), (sx * 6, -11)]), base=4, panel=False, bevel=False)
            plate(cv, P(cv, [(sx * 21, -11), (sx * 24, -4), (sx * 23, -2), (sx * 19, -7)]), base=3, panel=False, bevel=False)
            for k in range(3):
                x0 = 9 + k * 4; y0 = -13 - k * 2
                sl = P(cv, [(sx * x0, y0), (sx * (x0 + 3), y0 - 1.5), (sx * (x0 + 3), y0 - 0.5), (sx * x0, y0 + 1)]) & w
                cv.put(sl, DARK); cv.put(shift(sl, 0, 1) & w & ~sl, STEEL[4])
            pm = P(cv, [(sx * 17, -19), (sx * 20, -20), (sx * 20, -10), (sx * 17, -9)]); plate(cv, pm, light=(-1, 0), base=3, panel=False)
            dot(cv, sx * 18.5, -9, CORE[3])
            dot(cv, sx * 30, -27, AMBER if sx > 0 else CYAN)
            trim(cv, [(sx * 7, -9), (sx * 15, -12)], w, 1)
    if part in ('wL', 'wR'): outline(cv); return cv
    for sx in (-1, 1): flame(cv, sx * 4, -27, 2.6, 10, sx)
    for sx in (-1, 1): pod(cv, sx * 4, -26, -14, 2.4, -sx)
    # the hull: a long spindle, a lit spine plate, side slats
    body = P(cv, [(0, -24), (5, -20), (7, -8), (6, 6), (4, 14), (2.5, 20), (0, 22), (-2.5, 20), (-4, 14), (-6, 6), (-7, -8), (-5, -20)])
    plate(cv, body, base=3, panel=False)
    pl(cv, [(0, -20), (3, -17), (3, -10), (0, -9)], base=4, panel=False)
    pl(cv, [(7, -6), (9, -4), (8, 6), (5, 9)], base=2, panel=False)
    ribs(cv, -5, 5, [3, 9, 14], body)
    for sx in (-1, 1): grille(cv, min(sx * 3, sx * 6), -8, 3, 6, body, 3)
    # the stinger, glowing at the tip
    st = P(cv, [(-2.5, 18), (2.5, 18), (2, 26), (1, 31), (0, 34), (-1, 31), (-2, 26)])
    cv.put(grow(st) & ~st, OL); plate(cv, st, light=(-1, 0), base=3, panel=False, bevel=False)
    line(cv, [(0, 20), (0, 28)], STEEL[5], 1, st)
    cv.put(P(cv, [(0, 28), (1.2, 31), (0, 34), (-1.2, 31)]), CORE[3]); dot(cv, 0, 30, CORE[4])
    trim(cv, [(-2.5, 20), (2.5, 20)], st, 1)
    gem(cv, 0, -4, 2.6, 1.3)
    hull = cv.solid.copy()
    graft(cv, [(-5, 5, 1.7), (-6, -12, 1.3)], [(-2, 0), (-3, 5), (-2, 10), (-1, 16), (-1, 19)], hull)
    outline(cv); return cv

# ---------------- bloom: a five-bladed pinwheel of little halberd heads ----------------
def bloom(seed=7, spin=0.0):
    rng = np.random.default_rng(seed); cv = Canvas(48, 48)
    R = lambda pts, a: rot(pts, a + spin)
    for i in range(5):
        a = i * 2 * math.pi / 5
        # the hook trails each blade, so the whole thing reads as turning
        hk = P(cv, R([(1, -5), (6, -8), (9.5, -13), (9.5, -18), (7, -15), (2, -11)], a)); plate(cv, hk, base=2, panel=False)
    for i in range(5):
        a = i * 2 * math.pi / 5
        bl = P(cv, R([(0, -3), (3.8, -8), (3, -16), (0, -22), (-3, -16), (-3.8, -8)], a))
        cv.put(grow(bl) & ~bl & cv.solid, OL); plate(cv, bl, base=3, panel=False)
        line(cv, R([(-0.6, -7), (-0.4, -19)], a), STEEL[5], 1, bl); line(cv, R([(0.8, -8), (0.5, -18)], a), STEEL[1], 1, bl)
        d = R([(0, -12)], a)[0]; dot(cv, d[0], d[1], OL)
        tip = R([(8.4, -16)], a)[0]; dot(cv, tip[0], tip[1], AMBER if i % 2 == 0 else CYAN)
    hub = disc(cv, 0, 0, 6.2); plate(cv, hub, base=2, panel=False)
    for i in range(5):
        a = i * 2 * math.pi / 5 + math.pi / 5 + spin; dot(cv, math.sin(a) * 5, -math.cos(a) * 5, STEEL[5])
    gem(cv, 0, 0, 2.6, 1.0)
    hull = cv.solid.copy()
    graft(cv, [R([(-6, 5)], 0)[0] + (1.7,)], R([(-3, 2), (-7, 6), (-9, 11)], 0), hull)
    outline(cv); return cv

# ---------------- sower: a gunship pod between two armoured shields that open to fire ----------------
def sower(seed=11, open_=0.0, part='all'):
    rng = np.random.default_rng(seed); cv = Canvas(76, 76)
    if part in ('all', 'core'):
        for sx in (-1, 1): flame(cv, sx * 5, -29, 3.2, 12, sx)
        for sx in (-1, 1): pod(cv, sx * 5, -28, -16, 3, -sx)
        # the core: a tall hexagon with a raised top plate, grilles, a spear below
        core = [(0, -22), (8, -17), (10, -4), (10, 8), (6, 17), (0, 20)]
        km = P(cv, core + M(core[::-1])[1:]); plate(cv, km, base=3, panel=False)
        pl(cv, [(0, -20), (6, -16), (7, -11), (0, -10)], base=4, panel=False)
        for sx in (-1, 1): grille(cv, min(sx * 6, sx * 9), 7, 3, 7, km, 3)
        sp = P(cv, [(-3, 16), (3, 16), (3.5, 24), (1.5, 30), (0, 33), (-1.5, 30), (-3.5, 24)])
        cv.put(grow(sp) & ~sp, OL); plate(cv, sp, base=3, panel=False)
        line(cv, [(0, 19), (0, 30)], STEEL[1], 1, sp); line(cv, [(1, 19), (1, 28)], STEEL[5], 1, sp)
        trim(cv, [(-3, 21), (3, 21)], sp, 1)
        # the gem has gone: an eye fills the socket, its rim split by growth
        sock = disc(cv, 0, -1, 7.4, 1.2); cv.put(sock, DARK); cv.put(grow(sock) & ~sock & cv.solid, OL)
        plate(cv, sock & ~shrink(sock, 1), base=1, panel=False, bevel=False)
        eye(cv, 0, -1, 5.6)
    for sx in ((1, -1) if part == 'all' else () if part == 'core' else (-1,) if part == 'plL' else (1,)):
        dx = sx * open_ * 6
        # the shield: a curved armour blade with pointed ends, a raised inner rim, ribs and a trim stripe
        a0, a1 = (-1.2, 1.2) if sx > 0 else (math.pi - 1.2, math.pi + 1.2)
        arc = lambda r, a: (dx + math.cos(a) * r, math.sin(a) * r)
        ang = np.linspace(a0, a1, 20)
        shape = [arc(33, a) for a in ang] + [arc(21, a) for a in ang[::-1]]
        # spiked tips: the ends of the blade run out to points toward the player and away
        sh = P(cv, shape) | P(cv, [arc(21, a1), arc(33, a1), arc(31, a1 + 0.22)]) | P(cv, [arc(21, a0), arc(33, a0), arc(31, a0 - 0.22)])
        plate(cv, sh, base=2, panel=False)
        inner = P(cv, [arc(24, a) for a in ang[1:-1]] + [arc(18, a) for a in ang[-2:0:-1]])
        plate(cv, inner, base=3, panel=False)
        for k in range(6):
            a = a0 + (a1 - a0) * (k + 0.5) / 6
            line(cv, [arc(25, a), arc(32, a)], OL, 1, sh); line(cv, [arc(25, a + 0.03), arc(32, a + 0.03)], STEEL[4], 1, sh)
        trim(cv, [arc(30.5, a) for a in np.linspace(a0 + 0.2, a1 - 0.2, 14)], sh, 1)
        # a small engine pod on the back of each shield, flame up
        px, py = arc(28, -math.pi / 2 + sx * 0.75)
        flame(cv, px, py - 6, 2.4, 8, sx)
        pod(cv, px, py - 5, py + 3, 2.4, -sx)
        for e in (a0 + 0.06, a1 - 0.06):
            q = arc(27, e); dot(cv, q[0], q[1], AMBER if sx > 0 else CYAN)
    hull = cv.solid.copy()
    if part in ('all', 'plL'):
        graft(cv, [(math.cos(a) * 22, math.sin(a) * 22, 2.2) for a in (math.pi - 0.55, math.pi - 0.15, math.pi + 0.35)], None, hull, strand=(-24, 12))
    if part in ('all', 'core'): graft(cv, [(-7, 11, 1.6)], [(-4, -7), (-6, -12), (-5, -17), (-7, -21)], hull)
    outline(cv); return cv


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    os.makedirs(out, exist_ok=True)
    save(drone(), os.path.join(out, 'rg_drone.png')); save(needler(), os.path.join(out, 'rg_needler.png'))
    save(bloom(), os.path.join(out, 'rg_bloom.png')); save(sower(), os.path.join(out, 'rg_sower.png'))
    save(sower(open_=1.0), os.path.join(out, 'rg_sower_open.png'))
    print('ok')
