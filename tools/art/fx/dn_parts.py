# Dreadnought chase: the breakable parts, as boxes on the hull sprite (art px, x0 y0 x1 y1, on dreadnought_chase_hull_v1).
# Gemini drew the damaged hull pixel for pixel over the clean one, so a part breaks by swapping its box clean -> wreck.
# Kinds that Gemini left whole in the damaged pictures borrow the wreck of a twin of the same design (WRECK_FROM).
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
GEN = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'art', 'gen')

BT = lambda x, y: (x, y, x + 80, y + 57)            # a big twin turret: 80 x 57 (dome and barrels whole)
ST = lambda x, y: (x, y, x + 36, y + 24)            # a small twin turret
PARTS = {
    # act 1: the engines (the chase starts behind the ship)
    'wing_l': ('wing', (0, 1428, 72, 1558)), 'wing_r': ('wing', (470, 1428, 542, 1558)),
    'nac_out_l': ('nacelle', (68, 1372, 150, 1612)), 'nac_out_r': ('nacelle', (392, 1372, 474, 1612)),
    'nac_in_l': ('nacelle', (148, 1428, 232, 1652)), 'nac_in_r': ('nacelle', (312, 1428, 396, 1652)),
    'tt_l1': ('turret', BT(92, 1204)), 'tt_l2': ('turret', BT(92, 1261)),
    'tt_r1': ('turret', BT(370, 1204)), 'tt_r2': ('turret', BT(370, 1261)),
    'citadel': ('citadel', (224, 1282, 322, 1412)),
    'tst_l': ('small', (168, 1358, 214, 1402)), 'tst_r': ('small', (330, 1358, 376, 1402)),
    # act 2: the gun decks
    'ut_l': ('turret', BT(92, 663)), 'ut_r': ('turret', BT(370, 663)),
    'us_l': ('small', ST(176, 676)), 'us_r': ('small', ST(332, 676)),
    'uvent': ('windows', (222, 666, 322, 712)),
    'pit_l1': ('pit', (134, 776, 180, 824)), 'pit_l2': ('pit', (134, 836, 180, 884)),
    'pit_r1': ('pit', (364, 776, 410, 824)), 'pit_r2': ('pit', (364, 836, 410, 884)),
    'hatch': ('hatch', (234, 770, 308, 876)),
    'lt_l1': ('turret', BT(92, 943)), 'lt_l2': ('turret', BT(92, 1000)),
    'lt_r1': ('turret', BT(370, 943)), 'lt_r2': ('turret', BT(370, 1000)),
    'ls_l': ('small', ST(176, 1019)), 'ls_r': ('small', ST(332, 1019)),
    'lvent': ('windows', (226, 938, 320, 992)),
    # act 3: the bow
    'bt_l': ('turret', BT(92, 464)), 'bt_r': ('turret', BT(370, 464)),
    'bs_l1': ('small', ST(174, 416)), 'bs_l2': ('small', ST(174, 448)), 'bs_l3': ('small', ST(174, 477)),
    'bs_r1': ('small', ST(334, 416)), 'bs_r2': ('small', ST(334, 448)), 'bs_r3': ('small', ST(334, 477)),
    'bridge': ('bridge', (168, 140, 376, 415)),       # ends above the bow's small guns, which break on their own
}
ACT = lambda k: 1 if PARTS[k][1][1] >= 1150 else 2 if PARTS[k][1][1] >= 560 else 3

def load():
    c = np.asarray(Image.open(os.path.join(GEN, 'dreadnought_chase_hull_v1.png')).convert('RGBA'))
    d0 = np.asarray(Image.open(os.path.join(GEN, 'dreadnought_chase_hull_dmg_v1.png')).convert('RGBA'))
    d = np.zeros_like(c); d[:d0.shape[0]] = d0
    # Dec 8 Pat: the nozzle bells get their mouths back and lose the dark smudges beside them (dn_bells.py)
    sys.path.insert(0, os.path.dirname(__file__)); import dn_bells as DB
    return DB.fix(c), DB.fix(d)

