# GRAFT v19 sprites: steel plating with red graft veins, after the aesthetic bible.
# Each sprite is drawn in design units and rendered at k pixels per unit; the game draws art at 2 pixels per game unit,
# so a sprite's game size is its pixel size / 2. Writes PNGs and updates art/pixel/manifest.json.
#   python3 tools/art/steel/v19.py
import json, math, os, sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from steellib import Spr, RAMPS, hx, ell, bez, blade, sector, xf, cen
F = RAMPS['flesh']; C = RAMPS['cyan']; G = RAMPS['gun']
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel')
MAN = {}

SC = 1.0   # render scale: the game draws these sprites under the same scale, so the manifest stays in unscaled units
class K(Spr):
    """A sprite drawn in design units and rendered at k * SC pixels per unit."""
    def __init__(s, w, h, k):
        k = k * SC; s.sc = SC
        s.k, s.dw, s.dh = k, w, h
        super().__init__(int(math.ceil(w * k - 1e-6)), int(math.ceil(h * k - 1e-6)))
    def p(s, poly, ramp, lv, rim=True):
        return Spr.p(s, [(x * s.k, y * s.k) for x, y in poly], ramp, lv, rim)
    def sym(s, poly, ramp, lv, cx=None, rim=True, dl=-1):
        cx = s.dw / 2 if cx is None else cx
        s.p(poly, ramp, lv, rim); s.p([(2 * cx - x, y) for x, y in poly], ramp, max(0, lv + dl), rim)
    def line(s, pts, col, glow=None, mirror=False):
        s.lines.append(([(x * s.k, y * s.k) for x, y in pts], col, glow))
        if mirror: s.lines.append(([((s.dw - x) * s.k, y * s.k) for x, y in pts], col, glow))
    def dot(s, x, y, col, glow=None, r=0, mirror=False):
        s.dots.append((x * s.k, y * s.k, col, glow, r * s.k))
        if mirror: s.dots.append(((s.dw - x) * s.k, y * s.k, col, glow, r * s.k))

def export(name, s, ax, ay, pad=4, glow=True, blur=2.2, gscale=1.0):
    """Render s, pad it, write name.png (+ name_glow.png) and record its game size and anchor (design ax, ay)."""
    im, gl = s.render()
    W, H = im.size[0] + pad * 2, im.size[1] + pad * 2
    base = Image.new('RGBA', (W, H), (0, 0, 0, 0)); base.alpha_composite(im, (pad, pad))
    base.save(os.path.join(OUT, name + '.png'))
    sc = getattr(s, 'sc', 1.0)
    wu, hu = W / (2 * sc), H / (2 * sc)
    axu, ayu = (ax * s.k + pad) / (2 * sc), (ay * s.k + pad) / (2 * sc)
    d = {'w': wu, 'h': hu, 'px': round(axu - wu / 2, 3), 'py': round(ayu - hu / 2, 3)}
    MAN[name] = d
    if glow and np.array(gl)[..., 3].any():
        g = Image.new('RGBA', (W, H), (0, 0, 0, 0)); g.alpha_composite(gl, (pad, pad))
        g = g.filter(ImageFilter.GaussianBlur(blur))
        a = np.array(g).astype(np.float32); a[..., 3] = np.minimum(255, a[..., 3] * 2.2 * gscale)
        Image.fromarray(a.astype(np.uint8)).save(os.path.join(OUT, name + '_glow.png'))
        MAN[name + '_glow'] = dict(d)
    return d

