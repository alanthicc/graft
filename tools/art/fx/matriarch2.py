# GRAFT v50 concept (Pat, Nov 30): the Hive Matriarch redesigned. No long claw arms: six long thin insect legs, an
# alien insect fused with a machine, and a fat fleshy egg sac. Seen from above, facing down at the player.
#   take 'strider': legs splayed wide and gangly, thin steel femurs with pistons, black chitin shins in steel collars,
#                   hooked feet; a huge pale egg sac caged in steel hoops, flesh bulging between them, eggs glowing
#   take 'engine':  mantis-style legs folded high at the knee, heavy hydraulic rams, barbed shins; a darker ribbed
#                   sac hanging between the back legs, swollen with amber eggs, dripping
# Preview only for now:  python3 tools/art/fx/matriarch2.py OUTDIR
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (greeble, pipe, shift, grow, shrink, line, dot, disc, mass, lump, outline, trim, grille, save, veins,
                       OL, STEEL, DARK, FLESH, CORE, BONE, hx)
from layered import P, M, rivet
from stage35 import mk, reg, rplate, glowdisc, trim_poly, rivets_on, ACID, GOLD, Z
from matriarch import m_maw

TAU = 2 * math.pi
MAW_Y = 42 / Z
CHIT = [hx(c) for c in ('#07050a', '#16101e', '#2a1f36', '#463454', '#6e5680', '#b8a6c8')]    # glossy black-violet chitin
PALE = [hx(c) for c in ('#2a0a14', '#5c1a2a', '#9a3a4a', '#d06a70', '#f0a4a0', '#ffe2d8')]    # stretched egg-sac skin
AMB = [hx(c) for c in ('#2a1004', '#6a2a06', '#b45a0a', '#f09a1a', '#ffd25a', '#fff6c8')]

def seg(cv, a, b, w0, w1, ramp, base=2, gold=False):
    """one tapered segment from a to b (half widths w0 at a, w1 at b), plated with the given ramp"""
    dx, dy = b[0] - a[0], b[1] - a[1]; n = math.hypot(dx, dy) or 1; nx, ny = -dy / n, dx / n
    pts = [(a[0] + nx * w0, a[1] + ny * w0), (b[0] + nx * w1, b[1] + ny * w1), (b[0] - nx * w1, b[1] - ny * w1), (a[0] - nx * w0, a[1] - ny * w0)]
    m = P(cv, pts); rplate(cv, m, base=base, ramp=ramp, rivets=False)
    # a lit ridge down the length so a thin limb still reads as round
    line(cv, [(a[0] + dx / n * 1.5 + nx * w0 * 0.3, a[1] + dy / n * 1.5 + ny * w0 * 0.3), (b[0] - dx / n * 1.5 + nx * w1 * 0.3, b[1] - dy / n * 1.5 + ny * w1 * 0.3)], ramp[min(5, base + 2)], 1, shrink(m, 1) if min(w0, w1) > 2 else m)
    if gold: trim(cv, [pts[0], pts[1]], grow(m, 1), 1)
    return m

def joint(cv, x, y, r, lamp=True):
    m = P(cv, reg(8, r, math.pi / 8, x, y)); rplate(cv, m, base=3, rivets=False)
    cv.put(P(cv, reg(8, r * 0.62, math.pi / 8, x, y)), STEEL[1])
    if lamp: glowdisc(cv, x, y, max(1.2, r * 0.38), ACID)
    return m

def collar(cv, a, b, u, w):
    """a steel band clamped round a chitin shin at fraction u along a->b"""
    x, y = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u
    dx, dy = b[0] - a[0], b[1] - a[1]; n = math.hypot(dx, dy) or 1; tx, ty = dx / n, dy / n; nx, ny = -ty, tx
    pts = [(x - tx * 1.6 + nx * w, y - ty * 1.6 + ny * w), (x + tx * 1.6 + nx * w, y + ty * 1.6 + ny * w), (x + tx * 1.6 - nx * w, y + ty * 1.6 - ny * w), (x - tx * 1.6 - nx * w, y - ty * 1.6 - ny * w)]
    m = P(cv, pts); rplate(cv, m, base=3, rivets=False); return m

