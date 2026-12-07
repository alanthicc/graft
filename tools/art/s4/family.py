# Art step 5 (Dec 6): the Stage 4 small enemies as one family on the art rules (style guide rules 2, 3, 5, 6, 7).
# Antibody, Clot, Pustule and the heart Valve share one flesh (the shared deep flesh ramp, no bullet pinks), one steel plate (the shared
# steel ramp, the same chamfered clamp on all three) and the stage's olive-gold lights; ink outline on each.
# The Diver is drawn in code (src/game/11d6-s4ground.js drawDiver) from the same colours.
# The Antibody and Clot keep their old shapes (tools/art/fx/stage35.py v36); the Pustule keeps Pat's Gemini drawing
# (tools/art/s4/pustule_cut.py), redrawn on the art grid in the family's colours with the clamp staples on its rim.
# usage: python3 tools/art/s4/family.py OUTDIR      (OUTDIR art/pixel to write the game's files and manifest)
import json, math, os, sys
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'fx')); sys.path.insert(0, os.path.join(HERE, '..'))
from possessed import Canvas, shift, grow, shrink, plate, line, dot, disc, mass
from layered import P, rot
from onramps import R, oklab

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
TAU = math.pi * 2
c4 = lambda c: np.array(list(c[:3]) + [255], np.uint8)
FD = [c4(c) for c in R['flesh_deep']]                  # 10 reds, below the bullet pinks
ST = [c4(R['steel'][i]) for i in (1, 3, 4, 6, 7, 9)]   # the shared steel in plate()'s six-step shape
OV = [c4(c) for c in R['olive']]                       # Stage 4 olive-gold: the family's lights
OL = c4((12, 14, 18))                                  # ink
WET = [FD[1], FD[3], FD[5], FD[7], FD[8], FD[9]]       # mass(): rim, crease/shadow, three lit bands, top light
GLINT = c4(R['steel'][8])                              # a wet glint: the light's own pale grey, a pixel at a time
EYE = OV[1:]                                           # glow disc: rim, three bands, hot spot

def outline(cv):
    o = grow(cv.solid) & ~cv.solid; cv.px[o] = OL; cv.solid |= o

def vein(cv, pts, clip):
    m = line(cv, pts, None, 1, clip); cv.put(shift(m, 0, 1) & clip & ~m, FD[1]); cv.put(m, FD[6])

def eye(cv, x, y, r, pupil=True):
    m = disc(cv, x, y, r); d = np.hypot(cv.x - x + r * 0.3, cv.y - y + r * 0.3) / max(r, 0.1)
    cv.put(m, EYE[2]); cv.put(m & (d < 0.85), EYE[3]); cv.put(m & (d < 0.5), EYE[4]); cv.put(m & ~shrink(m), EYE[1])
    if pupil: cv.put(disc(cv, x + r * 0.12, y + r * 0.15, max(0.8, r * 0.3)), OL)
    if r >= 2.5: dot(cv, x - r * 0.38, y - r * 0.38, EYE[5])
    return m

def clamp(cv, d, a, w=2.0, ln=1.6, base=3):
    """the family's one plate: a short chamfered steel band across a swell, a rivet at its middle"""
    m = P(cv, rot([(d, -w), (d + ln, -w + 0.3), (d + ln + 0.3, w - 0.3), (d, w)], a)); plate(cv, m, base=base, panel=False, ramp=ST)
    return m

def staple(cv, a, d, half=4.5, base=3):
    m = P(cv, rot([(d - half, -1.6), (d + half, -2.0), (d + half + 0.5, 1.6), (d - half, 1.9)], a)); plate(cv, m, base=base, panel=False, ramp=ST)
    x, y = rot([(d + 0.4, -0.2)], a)[0]; dot(cv, x, y, ST[5]); dot(cv, x + 1, y + 1, ST[0])
    return m