def changed(c, d, box):
    x0, y0, x1, y1 = box
    a, b = c[y0:y1, x0:x1].astype(int), d[y0:y1, x0:x1].astype(int)
    m = (a[..., 3] > 0) | (b[..., 3] > 0)
    return float(((np.abs(a - b).sum(2) > 90) & m).sum() / max(1, m.sum()))

if __name__ == '__main__':
    c, d = load()
    for k, (kind, box) in PARTS.items(): print(f'{k:10s} {kind:8s} act {ACT(k)} {box} changed {changed(c, d, box):.2f}')

# Gemini left these whole in the damaged pictures: they borrow the blown-out ring of a mid-deck twin (same design, same box)
WRECK_FROM = {'tt_l1': 'ut_l', 'tt_l2': 'ut_l', 'tt_r1': 'ut_r', 'tt_r2': 'ut_r', 'bt_l': 'ut_l', 'bt_r': 'ut_r'}
# Gemini left the small guns and the citadel whole too (and they have no twin that broke): they get a blasted crater cut
# into their own shape, a scorched rim stepped down the shared grey ramp, and the hull's insides show through (dn_interior)
CRATER = {'small': 2, 'citadel': 9}

def crater(px, m, depth, seed):
    from scipy import ndimage
    sys.path.insert(0, os.path.dirname(os.path.dirname(__file__))); import onramps as O
    G = np.array(O.FAM['grey'], float)
    rng = np.random.default_rng(seed)
    dist = ndimage.distance_transform_edt(np.pad(m, 1))[1:-1, 1:-1]
    wob = ndimage.gaussian_filter(rng.normal(0, 1, m.shape), 1.6); wob *= 2.2 / max(1e-6, np.abs(wob).max())
    hole = m & (dist > depth + wob)
    rim = m & ~hole & (dist > depth + wob - 4) & (px[..., 3] > 0)
    out = px.copy()
    # scorch: each rim pixel steps down the grey ramp, more the nearer the hole, with a few soot flecks further out
    i = np.argmin(((out[..., :3][..., None, :].astype(float) - G[None, None]) ** 2).sum(-1), axis=-1)
    step = np.clip((dist - (depth + wob - 4)), 0, 4).astype(int) + (rng.random(m.shape) < 0.25)
    j = np.clip(i - step - 1, 0, len(G) - 1)
    out[rim, :3] = G[j[rim]].astype(np.uint8)
    out[hole] = 0
    return out

def wreck(c, d, k):
    x0, y0, x1, y1 = PARTS[k][1]
    kind = PARTS[k][0]
    if kind in CRATER and k not in WRECK_FROM:
        return crater(c[y0:y1, x0:x1], _shape(kind, k, x1 - x0, y1 - y0), CRATER[kind], seed=sum(map(ord, k)))
    if k not in WRECK_FROM: return d[y0:y1, x0:x1].copy()
    u0, v0, u1, v1 = PARTS[WRECK_FROM[k]][1]
    a, b = c[v0:v1, u0:u1].astype(int), d[v0:v1, u0:u1]
    m = (np.abs(a - b.astype(int)).sum(2) > 60) & (b[..., 3] > 0)
    from scipy import ndimage
    m = ndimage.binary_dilation(m, iterations=1) & (b[..., 3] > 0)
    out = c[y0:y1, x0:x1].copy(); out[m] = b[m]
    out[(a[..., 3] > 0) & (b[..., 3] == 0)] = 0        # barrels that stuck out past the hull are gone too
    return out

