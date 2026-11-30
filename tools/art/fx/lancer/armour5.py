# GRAFT grafting preview: grafts grow armour onto the jet in three layers (6, 12, 18 plates), and red spikes
# chip plates off. Ship texels: the st_ship sprite at 1 texel per sprite pixel/2 (41x56), centre (20.5, 28).
import sys, math, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
import numpy as np
from PIL import Image
from possessed import Canvas, poly_fn, mirror, shift, grow, shrink, blur, plate, line, dot, disc, lump, mass, outline, hx, FLESH, OL
SHIP = np.array(Image.open(os.path.join(HERE, '..', '..', '..', '..', 'art', 'pixel', 'st_ship.png')).resize((41, 56), Image.NEAREST))
CW, CH = 96, 96
TRIM = None
BEAD = True
POST = None
WHITE = [hx(c) for c in ('#8a96a8', '#c4ccd6', '#e8eef4', '#ffffff', '#ffffff', '#ffffff')]
RAMPS = {
  'steel': [hx(c) for c in ('#14171c', '#2a2f38', '#434b58', '#66707f', '#9ea8b5', '#e2e8ee')],
  'gun': [hx(c) for c in ('#101216', '#22262e', '#363d48', '#535c6a', '#828c9a', '#c4ccd6')],
  'bone': [hx(c) for c in ('#1c1712', '#3e3428', '#6e6048', '#a8977a', '#d8ccae', '#fbf4e2')],
  'jade': [hx(c) for c in ('#0b1814', '#18332a', '#2c5a46', '#4f8a68', '#8ac49a', '#d6f6d8')],
}
GLOW = {'fresh': [hx('#2fbf74'), hx('#8cffbe'), hx('#e6fff0')], 'ripe': [hx('#c86a14'), hx('#ffb347'), hx('#fff0c8')]}
# plates, right side only (mirrored), as (layer, polygon, root) in ship texels; root is where flesh ties it to the hull
R = [
  # layer 1: six plates that thicken the hull itself
  (0, [(0.5, -22), (3.6, -16), (5.2, -6), (2.6, -2.5), (1.0, -10)], (1.2, -9)),
  (0, [(3, -6.5), (9.5, -1.5), (12.5, 4.5), (7, 6.5), (2.8, 1)], (4, 0)),
  (0, [(2.8, 11), (9.5, 12), (11.5, 19.5), (7, 23.5), (2.8, 20)], (4, 15)),
  # layer 2: twelve plates that stretch the wings and tail
  (1, [(3.2, -15.5), (11.5, -11.5), (12.5, -7.5), (4.5, -6.5)], (4, -11)),
  (1, [(8, -1.5), (22.5, 6), (24.5, 10.5), (13, 6.5)], (10, 1)),
  (1, [(11.5, 6), (24.5, 10), (25.5, 14.5), (15, 13.5), (10.5, 10)], (12, 9)),
  (1, [(8, 10.5), (14.5, 11.5), (16.5, 21.5), (11, 24.5), (8, 19)], (9.5, 14)),
  (1, [(11, 19), (18.5, 25), (16.5, 28.5), (10, 24.5)], (11.5, 21)),
  (1, [(0.8, 14), (4.5, 16), (3.5, 27), (0.8, 28.5)], (1.5, 17)),
  # layer 3: eighteen heavy plates that make it a gunship
  (2, [(1.8, -20), (7, -34.5), (8.6, -26), (6, -14.5)], (3, -17)),
  (2, [(4.5, -12.5), (16.5, -9.5), (19.5, -2), (10, 1), (5, -5.5)], (6, -7)),
  (2, [(15, -9.5), (23, -16), (21, -6.5), (18.5, -2.5)], (16, -6)),
  (2, [(17.5, 2.5), (31.5, 7.5), (33.5, 13), (24, 14), (16.5, 9)], (18, 6)),
  (2, [(30, 7), (37.5, 3.5), (34.5, 12), (31.5, 14)], (31, 9)),
  (2, [(15.5, 12.5), (29.5, 13.5), (27.5, 19.5), (17, 18.5)], (16.5, 15)),
  (2, [(13.5, 21.5), (24.5, 30.5), (20, 32.5), (11.5, 26)], (13.5, 23)),
  (2, [(4.5, 22), (9, 23), (10.5, 31.5), (6.5, 34), (4, 28)], (5.5, 24)),
  (2, [(12.5, 8), (22.5, 10), (21.5, 14.5), (12.5, 13)], (13, 10.5)),
]
def plates():
    out = []
    for l, p, r in R:
        out.append((l, p, r)); out.append((l, [(-x, y) for x, y in reversed(p)], (-r[0], r[1])))
    return out
PL = plates()  # 36 plates: [0:6] layer 1, [6:18] layer 2, [18:36] layer 3
def use(Rlist):
    global R, PL
    R = Rlist; PL = plates()