# ---------------- player ----------------
KP = 1.6   # 40 x 56 design units -> 32 x 45 game units
HX, HY = 20, 31.4   # the heart, which is also the hitbox core
def ship():
    s = K(40, 56, KP); cx = 20
    s.p(ell(20, 34, 6, 13), 'flesh', 2, rim=False)                                         # tissue under the plating
    s.sym([(15, 39), (5.5, 50), (6, 52.5), (10, 51), (15.5, 47)], 'steel', 4)              # rear swept fins
    s.sym([(14.2, 41), (8.6, 48.2), (10.4, 49), (14.6, 45)], 'steel', 6)
    s.sym([(14.5, 24), (2.5, 39), (2, 42), (7.5, 42), (14.5, 36)], 'steel', 5)             # main swept wings
    s.sym([(13.6, 27.5), (5.5, 38.5), (8, 39.8), (13.6, 33.5)], 'steel', 7)                # wing inset plate
    s.sym([(14.2, 37), (9, 41.6), (11.5, 41.8), (14.4, 39.5)], 'steel', 3)                 # trailing flap
    s.sym(ell(17, 49, 2.3, 5), 'steel', 4)                                                 # engine pods
    s.sym([(15, 47), (17, 45.8), (19, 47), (17, 46.6)], 'steel', 7)
    s.sym(bez((18.4, 19), (14.2, 24), (14.2, 33), 8) + [(14.6, 44), (17.2, 47.5), (20, 47.5), (20, 19)], 'steel', 6)   # body
    s.sym([(20, 16.5), (15.6, 23), (16.2, 25), (20, 20.6)], 'steel', 8)                    # collar chevron
    s.sym([(20, 0), (20, 21), (18.4, 21), (18.9, 7)], 'steel', 7)                          # needle nose
    s.p([(19.4, 6.5), (20.6, 6.5), (20.9, 17.5), (19.1, 17.5)], 'cyan', 3)                 # cockpit strip
    for y in (40.5, 43.8):                                                                  # vertebrae down the back
        s.sym([(20, y), (17.5, y - 2.2), (17.8, y - 0.6), (20, y + 1.6)], 'steel', 8)
    sec = sector(4.8, 6.4, math.pi * 0.52, math.pi * 1.48, 10, 0.18)
    s.sym([(cx + x, HY + y * 1.2) for x, y in sec], 'steel', 7)                             # ribcage frame
    s.p(ell(HX, HY, 4.8, 5.9), 'flesh', 0, rim=False)                                      # the open heart chamber
    for y in (25.4, 37.0):                                                                  # ribs at the chamber's ends
        s.sym(bez((15.6, y), (17.4, y - 0.7), (18.6, y + 0.4), 4) + [(18.6, y + 1.2), (15.6, y + 1.0)], 'steel', 8, rim=False)
    s.line([(19.6, 8), (19.6, 15)], C[5], None)                                            # cockpit glint
    s.line([(14, 24.8), (3.2, 38.6)], F[5], F[4], mirror=True)                             # glowing graft edge strips
    s.line([(14.6, 39.4), (6.2, 50)], F[5], F[4], mirror=True)
    s.line(bez((15.4, 31), (14.8, 30.2), (13.8, 29.4), 3), F[4], F[3], mirror=True)        # veins out of the chamber
    for x in (16, 17, 18): s.dot(x, 54, C[4], C[2], 0, mirror=True)                        # engine glow
    s.dot(2.6, 41.2, C[5], C[4], 0, mirror=True)                                           # wingtip lights
    return s
def heart(p=1.0):
    s = K(10, 11, KP); x, y = 5, 5.5
    s.p(ell(x, y + 0.3, 3.4 * p, 4.1 * p), 'flesh', 4)
    s.p(ell(x - 1.0, y - 1.2, 1.3 * p, 1.5 * p), 'flesh', 5, rim=False)
    s.p([(x + 1.2, y - 3.6), (x + 2.4, y - 4.8), (x + 2.8, y - 4.2), (x + 2.0, y - 3.0)], 'flesh', 3)   # a stub of vessel
    s.line([(x - 0.6, y + 1.2), (x + 1.4, y + 2.4)], F[3], None)                          # a groove
    s.glows.append(1)
    return s

# ---------------- enemies (k = 2: one design unit is one game unit) ----------------
def drone():
    s = K(36, 36, 2)
    s.p(ell(18, 15, 5, 11), 'flesh', 2, rim=False)
    s.sym(blade((15, 8), (16, 19), (0.5, 0.5), (6, 3), (7, 15)), 'steel', 4)
    s.sym(blade((15, 13), (16, 24), (4.5, 12.5), (9, 11), (10, 22)), 'steel', 6)
    s.sym(blade((15.5, 19), (16.5, 28), (9, 25), (12, 20), (13, 28)), 'steel', 7)
    s.sym(bez((18, 0), (14.5, 7), (15, 17), 8) + bez((15, 17), (15.6, 27), (18, 35), 8)[1:], 'steel', 6)
    for k, y in enumerate((8, 13, 25, 30)):
        s.sym([(18, y), (15.6, y - 3.6), (16, y - 2), (18, y + 1.4)], 'steel', 8 if k < 2 else 7)
    s.p(ell(18, 19.5, 2.4, 2.8), 'flesh', 4)
    s.line(bez((16, 18), (11, 14), (5, 5), 6), F[4], F[3], mirror=True)
    s.dot(18, 19, F[6], F[5], 1)
    s.dot(1.5, 1.5, F[5], F[4], 0, mirror=True)
    return s