def leg(cv, rng, cox, knee, ank, foot, style, flesh_side=False):
    """a whole leg: socket, steel femur with a piston, glowing knee, chitin shin in collars, thin tarsus, hooked claw"""
    heavy = style == 'engine'
    # femur: a steel strut, with a hydraulic ram running beside it
    fm = seg(cv, cox, knee, 6.5 if heavy else 5.2, 4.4 if heavy else 3.6, STEEL, base=3, gold=True)
    dx, dy = knee[0] - cox[0], knee[1] - cox[1]; n = math.hypot(dx, dy) or 1; nx, ny = -dy / n, dx / n
    off = 7.5 if heavy else 5.5
    if ny > 0: nx, ny = -nx, -ny                     # the ram rides on the upper side
    r0 = (cox[0] + dx * 0.12 + nx * off, cox[1] + dy * 0.12 + ny * off); r1 = (cox[0] + dx * 0.78 + nx * off * 0.7, cox[1] + dy * 0.78 + ny * off * 0.7)
    rm = (r0[0] + (r1[0] - r0[0]) * 0.55, r0[1] + (r1[1] - r0[1]) * 0.55)
    seg(cv, r0, rm, 2.4 if heavy else 1.8, 2.4 if heavy else 1.8, STEEL, base=2)       # cylinder
    seg(cv, rm, r1, 1.2, 1.2, STEEL, base=3)                                           # polished rod
    cv.put(line(cv, [rm, r1], None, 1), STEEL[5])
    for p in (r0, r1): dot(cv, p[0], p[1], STEEL[5])
    # shin: black chitin, tapering, clamped in steel collars, with a row of barbs (engine) or fine spines (strider)
    sm = seg(cv, knee, ank, 3.6 if heavy else 3.0, 1.8 if heavy else 1.4, CHIT, base=2)
    for u in ((0.22, 0.6) if not heavy else (0.18, 0.45, 0.72)): collar(cv, knee, ank, u, (3.6 if heavy else 3.0) * (1 - u * 0.5) + 1)
    dx, dy = ank[0] - knee[0], ank[1] - knee[1]; n = math.hypot(dx, dy) or 1; tx, ty = dx / n, dy / n; px, py = -ty, tx
    if py < 0: px, py = -px, -py
    for k in range(4 if heavy else 6):
        u = 0.3 + k * (0.15 if heavy else 0.11); x, y = knee[0] + dx * u, knee[1] + dy * u
        L = 4.5 if heavy else 2.5
        b = P(cv, [(x - tx * 1.4, y - ty * 1.4), (x + tx * 1.4, y + ty * 1.4), (x + px * L + tx * 2.5, y + py * L + ty * 2.5)])
        cv.put(b, CHIT[3]); cv.put(b & ~shift(b, -1, -1), CHIT[1])
    # tarsus: three thin segments, then a hooked claw
    a = ank; d = (foot[0] - ank[0], foot[1] - ank[1])
    for k in range(3):
        b = (ank[0] + d[0] * (k + 1) / 3, ank[1] + d[1] * (k + 1) / 3)
        seg(cv, a, b, 1.5 - k * 0.25, 1.3 - k * 0.25, CHIT, base=3); dot(cv, b[0], b[1], CHIT[5]); a = b
    n = math.hypot(*d) or 1; tx, ty = d[0] / n, d[1] / n; px, py = -ty, tx
    if py < 0: px, py = -px, -py
    hook = P(cv, [(foot[0] - px * 1.4, foot[1] - py * 1.4), (foot[0] + px * 1.4, foot[1] + py * 1.4), (foot[0] + tx * 5 + px * 3, foot[1] + ty * 5 + py * 3), (foot[0] + tx * 6, foot[1] + ty * 6)])
    cv.put(hook, BONE[3]); cv.put(hook & ~shift(hook, -1, -1), BONE[1]); cv.put(hook & ~shift(hook, 1, 1), BONE[4])
    # joints last so they sit on top
    joint(cv, *knee, 5.2 if heavy else 4.2)
    joint(cv, *ank, 2.6 if heavy else 2.2, lamp=False)
    # the graft has got into her left legs: flesh welling at the knee, a tendon strung along the shin
    if flesh_side:
        mass(cv, [(knee[0] + 2, knee[1] + 3, 3.2), (knee[0] - 2, knee[1] + 4, 2.4)])
        pts = [(knee[0] + dx * u + px * 2 * math.sin(u * 9), knee[1] + dy * u + py * 2 * math.sin(u * 9)) for u in np.linspace(0.05, 0.7, 9)]
        line(cv, pts, FLESH[2], 1); line(cv, pts[::2], FLESH[3], 1)
    return fm | sm