def ship_on(cv, ox=0, oy=0):
    h, w = SHIP.shape[:2]; X0 = int(cv.w / 2 - 20.5 + ox); Y0 = int(cv.h / 2 - 28 + oy)
    sub = cv.px[Y0:Y0 + h, X0:X0 + w]; a = SHIP[..., 3] > 0
    sub[a] = SHIP[a]; cv.solid[Y0:Y0 + h, X0:X0 + w] |= a
def draw(n=36, ramp='bone', state=None, ripe=0.0, zoom=1.0, seed=3, ship=True):
    """n plates grown (in slot order); state maps plate index -> 'crack' or 'gone'"""
    state = state or {}; rng = np.random.default_rng(seed); RP = RAMPS[ramp]
    cv = Canvas(CW, CH, zoom)
    grown = sorted(n) if isinstance(n, (list, set, tuple, frozenset)) else list(range(n)); n = len(grown)
    # flesh roots tie each plate to the hull, swelling as the shell fills
    roots = []
    for i in grown:
        l, p, (rx, ry) = PL[i]; rad = 2.2 + 0.4 * l + 0.6 * n / 36
        roots.append((rx, ry, rad))
        cx = sum(x for x, _ in p) / len(p); cy = sum(y for _, y in p) / len(p)
        roots.append(((rx + cx) / 2, (ry + cy) / 2, rad * 0.8))
    if roots: mass(cv, roots)
    def one(i, front):
        l, p, r = PL[i]; st = state.get(i)
        m = cv.cover(poly_fn(p))
        cx = sum(x for x, _ in p) / len(p); cy = sum(y for _, y in p) / len(p)
        far = max(p, key=lambda q: (q[0] - r[0]) ** 2 + (q[1] - r[1]) ** 2)
        ax, ay = far[0] - r[0], far[1] - r[1]; AL = math.hypot(ax, ay); ax, ay = ax / AL, ay / AL
        proj = ((cv.x - r[0]) * ax + (cv.y - r[1]) * ay) / AL
        if st == 'gone': return
        cv.put(grow(m) & ~m, OL)
        HOT = [hx(c) for c in ('#2a0608', '#6e1018', '#b82830', '#f0605a', '#ffb0a0', '#fff2ea')]
        plate(cv, m, base=2 + (l == 2), ramp=HOT if st == 'crack' else WHITE if st == 'flash' else RP, seam=False, panel=False, rivets=False)
        # a ridge down the long axis, and growth lines
        cx = sum(x for x, _ in p) / len(p); cy = sum(y for _, y in p) / len(p)
        far = max(p, key=lambda q: (q[0] - r[0]) ** 2 + (q[1] - r[1]) ** 2)
        if TRIM is not None:
            edge = m & ~shrink(m) & (((cv.x - r[0]) * ax + (cv.y - r[1]) * ay) / AL > 0.55)
            cv.put(shrink(grow(edge) & m) & ~shrink(m, 2) & (((cv.x - r[0]) * ax + (cv.y - r[1]) * ay) / AL > 0.6) & ~edge, TRIM)
        line(cv, [(r[0] * 0.6 + cx * 0.4, r[1] * 0.6 + cy * 0.4), (far[0] * 0.8 + cx * 0.2, far[1] * 0.8 + cy * 0.2)], RP[1], 1, shrink(m))
        # the graft's light: a bead that glows in the seam, green while fresh, amber when ripe
        G = GLOW['ripe' if ripe > 0.5 else 'fresh']
        bx, by = r[0] * 0.75 + cx * 0.25, r[1] * 0.75 + cy * 0.25
        b = cv.cover(lambda X, Y: (X - bx) ** 2 + (Y - by) ** 2 <= 0.7) & shrink(m)
        if BEAD: cv.put(grow(b) & shrink(m), G[0]); cv.put(b, G[1])
        if st == 'crack':
            hx_, hy_ = r[0] + ax * AL * 0.62, r[1] + ay * AL * 0.62
            for k in range(5):
                q = rng.uniform(0, 2 * math.pi); L = rng.uniform(2.5, 5)
                line(cv, [(hx_, hy_), (hx_ + math.cos(q) * L * 0.5 + rng.uniform(-1, 1), hy_ + math.sin(q) * L * 0.5 + rng.uniform(-1, 1)), (hx_ + math.cos(q) * L, hy_ + math.sin(q) * L)], OL, 1, shrink(m))
            chip = m & (proj > 0.84)
            cv.px[chip] = 0; cv.solid &= ~chip
            cv.put(m & (proj > 0.78) & ~chip, FLESH[3])
            dot(cv, hx_, hy_, hx('#ffffff')); dot(cv, hx_ + 1, hy_, hx('#ffd0d4')); dot(cv, hx_, hy_ + 1, hx('#ffd0d4'))
    order = [i for i in grown if PL[i][0] == 2] + [i for i in grown if PL[i][0] == 1]
    lifted = [i for i in grown if state.get(i) == 'crack']
    for i in order:
        if i not in lifted: one(i, False)
    if ship: ship_on(cv)
    for i in [i for i in grown if PL[i][0] == 0]:
        if i not in lifted: one(i, True)
    # a struck plate lifts off the shell before it goes, so it draws over its neighbours
    for i in lifted: one(i, True)
    if POST is not None: POST(cv, grown, state, ripe)
    # where a plate tore away: a raw socket of flesh at its root, still bleeding light
    for i in grown:
        if state.get(i) != 'gone': continue
        l, p, rr = PL[i]; cx = sum(x for x, _ in p) / len(p); cy = sum(y for _, y in p) / len(p)
        ux, uy = cx - rr[0], cy - rr[1]; d = math.hypot(ux, uy) or 1; ux, uy = ux / d, uy / d
        X, Y = int(math.floor(rr[0] + cv.w / 2)), int(math.floor(rr[1] + cv.h / 2))
        if not cv.solid[Y, X]: continue  # nothing left to hold it: the socket went with its neighbour
        mass(cv, [(rr[0], rr[1], 2.2 + 0.3 * l), (rr[0] + ux * 2, rr[1] + uy * 2, 1.7 + 0.2 * l)])
        dot(cv, rr[0] + ux * 1.5, rr[1] + uy * 1.5, hx('#ff4a5e')); dot(cv, rr[0] + ux * 2.5, rr[1] + uy * 2.5, hx('#ff8a96'))
    outline(cv)
    return cv
