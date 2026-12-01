# GRAFT v50 concept, round 2 (Pat, Nov 30, on the Strider): "Make the egg sac impossibly big like she's held captive by
# its mass almost... a more gribbly gnarly head, with eyes like a spider. Lots of detail and do layers... background is
# filled with egg sac. Go wild."
# Three layers, back to front:
#   sac:  a backdrop sprite wider than the screen. A mountain of skin packed with eggs in clusters, far lobes darker,
#         near lobes lit; veins thick as cables; steel hoops and clamps cinched into it; she hangs off its front on a
#         ribbed umbilical and steel tethers, her back legs hooked into its skin
#   body: the Strider's six legs, a heavier thorax, and a gnarled head: knotted chitin knobs, bolted steel plates,
#         bone tusks, palps, eight spider eyes (two great glossy ones, a row of four, two high) and clusters of tiny ones
#   maw:  unchanged (the game's own maw sprite sits in the head)
# Preview only:  python3 tools/art/fx/matriarch3.py OUTDIR
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (shift, grow, shrink, line, dot, disc, mass, lump, outline, trim, grille, save, veins, pipe,
                       OL, STEEL, DARK, FLESH, CORE, BONE, hx)
from layered import P, M, rivet
from stage35 import mk, reg, rplate, glowdisc, rivets_on, ACID, Z
from matriarch import m_maw
from matriarch2 import leg, socket, joint, seg, CHIT, PALE

TAU = 2 * math.pi
MAW_Y = 42 / Z
SACD = [hx(c) for c in ('#12040a', '#2a0a14', '#4a1622', '#6e2a34', '#93444a', '#c07070')]   # far skin, in shadow
SACM = [hx(c) for c in ('#1e0610', '#44121e', '#74283a', '#a8495a', '#d47a80', '#f6b8b0')]   # near skin, lit
EGGD = [hx(c) for c in ('#140c06', '#2e2010', '#4e3a20', '#76603a', '#a08a5e', '#d4c49a')]   # buried eggs, dim bone
EGGB = [hx(c) for c in ('#1e1408', '#4a3618', '#8a6e3e', '#c8ac72', '#ecdcae', '#fffbe8')]   # eggs pressing out, pale yolk (no bullet colours)
KNOB = [hx(c) for c in ('#120a14', '#2e1e34', '#503a5a', '#7a5c82', '#a888ac', '#e4d0e4')]   # the head's knotted chitin, lit
SHEEN = hx('#f4d0c8')

def dim(cv, k):
    """darken everything drawn so far (the backdrop sits back so bullets read over it)"""
    a = cv.px[..., 3] > 0; cv.px[a, :3] = (cv.px[a, :3].astype(np.float32) * k).astype(np.uint8)