def slick(cv, skin, rng, n):
    """the wet: a top-light rim on the upper left of each swell, and n single pale glints on the lit bands"""
    hi = skin & ~shift(skin, 1, 1) & ~shift(skin, 2, 2)
    lit = np.all(cv.px[..., :3] == FD[8][:3], -1) | np.all(cv.px[..., :3] == FD[9][:3], -1)
    cv.put(hi & lit, FD[9])
    ys, xs = np.nonzero(shrink(skin, 1) & lit)
    for j in rng.choice(len(ys), min(len(ys), n), replace=False): cv.px[ys[j], xs[j]] = GLINT

def antibody(seed=114):
    """three curled flesh arms round a swollen hub, each ending in a steel clamp and a pair of steel hooks, an
    olive-gold eye in the hub; it spins (the game turns it on the art grid)"""
    rng = np.random.default_rng(seed); cv = Canvas(42, 42, 1.08)
    arms = np.zeros((cv.h, cv.w), bool)
    for i in range(3):
        a = -math.pi / 2 + i * TAU / 3; curl = 0.55
        bulbs = []; d = 5.4
        for k in range(5):
            r = 3.4 - k * 0.42; aa = a + curl * (k / 4) ** 1.6
            bulbs.append((math.cos(aa) * d, math.sin(aa) * d, r)); d += (r + r - 0.42) * 0.5
        arms |= mass(cv, bulbs, ramp=WET)
        tx, ty, tr = bulbs[-1]; aa = math.atan2(ty, tx); td = math.hypot(tx, ty) - 1.0
        clamp(cv, td, aa)
        for s_ in (-1, 1):
            hk = P(cv, rot([(td + 1.2, s_ * 0.5), (td + 3.4, s_ * 3.0), (td + 2.8, s_ * 4.2), (td + 2.2, s_ * 3.0), (td + 1.2, s_ * 1.5)], aa))
            cv.put(hk, ST[3]); cv.put(hk & ~shift(hk, 1, 1), ST[5]); cv.put(hk & ~shift(hk, -1, -1), ST[1])
    pust = [(math.cos(a_) * 5.6, math.sin(a_) * 5.6, 2.0) for a_ in np.arange(6) * TAU / 6 + 0.5]
    hub = mass(cv, [(0, 0, 5.8)] + pust, ramp=WET)
    cv.put(disc(cv, 0, 0.3, 3.1), FD[0]); eye(cv, 0, 0.3, 2.5)
    vein(cv, [(-1.5, -5.5), (-4, -3.5), (-5.5, -1)], hub); vein(cv, [(3.5, 3.5), (5, 1.5)], hub)
    slick(cv, arms | hub, rng, 4)
    outline(cv); return cv

def clot(seed=115):
    """a swollen clot of the family flesh, glossy lobes pressed round a sunk olive-gold eye and two smaller ones, held
    shut by three riveted steel staples (the antibody's clamp, longer)"""
    rng = np.random.default_rng(seed); cv = Canvas(52, 52)
    lobes = [(0, 0, 11.5), (-11, -7, 8.5), (10, -9, 8), (12, 6, 8.5), (-10, 9, 8.5), (1, 13, 7), (-2, -14, 6.5), (-15, 1, 6), (16, -1, 5.5)]
    body = mass(cv, lobes, ramp=WET)
    lo = body & ~shift(body, -2, -2); cv.put(lo & ~shift(body, -1, -1), FD[2])
    for (x, y) in ((-8, 17), (6, 19), (15, 13)): body |= mass(cv, [(x, y, 1.6), (x + 0.3, y + 2.2, 1.1)], ramp=WET)
    for (a, d) in ((-1.15, 11), (1.75, 11), (3.05, 12)): staple(cv, a, d)
    cv.put(disc(cv, 0, 0.5, 5.4), FD[0]); eye(cv, 0, 0.5, 4.4)
    for (x, y) in ((-10, -7), (11, 6)): cv.put(disc(cv, x, y, 3.1), FD[0]); eye(cv, x, y, 2.4)
    vein(cv, [(-4, -5), (-8, -10), (-13, -10)], body); vein(cv, [(4, 4), (9, 10), (8, 15)], body); vein(cv, [(5, -4), (10, -12)], body)
    slick(cv, body, rng, 3)
    outline(cv); return cv