def sower_core():
    s = K(48, 48, 2); c = 24
    s.p(ell(c, c, 7, 17), 'flesh', 1, rim=False)
    s.p(ell(c, c, 5.5, 7), 'flesh', 3)
    for k in range(3):
        y = 1 + k * 3.2
        s.sym([(c, y), (c - 4 + k * 0.6, y + 2), (c - 3 + k * 0.6, y + 3.6), (c, y + 2.2)], 'steel', 8 - k)
        y2 = 46 - k * 3.2
        s.sym([(c, y2), (c - 4 + k * 0.6, y2 - 2), (c - 3 + k * 0.6, y2 - 3.6), (c, y2 - 2.2)], 'steel', 6 - k)
    s.line([(c, 9), (c, 16)], F[5], F[4]); s.line([(c, 32), (c, 39)], F[5], F[4])
    s.dot(c, c, hx('#ffe48a'), hx('#ffb347'), 2)
    return s
def sower_plates(side):
    s = K(48, 48, 2); c = 24
    for (a0, a1, lv) in ((0.55, 0.88, 5), (0.84, 1.16, 6), (1.12, 1.45, 5)):
        if side > 0: a0, a1 = 1 - a1, 1 - a0
        sec = sector(12, 22, math.pi * a0, math.pi * a1, 10, 0.12)
        s.p([(c + x, c + y) for x, y in sec], 'steel', lv - (1 if side > 0 else 0))
        ins = sector(14.5, 19, math.pi * (a0 + 0.04), math.pi * (a1 - 0.04), 8, 0.2)
        s.p([(c + x, c + y) for x, y in ins], 'steel', lv + 2 - (1 if side > 0 else 0))
    sd = -1 if side < 0 else 1
    s.line(bez((c + sd * 12, c), (c + sd * 16, c - 6), (c + sd * 21, c - 9), 6), F[5], F[4])
    s.line(bez((c + sd * 12, c + 3), (c + sd * 16, c + 7), (c + sd * 20, c + 11), 6), F[4], F[3])
    return s
NB = (12, 18)   # needler body anchor: its heart
def needler_body():
    s = K(24, 40, 2); c = 12
    s.p(ell(c, 20, 4, 12), 'flesh', 1, rim=False)
    s.sym([(c, 1), (9.2, 6), (8.4, 15), (9.4, 28), (c, 40)], 'steel', 6)                   # the dart
    s.sym([(c, 3), (10.2, 6.5), (10, 11), (c, 10)], 'steel', 8)                            # tail cap
    s.sym([(9.6, 6), (4, 0.5), (5, 3.5), (9, 10)], 'steel', 4)                             # tail fins
    for k, y in enumerate((26, 29.5, 33)):                                                 # stacked nose plates, pointing down
        s.sym([(c, y + 3.4), (9.5 + k * 0.5, y), (10 + k * 0.5, y - 1), (c, y + 1.6)], 'steel', 8 - k)
    s.p(ell(c, NB[1], 2.6, 3.6), 'flesh', 0, rim=False)
    s.p(ell(c, NB[1] + 0.3, 1.8, 2.5), 'flesh', 4)
    s.line([(c, 23), (c, 37)], F[5], F[4])
    s.dot(c, 39, F[6], F[5], 0)
    return s