def m3_sac(seed=71):
    rng = np.random.default_rng(seed); cv = mk(560, 400)
    # the silhouette: a vast swollen mass, its sides running off screen, sagging lobes along the bottom
    lobes = [(0, -30, 190, 150), (-170, -10, 120, 120), (170, -10, 120, 120), (-235, 30, 80, 90), (235, 30, 80, 90),
             (-90, 70, 95, 80), (90, 70, 95, 80), (0, 92, 80, 70), (-150, 85, 60, 55), (150, 85, 60, 55)]
    sil = np.zeros((cv.h, cv.w), bool)
    for (x, y, rx, ry) in lobes: sil |= cv.cover(lambda X, Y, x=x, y=y, rx=rx, ry=ry: ((X - x) / rx) ** 2 + ((Y - y) / ry) ** 2 <= 1)
    # back layer: big dark bulbs
    back = [(x, y, min(rx, ry) * 0.95) for (x, y, rx, ry) in lobes]
    for _ in range(26):
        a = rng.uniform(0, TAU); x, y = rng.uniform(-250, 250), rng.uniform(-150, 110); back.append((x, y, rng.uniform(30, 60)))
    mass(cv, back, sil, ramp=SACD)
    # buried eggs: hundreds, small and dim, packed in clusters
    eggs = []
    def place(n, rmin, rmax, cx=None, cy=None, spread=None, tries=4000):
        out = []
        for _ in range(tries):
            if cx is None: x, y = rng.uniform(-270, 270), rng.uniform(-170, 130)
            else: a = rng.uniform(0, TAU); d = spread * math.sqrt(rng.uniform(0, 1)); x, y = cx + math.cos(a) * d, cy + math.sin(a) * d * 0.8
            r = rng.uniform(rmin, rmax)
            X, Y = int(x * cv.z + cv.w / 2), int(y * cv.z + cv.h / 2)
            if not (0 <= X < cv.w and 0 <= Y < cv.h) or not shrink(sil, 3)[Y, X]: continue
            if all(math.hypot(x - ex, y - ey) > r + er + 1.2 for ex, ey, er in eggs): eggs.append((x, y, r)); out.append((x, y, r))
            if len(out) >= n: break
        return out
    sh3 = shrink(sil, 3)
    def egg(x, y, r, ramp, rim):
        e = disc(cv, x, y, r + 1.3) & sh3; cv.put(e, rim)
        e = disc(cv, x, y, r, sq=1.12) & sh3; cv.put(e, ramp[2]); cv.put(e & disc(cv, x - r * 0.15, y - r * 0.2, r * 0.72), ramp[3])
        cv.put(e & disc(cv, x - r * 0.3, y - r * 0.35, r * 0.34), ramp[4]); dot(cv, x - r * 0.45, y - r * 0.5, ramp[5])
        if r > 4.5: cv.put(e & disc(cv, x + r * 0.15, y + r * 0.2, r * 0.34), FLESH[2]); cv.put(e & disc(cv, x + r * 0.22, y + r * 0.28, r * 0.16), FLESH[1])     # something curled inside
    centres = [(rng.uniform(-250, 250), rng.uniform(-150, 100)) for _ in range(20)]
    for (cx, cy) in centres:
        for (x, y, r) in place(int(rng.integers(22, 40)), 2.8, 5.4, cx, cy, rng.uniform(34, 60), 1500): egg(x, y, r, EGGD, SACD[1])
    for (x, y, r) in place(260, 2.0, 4.0, tries=9000): egg(x, y, r, EGGD, SACD[1])
    # near layer: lit lobes of skin swelling over parts of the egg mass, so the eggs sit in pockets between them
    near = []
    for _ in range(34):
        x, y = rng.uniform(-260, 260), rng.uniform(-130, 120); near.append((x, y, rng.uniform(12, 26)))
    nm = mass(cv, near, sh3, ramp=SACM)
    # bright eggs pressing out through the near skin, big enough to see what's curled inside
    for (cx, cy) in centres[:13]:
        for (x, y, r) in place(int(rng.integers(6, 12)), 5, 9, cx, cy, 46, 900): egg(x, y, r, EGGB, SACM[1])
    # veins as thick as cables, wandering over the whole sac
    for _ in range(16):
        x, y = rng.uniform(-250, 250), rng.uniform(-140, 100)
        veins(cv, rng, x, y, rng.uniform(0, TAU), rng.uniform(40, 90), int(rng.choice([1, 2, 2, 3])), int(rng.choice([-1, 1])), shrink(sil, 2))
    # wet sheen: short highlight arcs on the near lobes
    for (x, y, r) in near:
        for k in range(3):
            a = -2.3 + k * 0.12; line(cv, [(x + math.cos(a) * r * 0.7, y + math.sin(a) * r * 0.7), (x + math.cos(a + 0.1) * r * 0.7, y + math.sin(a + 0.1) * r * 0.7)], SHEEN, 1, nm & shrink(sil, 4))
    # the machine: steel hoops cinched round it, biting into the skin so it bulges either side
    for k, (yy, amp, w) in enumerate([(-120, 26, 3.2), (-50, 34, 3.6), (20, 30, 3.6)]):
        pts = [(x, yy + amp * (1 - (x / 270) ** 2) * -0.6 + amp * 0.6) for x in np.linspace(-290, 290, 40)]
        top = [(x, y - w) for x, y in pts]; bot = [(x, y + w) for x, y in pts[::-1]]
        hm = P(cv, top + bot) & grow(sil, 1)
        # the skin bulges round the hoop: a dark crease each side
        cv.put(grow(hm, 2) & ~hm & sil, SACD[0]); cv.put(grow(hm, 3) & ~grow(hm, 2) & sil, SACM[4])
        rplate(cv, hm, base=3, rivets=False)
        line(cv, [(x, y - w + 1) for x, y in pts], STEEL[5], 1, hm)
        for x in range(-260, 270, 26): rivets_on(cv, [(x, pts[min(39, int((x + 290) / 580 * 39))][1])], hm)
        for x in (-200, -100, 0, 100, 200):          # clamp blocks with a lamp
            yb = pts[min(39, int((x + 290) / 580 * 39))][1]
            b = P(cv, [(x - 8, yb - w - 3), (x + 8, yb - w - 3), (x + 8, yb + w + 3), (x - 8, yb + w + 3)]); rplate(cv, b, base=2, rivets=False)
            glowdisc(cv, x, yb, 1.6, ACID); rivets_on(cv, [(x - 5, yb - w - 1), (x + 5, yb + w + 1)], b)
    # drips of fluid from the sagging lobes
    for (x, y) in [(-150, 140), (-92, 150), (0, 162), (88, 150), (150, 140), (-40, 156), (44, 158)]:
        for k in range(int(rng.integers(2, 5))): mass(cv, [(x + rng.uniform(-1, 1), y + k * 5, 2.4 - k * 0.4)], ramp=FLESH)
    outline(cv)
    dim(cv, 0.68)          # sit back behind the fight
    return cv

