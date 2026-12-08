# Dreadnought chase: the breakable parts, as boxes on the hull sprite (art px, x0 y0 x1 y1, on dreadnought_chase_hull_v1).
# Gemini drew the damaged hull pixel for pixel over the clean one, so a part breaks by swapping its box clean -> wreck.
# Kinds that Gemini left whole in the damaged pictures borrow the wreck of a twin of the same design (WRECK_FROM).
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
GEN = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'art', 'gen')

BT = lambda x, y: (x, y, x + 80, y + 37)            # a big twin turret: 80 x 37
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
    'bridge': ('bridge', (168, 140, 376, 432)),
}
ACT = lambda k: 1 if PARTS[k][1][1] >= 1150 else 2 if PARTS[k][1][1] >= 560 else 3

def load():
    c = np.asarray(Image.open(os.path.join(GEN, 'dreadnought_chase_hull_v1.png')).convert('RGBA'))
    d0 = np.asarray(Image.open(os.path.join(GEN, 'dreadnought_chase_hull_dmg_v1.png')).convert('RGBA'))
    d = np.zeros_like(c); d[:d0.shape[0]] = d0
    return c, d

def changed(c, d, box):
    x0, y0, x1, y1 = box
    a, b = c[y0:y1, x0:x1].astype(int), d[y0:y1, x0:x1].astype(int)
    m = (a[..., 3] > 0) | (b[..., 3] > 0)
    return float(((np.abs(a - b).sum(2) > 90) & m).sum() / max(1, m.sum()))

if __name__ == '__main__':
    c, d = load()
    for k, (kind, box) in PARTS.items(): print(f'{k:10s} {kind:8s} act {ACT(k)} {box} changed {changed(c, d, box):.2f}')

# Gemini left these whole in the damaged pictures: they borrow the blown-out ring of a mid-deck twin (same design, same box)
WRECK_FROM = {'tt_l1': 'ut_l', 'tt_l2': 'ut_l', 'tt_r1': 'ut_r', 'tt_r2': 'ut_r'}

def wreck(c, d, k):
    x0, y0, x1, y1 = PARTS[k][1]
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
    for k, (kind, (x0, y0, x1, y1)) in PARTS.items(): w[y0:y1, x0:x1] = wreck(c, d, k)
    w = IG._reoutline(IG._cv(w)).px
    op = w[..., 3] > 0
    ink = op & (np.abs(w[..., :3].astype(int) - np.array(GD2.INK)).sum(2) < 12)
    lone = ink & ~ndimage.binary_dilation(op & ~ink, np.ones((3, 3), bool))
    w[lone] = 0
    return w

def export_sheet():
    c, d = load(); w = wrecked_hull(c, d)
    Image.fromarray(w).save(os.path.join(GEN, 'dreadnought_chase_wrecked_v1.png'))
    return c, w