def needler_wing(side):
    # one swept blade per side; the root sits beside the heart
    s = K(24, 40, 2); c = 12
    pts = blade((9.6, 15), (9.8, 22), (0.6, 6), (5, 9), (5.5, 17))
    if side > 0: pts = [(24 - x, y) for x, y in pts]
    s.p(pts, 'steel', 5 if side < 0 else 4)
    ins = blade((9.4, 16.5), (9.6, 20), (3.5, 10), (6, 12), (6.5, 17))
    if side > 0: ins = [(24 - x, y) for x, y in ins]
    s.p(ins, 'steel', 7 if side < 0 else 6)
    e = bez((9.4, 15.6), (5, 9.6), (1.2, 6.6), 5)
    if side > 0: e = [(24 - x, y) for x, y in e]
    s.line(e, F[5], F[4])
    return s
def bloom(a0=0.0):
    s = K(26, 26, 2); c = 13
    for i in range(5):
        a = -math.pi / 2 + i * 2 * math.pi / 5 + a0
        b = blade((0, -2.6), (2.6, 0), (11.5, -6.5), (5, -5.5), (9, -1.5), 8)
        s.p(xf(b, a, c, c), 'steel', 5 + (i % 2))
        ins = blade((1.5, -2.4), (3, -1), (9, -5.4), (5, -4.2), (7.4, -2.2), 6)
        s.p(xf(ins, a, c, c), 'steel', 7 + (i % 2))
        tip = xf([(11.2, -6.4)], a, c, c)[0]; s.dot(tip[0], tip[1], F[5], F[4], 0)
    s.p(ell(c, c, 4.2, 4.2), 'gun', 3)
    s.p(ell(c, c, 2.8, 2.8), 'flesh', 4)
    s.dot(c - 0.8, c - 0.8, F[6], F[5], 0.6)
    return s
def husk(ring=0.0):
    s = K(48, 48, 2); c = 24
    s.p(ell(c, c, 23, 23), 'gun', 1, rim=False)
    for i in range(8):
        a0 = i * math.pi / 4 + 0.06; a1 = (i + 1) * math.pi / 4 - 0.06
        sec = sector(15.5, 23, a0, a1, 8, 0.15)
        s.p([(c + x, c + y) for x, y in sec], 'steel', 4 + (i % 2))
        ins = sector(17.5, 21, a0 + 0.08, a1 - 0.08, 6, 0.2)
        s.p([(c + x, c + y) for x, y in ins], 'steel', 6 + (i % 2))
    for i in range(6):   # the inner gun ring; ring turns it (v34 animation frames)
        a0 = i * math.pi / 3 + 0.1 + ring; a1 = (i + 1) * math.pi / 3 - 0.1 + ring
        sec = sector(9.5, 14.5, a0, a1, 6, 0.2)
        s.p([(c + x, c + y) for x, y in sec], 'gun', 4)
    s.p(ell(c, c, 8.8, 8.8), 'flesh', 1, rim=False)
    for i in range(8):
        a = i * math.pi / 4 + math.pi / 8
        s.line([(c + 9.6 * math.cos(a), c + 9.6 * math.sin(a)), (c + 15 * math.cos(a), c + 15 * math.sin(a))], F[4], F[3])
    return s
def husk_gun():
    # twin barrels around the eye, pointing down (+y) at rotation 0
    s = K(24, 34, 2); c = 12
    s.p(sector(8.5, 11.2, math.pi * 0.08, math.pi * 0.92, 10, 0.12) and [(c + x, 12 + y) for x, y in sector(8.5, 11.2, math.pi * 0.08, math.pi * 0.92, 10, 0.12)], 'steel', 6)
    for sd in (-1, 1):
        s.p([(c + sd * 3.6 - 1.6, 18), (c + sd * 3.6 + 1.6, 18), (c + sd * 3.6 + 1.1, 33), (c + sd * 3.6 - 1.1, 33)], 'gun', 4 if sd < 0 else 3)
        s.p([(c + sd * 3.6 - 0.6, 19), (c + sd * 3.6 + 0.4, 19), (c + sd * 3.6 + 0.2, 32), (c + sd * 3.6 - 0.4, 32)], 'gun', 5, rim=False)
        s.dot(c + sd * 3.6, 32.5, F[5], F[4], 0)
    return s