def socket(cv, x, y, r):
    m = disc(cv, x, y, r); rplate(cv, m, base=2, rivets=False)
    cv.put(disc(cv, x, y, r * 0.66), STEEL[1]); mass(cv, [(x, y, r * 0.6)], disc(cv, x, y, r * 0.66))
    for i in range(6): a = i * TAU / 6; rivet(cv, x + math.cos(a) * r * 0.82, y + math.sin(a) * r * 0.82)

def egg_sac(cv, rng, style):
    if style == 'strider':
        cx, cy, rx, ry, skin, egg = 0, -66, 72, 58, PALE, ACID
    else:
        cx, cy, rx, ry, skin, egg = 0, -70, 66, 64, FLESH, AMB
    sac = cv.cover(lambda X, Y: ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 <= 1)
    # one fat swollen sac: a big body, two heavy lobes sagging at the bottom and a smaller crown, so it reads as
    # skin stretched tight over a full load, not a cluster of bubbles
    bulbs = [(cx, cy - ry * 0.05, ry * 0.95), (cx - rx * 0.42, cy + ry * 0.28, ry * 0.62), (cx + rx * 0.42, cy + ry * 0.28, ry * 0.62),
             (cx - rx * 0.55, cy - ry * 0.25, ry * 0.55), (cx + rx * 0.55, cy - ry * 0.25, ry * 0.55), (cx, cy - ry * 0.62, ry * 0.42)]
    mass(cv, bulbs, sac, ramp=skin)
    # eggs pressing against the skin from inside: dark sockets with a glow, clustered
    eggs = []
    for _ in range(400):
        a = rng.uniform(0, TAU); d = math.sqrt(rng.uniform(0.02, 0.8))
        x, y, r = cx + math.cos(a) * rx * d * 0.9, cy + math.sin(a) * ry * d * 0.9, rng.uniform(3.2, 5.2) if style == 'strider' else rng.uniform(3.6, 6)
        if all(math.hypot(x - ex, y - ey) > r + er + 1.6 for ex, ey, er in eggs): eggs.append((x, y, r))
        if len(eggs) >= (22 if style == 'strider' else 18): break
    for x, y, r in eggs:
        rim = disc(cv, x, y, r + 1.2) & sac; cv.put(rim, skin[1])
        e = disc(cv, x, y, r, sq=1.15) & sac; cv.put(e, egg[2]); cv.put(e & disc(cv, x - r * 0.15, y - r * 0.2, r * 0.7), egg[3])
        cv.put(e & disc(cv, x - r * 0.3, y - r * 0.35, r * 0.32), egg[4]); dot(cv, x - r * 0.45, y - r * 0.5, egg[5])
        if style == 'engine': cv.put(e & disc(cv, x + r * 0.1, y + r * 0.15, r * 0.25), egg[1])   # a curled shape inside
    # veins over the skin
    for _ in range(7):
        a = rng.uniform(0, TAU); veins(cv, rng, cx + math.cos(a) * rx * 0.85, cy + math.sin(a) * ry * 0.85, a + math.pi + rng.uniform(-0.4, 0.4), rng.uniform(22, 40), 1, rng.choice([-1, 1]), shrink(sac, 1))
    # the machine half: steel holding the sac together
    if style == 'strider':
        # three riveted hoops strapped round it, flesh bulging between, and a spine plate along the top
        for k, f in enumerate((-0.55, -0.05, 0.45)):
            yy = cy + f * ry; w = rx * math.sqrt(max(0.05, 1 - f * f))
            pts = [(cx - w - 2, yy + 6), (cx - w * 0.5, yy - 3), (cx, yy - 5), (cx + w * 0.5, yy - 3), (cx + w + 2, yy + 6),
                   (cx + w + 2, yy + 11), (cx + w * 0.5, yy + 3), (cx, yy + 1), (cx - w * 0.5, yy + 3), (cx - w - 2, yy + 11)]
            m = P(cv, pts) & grow(sac, 2); rplate(cv, m, base=3, rivets=False)
            trim(cv, [(cx - w * 0.5, yy - 2), (cx, yy - 4), (cx + w * 0.5, yy - 2)], grow(m, 1), 1)
            for u in (-0.75, -0.4, 0.4, 0.75): rivets_on(cv, [(cx + w * u, yy + 2.5 - 2 * (1 - abs(u)))], m)
            for sx in (-1, 1): joint(cv, cx + sx * (w + 1), yy + 8, 3.2)
    else:
        # ribs: a cage of curved steel bars meeting at a hub on the back, the sac swelling through the gaps
        hub = (cx, cy - ry * 0.78)
        for k in range(7):
            f = -1 + 2 * k / 6                     # -1 .. 1 across the sac
            pts = []
            for u in np.linspace(0, 1, 16):
                ang = u * math.pi * 0.95            # from the hub over the top and down the side
                x = hub[0] + f * rx * 1.02 * math.sin(ang)
                y = hub[1] + (ry * 1.62) * (1 - math.cos(ang)) / 2 * (0.86 + 0.14 * abs(f))
                pts.append((x, y))
            m = line(cv, pts, None, 3) & grow(sac, 1); rplate(cv, m, base=3, rivets=False, bevel=False)
            cv.put(line(cv, pts, None, 1) & m, STEEL[5])
        # a ring band round the sac's waist where the ribs meet it
        yy = cy + ry * 0.62; w = rx * 0.78
        ring = P(cv, [(-w, yy - 3), (w, yy - 3), (w - 4, yy + 5), (-w + 4, yy + 5)]) & grow(sac, 2); rplate(cv, ring, base=3, rivets=False)
        trim(cv, [(-w + 2, yy - 2), (w - 2, yy - 2)], grow(ring, 1), 1)
        joint(cv, *hub, 6)
        # it's leaking: a drip off the bottom of the sac
        for (x, y, r) in ((-rx * 0.86, cy + 14, 2.6), (-rx * 0.86, cy + 21, 1.8), (-rx * 0.84, cy + 27, 1.3), (rx * 0.9, cy + 4, 2.2), (rx * 0.9, cy + 10, 1.4)):
            mass(cv, [(x, y, r)], ramp=AMB)
    return sac