def gnarl(cv, rng, cx, cy, rx, ry, n, rmin, rmax, clip=None):
    """a knotted crust of chitin knobs over an area"""
    cs = []
    for _ in range(n):
        a = rng.uniform(0, TAU); d = math.sqrt(rng.uniform(0, 1)); cs.append((cx + math.cos(a) * rx * d, cy + math.sin(a) * ry * d, rng.uniform(rmin, rmax)))
    return mass(cv, cs, clip, ramp=KNOB)

def spider_eye(cv, x, y, r):
    """glossy black dome with a red glow deep inside and a hard white glint"""
    m = disc(cv, x, y, r + 1); cv.put(m, CHIT[0])
    e = disc(cv, x, y, r); cv.put(e, CHIT[1]); cv.put(e & disc(cv, x + r * 0.15, y + r * 0.2, r * 0.75), CORE[1])
    cv.put(e & disc(cv, x + r * 0.2, y + r * 0.3, r * 0.42), CORE[2]); cv.put(e & disc(cv, x + r * 0.25, y + r * 0.35, r * 0.18), CORE[3])
    g = disc(cv, x - r * 0.38, y - r * 0.4, max(0.8, r * 0.22)); cv.put(g, CORE[5]); dot(cv, x + r * 0.3, y - r * 0.5, CHIT[4])

LEGS3 = [((24, 34), (70, 58), (96, 112), (104, 146)),        # front: reaching forward past the head
         ((36, 16), (100, 2), (146, 40), (172, 68)),         # middle: braced out to the side
         ((28, -4), (64, -60), (100, -116), (112, -150))]    # back: up into the sac, feet hooked into its skin