def gate_blade():
    # 22 x 54: the root at the top sits near the gate's core, the tip at the bottom is the outer edge
    s = K(22, 54, 2)
    s.p(blade((6, 1), (16, 2), (10, 53), (1, 22), (19, 30), 12), 'steel', 5)
    s.p(blade((8, 6), (14, 6), (10.5, 44), (5, 22), (15.5, 28), 10), 'steel', 7)
    s.p([(8, 1.5), (14, 2), (13, 6.5), (9, 6.5)], 'gun', 3)
    s.line(bez((6.4, 3), (1.6, 22), (9.8, 51), 10), F[5], F[4])
    s.dot(11, 4, F[5], F[4], 0.6)
    return s
def gate_petal():
    s = K(16, 30, 2)
    s.p(blade((4, 1), (12, 1), (8, 29), (0.5, 13), (15.5, 15), 10), 'steel', 4)
    s.p(blade((6, 3), (10, 3), (8, 22), (4, 12), (12, 13), 8), 'flesh', 2)
    s.line([(8, 5), (8, 20)], F[5], F[4])
    return s
def gate_core():
    s = K(42, 42, 2); c = 21
    for i in range(8):
        a0 = i * math.pi / 4 + 0.07; a1 = (i + 1) * math.pi / 4 - 0.07
        s.p([(c + x, c + y) for x, y in sector(12, 20, a0, a1, 8, 0.18)], 'steel', 5 + (i % 2))
        s.p([(c + x, c + y) for x, y in sector(14, 18, a0 + 0.08, a1 - 0.08, 6, 0.2)], 'steel', 7 + (i % 2))
    s.p(ell(c, c, 11.4, 11.4), 'flesh', 1, rim=False)
    s.p(ell(c, c + 0.5, 7.5, 8.5), 'flesh', 4)
    s.p(ell(c - 2.4, c - 2.8, 2.8, 3.1), 'flesh', 5, rim=False)
    s.dot(c, c, F[6], F[5], 2)
    return s
def node(cyan):
    s = K(17, 25, 2); c = 8.5
    col = C if cyan else [hx(x) for x in ['#3a1d06', '#6b3a0c', '#a85a12', '#e08a24', '#ffb347', '#fff1d6']]
    s.sym([(c, 0.5), (3, 8), (2.5, 15), (c, 24.5)], 'steel', 5)
    s.sym([(c, 3.5), (5, 9), (5, 14), (c, 20)], 'gun', 3)
    s.p(ell(c, 12, 2.6, 4.2), 'cyan' if cyan else 'flesh', 3 if cyan else 2)
    s.line([(c, 8.5), (c, 15.5)], col[5], col[4])
    s.dot(c, 12, col[5], col[4], 1)
    return s
# --- the Lattice Warden: separate parts that the game rearranges between phases ---
SPAN = math.pi / 4 - 0.1
def seg_poly(r0, r1, span, a): return sector(r0, r1, a - span / 2, a + span / 2, 10, 0.2)
def centred(poly, w, h):
    c0 = cen(poly); return [(x - c0[0] + w / 2, y - c0[1] + h / 2) for x, y in poly]
def armour(s, poly, lv):
    s.p(poly, 'steel', lv)
    c0 = cen(poly); s.p([(c0[0] + (x - c0[0]) * 0.62, c0[1] + (y - c0[1]) * 0.62) for x, y in poly], 'steel', lv + 2)
def w_seg(lv):
    # an inner armour segment, pointing outward along -y
    w, h = 26, 24; s = K(w, h, 2)
    poly = centred(seg_poly(10, 30, SPAN, -math.pi / 2), w, h); armour(s, poly, lv)
    top = min(y for x, y in poly); bot = max(y for x, y in poly)
    s.line([(w / 2, bot - 1.5), (w / 2, top + 2.5)], F[5], F[4])
    return s
def w_outer():
    w, h = 30, 16; s = K(w, h, 2)
    poly = centred(seg_poly(32, 44, math.pi / 5, -math.pi / 2), w, h); armour(s, poly, 5)
    s.dot(w / 2, h / 2 + 2, F[5], F[4], 0.8)
    return s