def thorax(cv, rng, style):
    # a waist of steel rings between sac and thorax
    for k, (y, w) in enumerate([(-30, 14), (-22, 17), (-14, 19)]):
        m = P(cv, [(-w, y), (w, y), (w - 2, y + 7), (-w + 2, y + 7)]); rplate(cv, m, base=3 if k % 2 else 2, rivets=False)
        trim(cv, [(-w + 1, y + 1), (w - 1, y + 1)], m, 1)
    # the thorax: an armoured oval with a stacked dorsal shield
    th = [(0, -12), (24, -10), (40, 0), (46, 16), (42, 34), (26, 46), (0, 50)]
    thm = P(cv, th + M(th)[::-1]); rplate(cv, thm, base=2, panel=True)
    for k, (y, w) in enumerate([(-8, 20), (4, 28), (16, 30), (28, 26)]):
        m = P(cv, [(-w, y), (w, y), (w - 4, y + 11), (-w + 4, y + 11)]); rplate(cv, m, base=4 if k % 2 == 0 else 3, rivets=False)
        trim(cv, [(-w + 2, y + 1), (w - 2, y + 1)], m, 1)
        for c in range(-w + 7, w - 5, 7):
            hm = P(cv, reg(6, 2.4, 0, c, y + 6)) & shrink(m, 2); cv.put(hm, DARK); cv.put(hm & ~shift(hm, 0, 1), STEEL[5])
    keel = P(cv, [(-2, -12), (2, -12), (2, 40), (-2, 40)]); rplate(cv, keel, base=4, bevel=False, rivets=False)
    # the head: a wedge of plating, compound eyes (clusters of red lenses), mandible blades flanking the maw
    hd = [(0, 34), (20, 36), (32, 46), (30, 60), (16, 70), (0, 72)]
    hm = P(cv, hd + M(hd)[::-1]); rplate(cv, hm, base=3, panel=False)
    for sx in (-1, 1):
        for (x, y, r) in ((24, 44, 3), (29, 50, 2.4), (21, 51, 2.2), (27, 56, 1.8)):
            m = disc(cv, sx * x, y, r); cv.put(m, CORE[2]); cv.put(m & disc(cv, sx * x - r * 0.3, y - r * 0.3, r * 0.55), CORE[4]); dot(cv, sx * x - r * 0.4, y - r * 0.45, CORE[5])
        mb = P(cv, [(sx * 18, 64), (sx * 30, 70), (sx * 30, 84), (sx * 20, 96), (sx * 14, 92), (sx * 20, 80)]); rplate(cv, mb, base=2, rivets=False)
        trim(cv, [(sx * 30, 71), (sx * 30, 83), (sx * 21, 95)], grow(mb, 1), 1)
        # antennae: thin jointed feelers swept back along the flanks
        line(cv, [(sx * 14, 38), (sx * 34, 26), (sx * 52, 22), (sx * 66, 28)], CHIT[3], 1)
        for p in ((sx * 34, 26), (sx * 52, 22)): dot(cv, *p, CHIT[5])
    # the graft on her left side: flesh in the seams of the thorax
    for (x, y, r) in [(-30, 10, 3.6), (-36, 22, 3), (-22, 28, 2.6), (-14, -4, 2.4)]: mass(cv, [(x, y, r), (x + 2, y + 2, r * 0.7)], thm)
    for a in (-2.6, -2.0, 2.8): veins(cv, rng, -10, 30, a, 22, 1, 1, thm)
    return thm