def m3_body(seed=72, legs=True):
    rng = np.random.default_rng(seed); cv = mk(400, 340)
    # tethers and the umbilical first: they run up behind her into the sac
    for sx in (-1, 1):
        for (x0, y0, x1, y1) in ((20, -30, 60, -200), (34, -16, 120, -190)):
            pts = [(sx * x0, y0), (sx * (x0 + x1) / 2, (y0 + y1) / 2 + 6), (sx * x1, y1)]
            pts = [(sx * (x0 + (x1 - x0) * u), y0 + (y1 - y0) * u + 10 * math.sin(u * math.pi)) for u in np.linspace(0, 1, 12)]
            line(cv, pts, OL, 4); line(cv, pts, STEEL[2], 2); line(cv, [(x + 0.5, y - 0.5) for x, y in pts], STEEL[4], 1)
            for q in pts[2::3]: c = disc(cv, q[0], q[1], 2.6); cv.put(c, STEEL[3]); cv.put(c & ~shift(c, 1, 1), STEEL[5]); cv.put(grow(c) & ~c, OL)
    umb = []
    for k in range(9):
        y = -30 - k * 14; w = 17 - k * 0.6
        m = cv.cover(lambda X, Y, y=y, w=w: (X / w) ** 2 + ((Y - y) / 9) ** 2 <= 1)
        mass(cv, [(-w * 0.45, y, w * 0.62), (w * 0.45, y, w * 0.62), (0, y - 2, w * 0.7)], m, ramp=SACD)
        if k % 3 == 1:
            r = cv.cover(lambda X, Y, y=y, w=w: (abs(X) <= w + 1) & (abs(Y - y - 5) <= 2.2)); rplate(cv, r, base=3, rivets=False); glowdisc(cv, 0, y + 5, 1.4, ACID)
    # legs (the game draws them as their own sprites, so they can move)
    for sx in ((-1, 1) if legs else ()):
        for (c, k, a, f) in LEGS3:
            S = lambda p: (sx * p[0], p[1])
            leg(cv, rng, S(c), S(k), S(a), S(f), 'strider', flesh_side=(sx < 0))
    # the thorax: armoured, bigger than before, its plates half grown over with chitin
    th = [(0, -34), (30, -30), (50, -14), (58, 6), (52, 20), (36, 26), (0, 24)]
    thm = P(cv, th + M(th)[::-1]); rplate(cv, thm, base=2, panel=True)
    gnarl(cv, rng, -30, 4, 22, 26, 22, 3, 7, thm)                     # the graft's crust on her left side
    gnarl(cv, rng, 34, 16, 14, 18, 8, 2.5, 5, thm)
    for k, (y, w) in enumerate([(-30, 18), (-18, 26), (-5, 30), (8, 28)]):
        m = P(cv, [(-w, y), (w, y), (w - 4, y + 11), (-w + 4, y + 11)]) & ~disc(cv, -30, 4, 18); rplate(cv, m, base=4 if k % 2 == 0 else 3, rivets=False)
        trim(cv, [(-w + 2, y + 1), (w - 2, y + 1)], m, 1)
        for c in range(-w + 7, w - 5, 7):
            hm = P(cv, reg(6, 2.4, 0, c, y + 6)) & shrink(m, 2); cv.put(hm, DARK); cv.put(hm & ~shift(hm, 0, 1), STEEL[5])
    keel = P(cv, [(-2, -32), (2, -32), (2, 6), (-2, 6)]) & ~disc(cv, -30, 4, 18); rplate(cv, keel, base=4, bevel=False, rivets=False)
    for a in (-2.6, -2.2, 2.6, 0.4): veins(cv, rng, -26, 6, a, 26, 2, 1, thm)
    for sx in (-1, 1):
        for (c, k, a, f) in LEGS3: socket(cv, sx * c[0], c[1], 5.5)
        pipe(cv, [(sx * 12, -30), (sx * 30, -24), (sx * 44, -6)], thm, 1)
    # ---------------- the head: gnarled, knotted, many-eyed ----------------
    hd = [(0, 2), (28, 4), (46, 18), (54, 40), (52, 64), (40, 84), (22, 96), (0, 100)]
    hm = P(cv, hd + M(hd)[::-1])
    gnarl(cv, rng, 0, 50, 52, 48, 120, 3, 8, hm)                        # the crust of knobs
    # bolted steel plates pinned into the chitin (the machine half), with rivets and a gold edge
    for sx in (-1, 1):
        p = P(cv, [(sx * 34, 28), (sx * 50, 38), (sx * 52, 56), (sx * 40, 52), (sx * 32, 40)]); rplate(cv, p, base=3, rivets=False)
        trim(cv, [(sx * 35, 29), (sx * 49, 38)], grow(p, 1), 1); rivets_on(cv, [(sx * 38, 38), (sx * 46, 46)], p)
        # brow ridge horns sweeping back, bone
        horn = P(cv, [(sx * 30, 8), (sx * 40, 0), (sx * 54, -12), (sx * 68, -18), (sx * 58, -6), (sx * 44, 8), (sx * 34, 14)])
        cv.put(horn, BONE[2]); cv.put(horn & ~shift(horn, 1, 1), BONE[4]); cv.put(horn & ~shift(horn, -1, -1), BONE[1])
        for t in range(3): dot(cv, sx * (42 + t * 7), 1 - t * 5, BONE[0])
        # tusks curving in under the maw, and jointed palps beside them
        tusk = P(cv, [(sx * 30, 70), (sx * 36, 82), (sx * 34, 98), (sx * 24, 110), (sx * 26, 98), (sx * 26, 84), (sx * 22, 74)])
        cv.put(tusk, BONE[3]); cv.put(tusk & ~shift(tusk, 1, 1), BONE[4]); cv.put(tusk & ~shift(tusk, -1, -1), BONE[1])
        for i in range(4): dot(cv, sx * (31 - i), 80 + i * 6, BONE[1])
        pp = [(sx * 42, 70), (sx * 54, 84), (sx * 52, 100), (sx * 46, 110)]
        for a_, b_ in zip(pp[:-1], pp[1:]): seg(cv, a_, b_, 2.4, 1.8, CHIT, base=3)
        for q in pp[1:]: dot(cv, q[0], q[1], CHIT[5])
        mass(cv, [(sx * 46, 112, 2.6)], ramp=CHIT)
        # feeding tubes: little steel pipes from the cheeks into the knobs
        pipe(cv, [(sx * 44, 58), (sx * 50, 66), (sx * 46, 74)], grow(hm, 4), 1)
    # eight eyes, spider fashion: two great ones front and centre, two beside them, a row of four above
    for sx in (-1, 1):
        spider_eye(cv, sx * 10, 17, 7)
        spider_eye(cv, sx * 26, 17, 4.6)
        spider_eye(cv, sx * 7, 5, 3)
        spider_eye(cv, sx * 19, 3, 2.8)
    # and clusters of tiny eyes in the knobs, more on the grafted side
    for _ in range(40):
        sx = -1 if rng.random() < 0.65 else 1; x, y = sx * rng.uniform(26, 50), rng.uniform(26, 92)
        X, Y = int(x * cv.z + cv.w / 2), int(y * cv.z + cv.h / 2)
        if hm[Y, X]: spider_eye(cv, x, y, rng.uniform(0.9, 1.6))
    # flesh welling between the knobs and the plates
    for _ in range(10):
        x, y = rng.uniform(-40, 40), rng.uniform(40, 86); mass(cv, [(x, y, rng.uniform(1.6, 2.8))], hm, ramp=FLESH)
    outline(cv)
    return cv