def wrecked_hull(c, d):
    # every part broken at once, one ink outline round the new silhouette (barrels gone, nacelles torn), specks out;
    # the game crops each part's wreck from this, so cut edges are inked
    sys.path.insert(0, os.path.dirname(__file__)); sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
    import import_gen as IG
    import gemini_drone2 as GD2
    from scipy import ndimage
    w = c.copy()
    for k, (kind, (x0, y0, x1, y1)) in PARTS.items():
        m = mask(k); w[y0:y1, x0:x1][m] = wreck(c, d, k)[m]       # the wreck stays inside the part's own shape
    w = IG._reoutline(IG._cv(w)).px
    op = w[..., 3] > 0
    ink = op & (np.abs(w[..., :3].astype(int) - np.array(GD2.INK)).sum(2) < 12)
    lone = ink & ~ndimage.binary_dilation(op & ~ink, np.ones((3, 3), bool))
    w[lone] = 0
    # the outline and speck passes may only touch the broken parts : the rest stays clean
    near = np.zeros(w.shape[:2], bool)
    for k, (kind, (x0, y0, x1, y1)) in PARTS.items(): near[y0:y1, x0:x1] |= mask(k)
    w[~near] = c[~near]
    w[c[..., 3] == 0] = 0                               # and nothing grows into the sky round a live part
    # Dec 8 Pat: no sky through a broken part; the holes inside the hull show its insides (dn_interior.py)
    import dn_interior as DI
    return DI.fill(w, mask=DI.holes(w) & near & (c[..., 3] > 0))   # only holes a broken part opened

def export_sheet():
    c, d = load(); w = wrecked_hull(c, d)
    Image.fromarray(w).save(os.path.join(GEN, 'dreadnought_chase_wrecked_v1.png'))
    return c, w

# Dec 8 Pat ("precision cut around the destructable elements"): each part is its own shape, drawn per design from the
# hull's ink lines (left-hand side; right-hand parts mirror). Outside it the hull stays as it is whether the part
# lives or dies, so a struck part lifts and shakes on its own outline, never as a box.
def _shape(kind, k, w, h):
    from PIL import Image, ImageDraw
    m = Image.new('L', (w, h), 0); D = ImageDraw.Draw(m)
    P = lambda pts: D.polygon(pts, fill=255)
    R = lambda x0, y0, x1, y1: D.rectangle((x0, y0, x1, y1), fill=255)
    if kind == 'turret':                                 # dome ring + two barrels + their breeches
        D.ellipse((60 - 26, 27 - 26, 60 + 26, 27 + 26), fill=255)
        R(1, 12, 48, 21); R(1, 28, 48, 37); R(27, 11, 50, 37)
    elif kind == 'small' and w == 46:                    # the stern's taller twin gun
        R(0, 9, 36, 19); R(0, 32, 36, 43); R(8, 15, 33, 36); D.rounded_rectangle((18, 5, 45, 44), 5, fill=255)
    elif kind == 'small':
        R(0, 5, 23, 12); R(0, 14, 23, 21); D.rounded_rectangle((18, 1, 35, 23), 3, fill=255)
    elif kind == 'citadel':
        D.rounded_rectangle((2, -12, 94, 129), 20, fill=255)
    elif kind == 'pit':
        D.rounded_rectangle((1, 1, 45, 47), 9, fill=255)
    elif kind == 'windows' and w == 100:
        P([(2, 15), (12, 5), (86, 5), (97, 14), (97, 44), (78, 44), (62, 28), (35, 28), (19, 44), (2, 44)])
    elif kind == 'windows':
        P([(5, 10), (13, 3), (30, 3), (37, 11), (52, 11), (61, 3), (79, 3), (85, 10), (85, 46), (78, 53), (62, 53),
           (53, 41), (37, 41), (29, 53), (12, 53), (5, 46)])
    elif kind == 'hatch':
        P([(19, 2), (56, 2), (71, 19), (71, 87), (56, 104), (19, 104), (2, 87), (2, 19)])
    elif kind == 'nacelle' and 'out' in k:
        R(0, 0, 63, h)
    elif kind == 'nacelle':
        P([(10, 0), (64, 0), (66, 150), (72, 190), (72, h), (6, h), (4, 160), (2, 72), (8, 28)])
    elif kind == 'wing':
        P([(0, 50), (71, -2), (71, 30), (67, 36), (67, 111), (54, 113), (0, 130)])
    else:
        R(0, 0, w, h)
    a = np.asarray(m) > 0
    return a[:, ::-1] if '_r' in k else a

def mask(k, c=None):
    from scipy import ndimage
    kind, (x0, y0, x1, y1) = PARTS[k]
    a = _shape(kind, k, x1 - x0, y1 - y0)
    return ndimage.binary_dilation(a, iterations=1) if kind != 'bridge' else a