LEGS = {   # (coxa, knee, ankle, foot) for the right side; the left side mirrors it
    'strider': [((22, 30), (64, 52), (88, 104), (96, 136)),      # front: reaching forward past the maw
                ((32, 14), (92, 2), (136, 34), (160, 60)),       # middle: out to the side
                ((24, -2), (72, -48), (124, -92), (150, -118))], # back: swept up behind the sac
    'engine':  [((24, 32), (54, 18), (80, 88), (82, 118)),        # front: folded high like a mantis, the shin hanging down
                ((34, 16), (84, -18), (126, 30), (142, 54)),     # middle
                ((26, 0), (64, -66), (116, -70), (140, -54))],   # back: knee high, foot reaching out
}

def m_new(style='strider', seed=61):
    rng = np.random.default_rng(seed); cv = mk(360, 300)
    # everything sits 8 units lower than the old design grid would put it, so the sac's crown has room
    # legs go first so the body sits on top of their roots
    for sx in (-1, 1):
        for (c, k, a, f) in LEGS[style]:
            S = lambda p: (sx * p[0], p[1])
            leg(cv, rng, S(c), S(k), S(a), S(f), style, flesh_side=(sx < 0))
    egg_sac(cv, rng, style)
    thorax(cv, rng, style)
    for sx in (-1, 1):
        for (c, k, a, f) in LEGS[style]: socket(cv, sx * c[0], c[1], 6 if style == 'engine' else 5)
    outline(cv)
    return cv

if __name__ == '__main__':
    out = sys.argv[1]
    for st in ('strider', 'engine'):
        cv = m_new(st)
        # paste the maw sprite where the game draws it, so the sheet shows her whole
        mw = m_maw(False); y0 = int(MAW_Y * Z + cv.h / 2 - mw.h / 2); x0 = int(cv.w / 2 - mw.w / 2)
        sub = cv.px[y0:y0 + mw.h, x0:x0 + mw.w]; a = mw.px[..., 3] > 0; sub[a] = mw.px[a]
        save(cv, os.path.join(out, 'mat_' + st + '.png')); print(st, cv.w, cv.h)