# ---- game sprites: each leg on its own canvas centred on its hip, so the game turns it about the hip ----
def m3_leg(i, sx, seed=73):
    rng = np.random.default_rng(seed + i * 2 + (sx > 0))
    c, k, a, f = LEGS3[i]
    pts = [(sx * (p[0] - c[0]), p[1] - c[1]) for p in (c, k, a, f)]
    hw = max(abs(q[0]) for q in pts) + 16; hh = max(abs(q[1]) for q in pts) + 16
    cv = mk(2 * hw, 2 * hh)
    leg(cv, rng, *pts, 'strider', flesh_side=(sx < 0))
    outline(cv); return cv

def m3_stump(sx, seed=79):
    """what is left of a front leg once it is shot off: a stub of the steel femur, torn, bleeding at the break"""
    rng = np.random.default_rng(seed + (sx > 0))
    c, k, _, _ = LEGS3[0]
    d = (sx * (k[0] - c[0]), k[1] - c[1]); e = (d[0] * 0.66, d[1] * 0.66)
    cv = mk(80, 80)
    seg(cv, (0, 0), e, 5.2, 4.6, STEEL, base=3, gold=True)
    n = math.hypot(*e) or 1; px, py = -e[1] / n, e[0] / n
    jag = P(cv, [(e[0] + px * 5, e[1] + py * 5), (e[0] + d[0] * 0.06 + px * 2, e[1] + d[1] * 0.06 + py * 2), (e[0] + d[0] * 0.03, e[1] + d[1] * 0.03),
                 (e[0] + d[0] * 0.08 - px * 3, e[1] + d[1] * 0.08 - py * 3), (e[0] - px * 5, e[1] - py * 5)])
    cv.put(jag, STEEL[1])
    mass(cv, [(e[0], e[1], 4.2), (e[0] + px * 2, e[1] + py * 2 + 2, 3.0), (e[0] - px * 2, e[1] - py * 2 + 3, 2.6)], ramp=FLESH)
    for j in range(3):
        x, y = e[0] + rng.uniform(-3, 3), e[1] + 4
        line(cv, [(x, y), (x + rng.uniform(-1, 1), y + rng.uniform(4, 9))], FLESH[2], 1)
    outline(cv); return cv