def pustule(i):
    """Pat's pustule (Dec 5 Gemini design: a dome of packed bubbles in a ring of folded flesh; at rest, swollen on the
    beat before it fires, burst open, drained) redrawn on the art grid in the family's flesh: his painting held
    bubbles smaller than one art pixel, so a straight cut turned to speckle. Darker steps than the flying enemies, since
    it lies on the ground (Dec 5 Pat), three of the family's steel staples on its rim, an olive-gold light inside."""
    rng = np.random.default_rng(130 + i); cv = Canvas(36, 36)
    DARK = [FD[0], FD[1], FD[2], FD[3], FD[4], FD[5]]          # the rim's folds
    DOME = [FD[2], FD[4], FD[6], FD[7], FD[8], FD[9]] if i != 3 else [FD[1], FD[2], FD[4], FD[5], FD[6], FD[7]]
    sw = {0: 1.0, 1: 1.1, 2: 1.0, 3: 0.82}[i]
    folds = [(math.cos(a_) * 13.6, math.sin(a_) * 13.2 + 0.6, 3.0 + 0.4 * rng.random()) for a_ in np.arange(13) * TAU / 13 + 0.1]
    rim = mass(cv, folds + [(0, 0.6, 13.4)], ramp=DARK)
    cv.put(disc(cv, 0.2, 0, 11.6), FD[0])                    # the dark seam where the dome sits in the folds
    bub = [(0.4, -0.6, 4.8)] + [(math.cos(a_) * 7.4, math.sin(a_) * 7.2 - 0.2, 3.5 - 0.3 * (k % 2)) for k, a_ in enumerate(np.arange(8) * TAU / 8 + 0.2)]
    bub = [(x + rng.uniform(-0.4, 0.4), y + rng.uniform(-0.4, 0.4), r * sw) for (x, y, r) in bub]
    if i == 2: bub = [b for b in bub if math.hypot(b[0], b[1]) > 5]   # burst: the middle bubbles gone
    dome = np.zeros((cv.h, cv.w), bool)
    for (x, y, r) in sorted(bub, key=lambda b: b[1] + b[0] * 0.3):   # back to front, so lower bubbles sit over higher
        m = disc(cv, x, y, r); dome |= m
        cv.put(m, DOME[2]); cv.put(disc(cv, x - r * 0.25, y - r * 0.25, r * 0.72) & m, DOME[3])
        cv.put(disc(cv, x - r * 0.4, y - r * 0.4, r * 0.38) & m, DOME[4]); cv.put(m & ~shrink(m) & ~shift(m, 1, 1), DOME[1])
        cv.put(m & ~shrink(m) & shift(m, 1, 1), DOME[0]); dot(cv, x - r * 0.45, y - r * 0.5, DOME[5])
    if i == 1:   # swollen: the light shows through the middle bubble
        m = disc(cv, 0.4, -0.6, 2.2); cv.put(m, OV[3]); cv.put(disc(cv, -0.2, -1.2, 1.1), OV[5])
    if i == 2:   # burst open: a dark wet mouth, the olive-gold core in it, flecks thrown out past the rim
        cv.put(disc(cv, 0.3, -0.2, 6.6), FD[0]); cv.put(disc(cv, 0.3, -0.2, 5.6) & ~disc(cv, 0.3, -0.2, 4.6), FD[2]); eye(cv, 0.3, -0.2, 3.4, pupil=False)
        for _ in range(9):
            a_ = rng.uniform(0, TAU); d = rng.uniform(16.4, 17.6); dot(cv, math.cos(a_) * d, math.sin(a_) * d, FD[rng.integers(3, 7)])
    if i == 3:   # drained: the middle sunk to a dark pit
        cv.put(disc(cv, 0.3, -0.2, 3.4), FD[0]); cv.put(disc(cv, 0.3, -0.2, 3.4) & ~disc(cv, 0.8, 0.3, 3.0), FD[2])
    slick(cv, dome, rng, 3 if i < 3 else 0)
    for (an, d) in ((-2.35, 14.4), (-0.2, 14.6), (2.0, 14.4)): staple(cv, an, d, half=2.4, base=2)
    outline(cv); return cv