def flakes(seed=5, ramp='bone'):
    """shards of chitin that fly off a struck plate: 6 frames of 3 tumbling flakes"""
    RP = RAMPS[ramp]; frames = []
    shapes = [[(-2, -1), (2, -1.5), (1, 1.5)], [(-1.5, -1.5), (1.5, -0.5), (0, 2)], [(-1, -1), (1.2, 0), (-0.5, 1)]]
    for f in range(6):
        cv = Canvas(12, 12)
        for k, s in enumerate(shapes):
            a = f * 0.9 + k * 2.1; c, sn = math.cos(a), math.sin(a)
            p = [(x * c - y * sn, x * sn + y * c) for x, y in s]
            m = cv.cover(poly_fn(p)); cv.put(m, RP[3]); cv.put(m & ~shift(m, 1, 1), RP[5]); cv.put(m & ~shift(m, -1, -1), RP[1])
            frames.append(None)
            break
        outline(cv); frames[-1] = cv
    return frames
def png(cv, k):
    return Image.fromarray(cv.px, 'RGBA').resize((cv.w * k, cv.h * k), Image.NEAREST)

def shatter(i, frames=5, ramp='bone', seed=9):
    """one plate breaking into shards that fly outward and tumble; returns canvases of the same size as draw()"""
    rng = np.random.default_rng(seed); RP = RAMPS[ramp]; out = []
    l, p, r = PL[i]; base = Canvas(CW, CH); m = base.cover(poly_fn(p))
    ys, xs = np.nonzero(m); pick = rng.choice(len(ys), 4, replace=False)
    pts = [(base.x[ys[j], xs[j]], base.y[ys[j], xs[j]]) for j in pick]
    near = np.stack([(base.x - x) ** 2 + (base.y - y) ** 2 for x, y in pts]).argmin(0)
    cx, cy = base.x[m].mean(), base.y[m].mean()
    for f in range(frames):
        cv = Canvas(CW, CH); u = f / max(1, frames - 1)
        for k, (x, y) in enumerate(pts):
            sh = m & (near == k)
            dx, dy = x - cx + rng.normal(0, 0.3), y - cy + rng.normal(0, 0.3); d = math.hypot(dx, dy) or 1
            spd = 4 + k * 1.6; ox, oy = int(round(dx / d * spd * u * 3)), int(round(dy / d * spd * u * 3 + 6 * u * u))
            s2 = shift(sh, ox, oy)
            cv.put(grow(s2) & ~s2, OL)
            HOT = [hx(c) for c in ('#2a0608', '#6e1018', '#b82830', '#f0605a', '#ffb0a0', '#fff2ea')]
            tone = HOT if u < 0.3 else RP if u < 0.7 else RP[:1] + RP[:5]
            plate(cv, s2, base=3 if u < 0.6 else 2, ramp=tone, seam=False, panel=False, rivets=False, bevel=s2.sum() > 4)
        if f == 0:
            hx_, hy_ = cx, cy
            for q in range(6):
                a = q * math.pi / 3; line(cv, [(hx_, hy_), (hx_ + math.cos(a) * 3, hy_ + math.sin(a) * 3)], hx('#ffd0d4'), 1)
            dot(cv, hx_, hy_, hx('#ffffff'))
        out.append(cv)
    return out