def m3_backdrop():
    return m3_sac()

LEG_KEYS = ['f', 'm', 'r']

# v51: drifting wreckage of the sac for the Stage 2 backdrop, so she is felt before she is seen: scraps of skin with
# eggs in them (some cracked and empty) and torn lengths of steel tether. Dimmed so bullets read over them.
def m3_drift_egg(v=0):
    rng = np.random.default_rng(300 + v); cv = mk(64, 56)
    skin = [(rng.uniform(-10, 10), rng.uniform(-8, 8), rng.uniform(8, 13)) for _ in range(3 + v % 2)]
    sm = mass(cv, skin, ramp=SACD)
    # a torn edge: bites taken out of the scrap
    for _ in range(3):
        a = rng.uniform(0, TAU); cv.px[disc(cv, math.cos(a) * 16, math.sin(a) * 13, rng.uniform(4, 6)) & sm] = 0
    cv.solid = cv.px[..., 3] > 0
    n = [1, 3, 2, 4][v % 4]
    for i in range(n):
        x, y, r = rng.uniform(-7, 7), rng.uniform(-6, 6), rng.uniform(4.2, 6.5)
        e = disc(cv, x, y, r + 1.2); cv.put(e, SACM[1])
        e = disc(cv, x, y, r, sq=1.12)
        if v % 4 == 2 and i == 0:
            # cracked open and empty: a jagged rim round a dark hollow, a curl of skin hanging out
            cv.put(e, EGGB[2]); cv.put(disc(cv, x + 0.5, y + 0.6, r * 0.72), EGGD[0])
            for k in range(6):
                a = k * TAU / 6 + 0.3; dot(cv, x + math.cos(a) * r * 0.7, y + math.sin(a) * r * 0.7, EGGB[3])
            mass(cv, [(x + r * 0.4, y + r * 0.9, 1.6), (x + r * 0.6, y + r * 1.4, 1.1)], ramp=FLESH)
        else:
            ramp = EGGB if i == 0 else EGGD
            cv.put(e, ramp[2]); cv.put(e & disc(cv, x - r * 0.15, y - r * 0.2, r * 0.72), ramp[3])
            cv.put(e & disc(cv, x - r * 0.3, y - r * 0.35, r * 0.34), ramp[4]); dot(cv, x - r * 0.45, y - r * 0.5, ramp[5])
            cv.put(e & disc(cv, x + r * 0.15, y + r * 0.2, r * 0.34), FLESH[2])
    # a strand of vein trailing off the scrap
    a = rng.uniform(0, TAU); pts = [(math.cos(a) * (10 + k * 3) + math.sin(k * 0.9) * 1.5, math.sin(a) * (9 + k * 3)) for k in range(6)]
    line(cv, pts, FLESH[1], 2); line(cv, pts[:4], FLESH[3], 1)
    outline(cv); dim(cv, 0.6); return cv