def w_turret():
    # 24 x 32, pivot at (12, 12), twin barrels pointing down (+y) at rotation 0
    s = K(24, 32, 2); x, y = 12, 12
    s.p(ell(x, y, 9, 9), 'gun', 2)
    for k in range(4):
        s.p([(x + px, y + py) for px, py in sector(6, 9, k * math.pi / 2 + 0.2, (k + 1) * math.pi / 2 - 0.2, 5, 0.1)], 'steel', 6)
    s.p(ell(x, y, 4, 4), 'steel', 8)
    for sd in (-1, 1):
        s.p([(x + sd * 2.4 - 1.3, y), (x + sd * 2.4 + 1.3, y), (x + sd * 2.4 + 0.6, y + 19), (x + sd * 2.4 - 0.6, y + 19)], 'gun', 4, rim=False)
        s.dot(x + sd * 2.4, y + 19, F[5], F[4], 0)
    s.dot(x, y, F[5], F[4], 1)
    return s
def w_heart(kind):
    # 'closed' (phase 1), 'seal' (phase 2: plated shut while the nodes live), 'open' (phase 3)
    s = K(30, 30, 2); x, y = 15, 15
    r = 7 if kind == 'closed' else 9.5
    s.p(ell(x, y, r * 1.3, r * 1.42), 'flesh', 1, rim=False)
    s.p(ell(x, y + 0.5, r, r * 1.15), 'flesh', 4)
    s.p(ell(x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.45), 'flesh', 5, rim=False)
    if kind == 'seal':
        for k in range(4):
            a0 = k * math.pi / 2 + math.pi / 4 + 0.12; a1 = a0 + math.pi / 2 - 0.24
            pts = [(x, y)] + [(x + 12.6 * math.cos(a0 + (a1 - a0) * i / 8), y + 13.4 * math.sin(a0 + (a1 - a0) * i / 8)) for i in range(9)]
            s.p(pts, 'steel', 5 + (k % 2))
            s.p([(x + (px - x) * 0.6, y + (py - y) * 0.6) for px, py in pts], 'steel', 7 + (k % 2))
        s.dot(x, y, F[5], F[4], 1)
    else:
        s.dot(x, y, F[6], F[5], 2 if kind == 'open' else 1)
    return s

# ---------------- v20: background ships, wrecks and the plates that fly off a kill ----------------
def bg_cruiser():
    # a long warship far below, nose down, plated in rows, its spine lit by red veins
    s = K(54, 116, 2); c = 27
    s.p(ell(c, 60, 9, 40), 'flesh', 1, rim=False)
    s.sym([(c, 116), (c - 5, 96), (c - 9, 60), (c - 8, 22), (c - 4, 6), (c, 4)], 'gun', 4)        # keel
    for k in range(5):                                                                           # rows of side armour, layered
        y = 18 + k * 17
        s.sym(blade((c - 7, y), (c - 7.5, y + 14), (c - 25 + k * 2.2, y - 4 + k * 1.5), (c - 18, y - 2), (c - 16, y + 12), 8), 'steel', 3 + (k % 2))
        s.sym(blade((c - 7.5, y + 3), (c - 8, y + 11), (c - 19 + k * 2, y + 1 + k), (c - 14, y + 2), (c - 13, y + 10), 6), 'steel', 5 + (k % 2))
    s.sym(ell(c - 6, 8, 3, 6), 'gun', 3)                                                         # engine pods at the stern
    for k in range(4):                                                                           # spine plates
        y = 26 + k * 18
        s.sym([(c, y), (c - 4, y + 4), (c - 3.5, y + 12), (c, y + 15)], 'steel', 4)
    s.line([(c, 16), (c, 108)], F[4], F[3])
    for y in (30, 48, 66, 84, 100): s.dot(c, y, F[5], F[4], 0.8)
    s.dot(c - 6, 2, C[3], C[2], 0, mirror=True)
    return s
def bg_wreck():
    s = K(18, 16, 2)
    s.p([(2, 5), (9, 1), (16, 4), (13, 9), (15, 14), (8, 12), (4, 15), (5, 9)], 'steel', 3)
    s.p([(5, 6), (9, 3.5), (13, 5.5), (10, 9)], 'steel', 5)
    s.p([(8, 9), (12, 10), (11, 13), (7, 12)], 'gun', 2)
    s.line([(4, 7), (12, 11)], F[4], None)
    return s