def valve(seed=116):
    """the heart valve that clamps in from the side: a flesh half-dome bulging right, the family's steel leaflets
    riveted over it, steel spikes along the rim, an olive-gold light at its lip (shape as tools/art/fx/stage35.py)"""
    rng = np.random.default_rng(seed); cv = Canvas(70, 88)
    dome = cv.cover(lambda X, Y: ((X + 32) / 52) ** 2 + (Y / 41) ** 2 <= 1) & cv.cover(lambda X, Y: X > -33)
    body = mass(cv, [(-24, -20, 22), (-24, 18, 22), (-12, 0, 26), (2, -18, 14), (2, 18, 14), (10, 0, 14)], dome, ramp=WET)
    for k, y in enumerate((-30, -10, 10, 30)):
        lf = cv.cover(lambda X, Y, y=y: ((X + 32) / 44) ** 2 + ((Y - y * 0.9) / 5) ** 2 <= 1) & dome & cv.cover(lambda X, Y: X < 6)
        plate(cv, lf, base=3 if k % 2 else 2, ramp=ST, panel=False); dot(cv, -2, y * 0.9, ST[5]); dot(cv, -1, y * 0.9 + 1, ST[0])
    for y in np.linspace(-32, 32, 6):
        x0 = -32 + 52 * math.sqrt(max(0, 1 - (y / 41) ** 2)) - 2
        plate(cv, P(cv, [(x0, y - 4), (x0 + 13, y), (x0, y + 4)]), base=4, ramp=ST, panel=False)
    eye(cv, 4, 0, 3, pupil=False)
    slick(cv, body, rng, 4)
    outline(cv); return cv

def glow(px):
    """the lights only (olive-gold steps 4-6), with a soft one-pixel halo, drawn additively by the game"""
    rgb = px[..., :3].astype(int); hit = np.zeros(px.shape[:2], bool)
    for c in OV[4:]: hit |= np.all(rgb == c[:3], -1)
    hit &= px[..., 3] > 0
    g = np.zeros_like(px); g[hit] = px[hit]
    im = Image.fromarray(g, 'RGBA'); hh = np.array(im.filter(ImageFilter.GaussianBlur(0.9))); hh[..., 3] = (hh[..., 3] * 0.7).astype(np.uint8)
    out = Image.fromarray(hh, 'RGBA'); out.alpha_composite(im); return out, hit.any()

def save(out, key, cv, scale, man, glow_too=True):
    im = Image.fromarray(cv.px, 'RGBA').resize((cv.w * 2, cv.h * 2), Image.NEAREST); im.save(os.path.join(out, key + '.png'))
    d = {'w': im.width / scale, 'h': im.height / scale, 'px': 0, 'py': 0} if scale else {'w': cv.w, 'h': cv.h}
    man[key] = d
    if glow_too:
        g, any_ = glow(cv.px)
        if any_: g.resize((cv.w * 2, cv.h * 2), Image.NEAREST).save(os.path.join(out, key + '_glow.png')); man[key + '_glow'] = dict(d)

if __name__ == '__main__':
    out = sys.argv[1]
    mp = os.path.join(out, 'manifest.json'); man = json.load(open(mp)) if os.path.exists(mp) else {}
    E = 2.6                                   # enemy png px per game unit (tools/art/fx/export.py)
    save(out, 'st_antibody', antibody(), E, man)
    # st_clot: from Pat's Gemini Clot now (tools/art/s4/gemini_clot.py, Dec 6 6:14 PM); clot() kept as the shape reference
    save(out, 'st_valve', valve(), E, man); man['st_valve'].update(px=-21.0, py=-0.12); man['st_valve_glow'].update(px=-21.0, py=-0.12)
    # s4_pus0-3: the family redraw stands in (Dec 6 6:28 PM Pat passed on his second Gemini Pustule; a new concept waits
    # on Gemini). tools/art/s4/gemini_pustule.py kept for that cut
    for i in range(4): save(out, 's4_pus%d' % i, pustule(i), 0, man, glow_too=False)
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    for k in ['st_antibody', 'st_valve']:
        a = np.asarray(Image.open(os.path.join(out, k + '.png')))
        print(k, len({tuple(c) for c in a[a[..., 3] > 0][:, :3]}), 'colours')