def m3_drift_cable(v=0):
    rng = np.random.default_rng(320 + v); cv = mk(104, 60)
    L = [70, 56, 84][v % 3]; bend = [10, -14, 6][v % 3]
    pts = [(-L / 2 + L * u, bend * math.sin(u * math.pi) + 6 * math.sin(u * 7 + v)) for u in np.linspace(0, 1, 16)]
    line(cv, pts, OL, 4); line(cv, pts, STEEL[2], 2); line(cv, [(x + 0.5, y - 0.5) for x, y in pts], STEEL[4], 1)
    for q in pts[2:-2:3]: c = disc(cv, q[0], q[1], 2.6); cv.put(c, STEEL[3]); cv.put(c & ~shift(c, 1, 1), STEEL[5]); cv.put(grow(c) & ~c, OL)
    # one end still in its clamp block, with a scrap of skin it was torn from
    x0, y0 = pts[0]
    mass(cv, [(x0 - 4, y0 + 2, 5.5), (x0 - 7, y0 - 2, 3.5)], ramp=SACM)
    b = P(cv, [(x0 - 4, y0 - 5), (x0 + 5, y0 - 5), (x0 + 5, y0 + 5), (x0 - 4, y0 + 5)]); rplate(cv, b, base=2, rivets=False)
    glowdisc(cv, x0 + 0.5, y0, 1.4, ACID)
    # the other end frayed: strands splayed apart
    x1, y1 = pts[-1]
    for k in range(4):
        a = -0.7 + k * 0.45 + rng.uniform(-0.1, 0.1); line(cv, [(x1, y1), (x1 + math.cos(a) * rng.uniform(4, 8), y1 + math.sin(a) * rng.uniform(4, 8))], STEEL[3] if k % 2 else STEEL[2], 1)
    outline(cv); dim(cv, 0.6); return cv

def jobs(B):
    yield 'st_m3_sac', m3_sac, B, {'glow': False}
    yield 'st_m3_body', lambda: m3_body(legs=False), B, {}
    for i, n in enumerate(LEG_KEYS):
        for sx, s in ((-1, 'L'), (1, 'R')):
            yield f'st_m3_leg_{n}{s}', (lambda i=i, sx=sx: m3_leg(i, sx)), B, {}
    for sx, s in ((-1, 'L'), (1, 'R')): yield f'st_m3_stump_{s}', (lambda sx=sx: m3_stump(sx)), B, {}
    for v in range(4): yield f'st_m3_drift_e{v}', (lambda v=v: m3_drift_egg(v)), B, {'glow': False}
    for v in range(3): yield f'st_m3_drift_c{v}', (lambda v=v: m3_drift_cable(v)), B, {'glow': False}

if __name__ == '__main__':
    out = sys.argv[1]
    sac = m3_sac(); save(sac, os.path.join(out, 'm3_sac.png')); print('sac', sac.w, sac.h)
    body = m3_body()
    mw = m_maw(False); y0 = int(MAW_Y * Z + body.h / 2 - mw.h / 2); x0 = int(body.w / 2 - mw.w / 2)
    sub = body.px[y0:y0 + mw.h, x0:x0 + mw.w]; a = mw.px[..., 3] > 0; sub[a] = mw.px[a]
    save(body, os.path.join(out, 'm3_body.png')); print('body', body.w, body.h)