PLATES = [
    lambda: [(0, 0), (9, 2), (7, 6), (1, 5)],
    lambda: blade((0, 1), (2, 6), (10, 3), (5, 0), (6, 6), 6),
    lambda: [(0, 3), (6, 0), (8, 5), (3, 8)],
    lambda: sector(5, 9, -0.7, 0.7, 6, 0.2),
    lambda: [(0, 0), (7, 1), (3, 4)],
]
def plate(i):
    pts = PLATES[i](); x0 = min(x for x, y in pts); y0 = min(y for x, y in pts)
    pts = [(x - x0 + 1, y - y0 + 1) for x, y in pts]
    w = max(x for x, y in pts) + 1; h = max(y for x, y in pts) + 1
    s = K(w, h, 2); s.p(pts, 'steel', 4 + i % 3)
    if i in (1, 3): s.line([pts[0], pts[len(pts) // 2]], F[5], None)
    return s, w / 2, h / 2

# ---------------- v22: organic boss parts (boss22.py) ----------------
import boss22
def gate_blade(): return boss22.gate_blade(K, F)
def gate_petal(): return boss22.gate_petal(K, F)
def gate_core(): return boss22.gate_core(K, F, G)
def w_seg(lv): return boss22.w_seg(K, F, lv)
def w_outer(): return boss22.w_outer(K, F)
def w_turret(): return boss22.w_turret(K, F, G)
def w_heart(kind): return boss22.w_heart(K, F, kind)

import stage2
BLOOM_FR, HUSK_FR = 15, 8   # the game's BLOOM_FR and HUSK_FR must match
PS, ES, BS = 1.15, 1.3, 1.15   # player, enemy and extra boss scale; the game's SHIP_S, ENEMY_S and BOSS_S must match
def main():
    global SC
    os.makedirs(OUT, exist_ok=True)
    SC = PS
    export('st_ship', ship(), HX, HY, blur=2.0)
    export('st_heart', heart(), 5, 5.8, glow=False)
    # the heart's own glow: its silhouette, blurred
    h = heart(); im, _ = h.render(); a = np.array(im)
    g = np.zeros_like(a); g[a[..., 3] > 0] = list(F[5]) + [255]
    pad = 6; gim = Image.new('RGBA', (im.size[0] + pad * 2, im.size[1] + pad * 2), (0, 0, 0, 0)); gim.alpha_composite(Image.fromarray(g), (pad, pad))
    gim = gim.filter(ImageFilter.GaussianBlur(2.6)); gim.save(os.path.join(OUT, 'st_heart_glow.png'))
    W, H = gim.size; MAN['st_heart_glow'] = {'w': W / (2 * PS), 'h': H / (2 * PS), 'px': round((5 * KP * PS + pad) / (2 * PS) - W / (4 * PS), 3), 'py': round((5.8 * KP * PS + pad) / (2 * PS) - H / (4 * PS), 3)}
    SC = ES
    export('st_drone', drone(), 18, 19.5)
    export('st_sower_core', sower_core(), 24, 24)
    export('st_sower_plL', sower_plates(-1), 24, 24)
    export('st_sower_plR', sower_plates(1), 24, 24)
    export('st_needler', needler_body(), *NB)
    export('st_needler_wL', needler_wing(-1), 9.6, 18.5)
    export('st_needler_wR', needler_wing(1), 14.4, 18.5)
    export('st_bloom', bloom(), 13, 13)
    export('st_husk', husk(), 24, 24)
    # v34: drawn frames instead of rotating a bitmap. The bloom spins: 15 frames across its 72-degree symmetry.
    # The husk's inner gun ring turns: 8 frames across its 60-degree symmetry. Glows stay on the base sprites.
    for i in range(BLOOM_FR): export('st_bloom_r%d' % i, bloom(i * 2 * math.pi / 5 / BLOOM_FR), 13, 13, glow=False)
    for i in range(HUSK_FR): export('st_husk_f%d' % i, husk(i * math.pi / 3 / HUSK_FR), 24, 24, glow=False)
    export('st_husk_gun', husk_gun(), 12, 12)
    SC = ES * BS
    export('st_gate_blade', gate_blade(), 11, 27)
    export('st_gate_petal', gate_petal(), 8, 15)
    export('st_gate_core', gate_core(), 21, 21)
    export('st_w_seg', w_seg(4), 13, 12)
    export('st_w_seg2', w_seg(5), 13, 12)
    export('st_w_outer', w_outer(), 15, 8)
    export('st_w_turret', w_turret(), 12, 12)
    for k in ('closed', 'seal', 'open'): export('st_w_heart_' + k, w_heart(k), 15, 15)
    export('st_sp_core', stage2.sp_core(K, F, G), 20, 20)
    export('st_sp_arm', stage2.sp_arm(K, F, G), 9, 3)
    export('st_m_body', stage2.m_body(K, F, G), 44, 32)
    export('st_m_claw', stage2.m_claw(K, F, G), 18, 4)
    for k in ('closed', 'open'): export('st_m_maw_' + k, stage2.m_maw(K, F, k), 14, 13)
    SC = ES
    export('st_lam_head', stage2.lam_head(K, F, G), 12, 13)
    export('st_lam_seg', stage2.lam_seg(K, F, 4), 10, 8)
    export('st_lam_seg2', stage2.lam_seg(K, F, 5), 10, 8)
    export('st_tur_base', stage2.tur_base(K, F, G), 16, 16)
    export('st_tur_gun', stage2.tur_gun(K, F, G), 7, 7)
    export('st_mite', stage2.mite(K, F), 8, 8)
    export('st_leech', stage2.leech(K, F), 8, 12)
    export('st_node_cyan', node(True), 8.5, 12)
    export('st_node_amber', node(False), 8.5, 12)
    # v26: the stages above the sky
    import stage34 as s34
    SC = ES
    export('st_rock', s34.rock(K, F, G), 24, 20, glow=True)
    export('st_moth', s34.moth(K, F, G), 28, 14)
    export('st_mine', s34.mine(K, F, G), 13, 13)
    export('st_weaver', s34.weaver(K, F, G), 11, 10)
    export('st_antibody', s34.antibody(K, F, G), 10, 10)
    export('st_clot', s34.clot(K, F, G), 18, 18)
    export('st_valve', s34.valve(K, F, G), 4, 32)
    SC = ES * BS
    export('st_loom_ring', s34.loom_ring(K, F, G), 40, 40)
    export('st_loom_core', s34.loom_core(K, F, G), 16, 16)
    export('st_cor_seg', s34.cor_seg(K, F, G), 20, 22)
    export('st_cor_core', s34.cor_core(K, F, G), 30, 30)
    export('st_choir_head', s34.choir_head(K, F, G), 14, 12)
    export('st_choir_body', s34.choir_body(K, F, G), 40, 18)
    # v28: Stage 5, the Root
    import stage5 as s5
    SC = ES
    export('st_prism', s5.prism(K, F, G), 16, 17)
    export('st_shard', s5.shard(K, F, G), 7, 11)
    export('st_seer', s5.seer(K, F, G), 18, 18)
    SC = ES * BS
    export('st_tess_node', s5.tess_node(K, F, G), 9, 9)
    export('st_tess_core', s5.tess_core(K, F, G), 20, 20)
    export('st_root_core', s5.root_core(K, F, G), 36, 36)
    export('st_root_petal', s5.root_petal(K, F, G), 13, 6)
    # the First Graft: your own ship and heart, drawn again at three times the detail
    SC = PS * 3
    export('st_fg_ship', ship(), HX, HY, blur=3.0)
    export('st_fg_heart', heart(), 5, 5.8, blur=3.0)
    SC = 1.0
    export('st_bg_cruiser', bg_cruiser(), 27, 58, glow=True)
    export('st_bg_wreck', bg_wreck(), 9, 8, glow=False)
    for i in range(len(PLATES)):
        sp, ax, ay = plate(i); export('st_plate%d' % i, sp, ax, ay, pad=2, glow=False)
    mp = os.path.join(OUT, 'manifest.json')
    man = json.load(open(mp)) if os.path.exists(mp) else {}
    for k in [k for k in man if k.startswith('st_') and not k.startswith('st_bg_cap')]: del man[k]   # capital.py owns st_bg_cap*
    man.update(MAN)
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print(len(MAN), 'sprites')
if __name__ == '__main__': main()
