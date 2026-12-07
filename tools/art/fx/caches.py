# GRAFT Stage 1 destructibles (Dec 7, Pat's "Yes" to the plan https://claude.ai/artifact/RyeR7VDjoK7ePRUJQ6j1Pa):
# the fleet supply pod (shoot it open), the vault (only a release cracks it) and the graft core they can hide.
# Drawn at z=1.3 so the game shows them the size the mock-ups showed. Writes st_pod0/1, st_vault0/1, st_core0-3
# (+ _glow: the lamps, the core and the lit iris) into art/pixel and the manifest (enemy scale, png/2.6).
#   python3 tools/art/fx/caches.py
import math, os, sys, json
from PIL import Image
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from possessed import (Canvas, plate, line, dot, disc, outline, shift, grow, shrink, OL, DARK, hx, STEEL, FLESH, poly_fn, sym, mass, lump, blob, save)
from layered import P, bead, thin_vein
AMB = [hx('#5a2a00'), hx('#b05a00'), hx('#ff9a1a'), hx('#ffb347')]
SKY = [hx('#141b2c'), hx('#2f62e8'), hx('#6aa8ff'), hx('#bfe2ff')]
Z = 1.3
GOLD = [hx(c) for c in ('#4a2a04', '#8a5208', '#c88a10', '#f4bc1c', '#ffe060', '#fffbd8')]

def lamp(cv, x, y, c=AMB):
    dot(cv, x, y, c[3]); dot(cv, x + 1, y, c[2]); dot(cv, x, y + 1, c[1])

def crack(cv, rng, x0, y0, a, n, mask):
    pts = [(x0, y0)]
    for i in range(n):
        a += rng.uniform(-0.7, 0.7); x0 += math.cos(a) * 2; y0 += math.sin(a) * 2; pts.append((x0, y0))
    line(cv, pts, OL, 1, mask)
    line(cv, [(x + 1, y + 1) for x, y in pts], FLESH[2], 1, mask & ~line(cv, pts, None, 1))
    return pts

def pod(dmg=0, seed=41):
    """Stage 1 supply pod: a fleet cargo canister falling nose-down, steel bands, tail fins, flesh in the seams"""
    rng = np.random.default_rng(seed); cv = Canvas(44, 62, Z)
    S = lambda pts: cv.cover(poly_fn(sym(pts)))
    # tail fins (top)
    for sx in (-1, 1):
        f = P(cv, [(sx * 4, -16), (sx * 14, -23), (sx * 15, -21), (sx * 11, -11), (sx * 6, -9)]); plate(cv, f, base=2, panel=False)
    tr = cv.cover(poly_fn(sym([(0, -24), (5, -24), (6, -21), (0, -21)]))); plate(cv, tr, base=1, panel=False)
    body = S([(0, -21), (6, -21), (9, -17), (10, -8), (10, 10), (8, 16), (4, 21), (0, 22)]); plate(cv, body, base=3)
    # nose cap
    nose = S([(0, 12), (8, 12), (8, 16), (4, 21), (0, 22)]); plate(cv, nose, base=2, panel=False)
    # three clamp bands
    for by in (-15, -3, 9):
        b = P(cv, [(-11.5, by), (11.5, by), (11.5, by + 2.6), (-11.5, by + 2.6)]) & grow(body); plate(cv, b, base=1, panel=False)
        for bx in (-8, 0, 8): dot(cv, bx, by + 1, STEEL[4])
    # hatch with a sky-blue status light (Stage 1's accent) and amber running lights
    h = P(cv, [(-5, -11), (5, -11), (5, -6), (-5, -6)]); plate(cv, h, base=2, panel=False, seam=True)
    lamp(cv, -1, -9, SKY); lamp(cv, -9, 3); lamp(cv, 8, 3)
    hullm = cv.solid.copy()
    # graft flesh swollen out of the band seams, veins creeping over one side
    mass(cv, [(-9.5, -2, 4.2), (-11.5, 1.5, 3.0), (-6.5, 1.5, 2.6), (-10, -6.5, 2.4), (9, 11, 3.0), (6.5, 13, 2.0), (7, -14, 2.0)], grow(hullm, 3))
    thin_vein(cv, [(-5, 3), (-3, 6), (-3.5, 9), (0, 12)], hullm); thin_vein(cv, [(-6, -5), (-3, -7), (0, -6)], hullm)
    thin_vein(cv, [(9, 9), (6, 6), (6.5, 1)], hullm)
    if dmg >= 1:
        m = cv.solid.copy() & shrink(cv.solid, 2)
        crack(cv, rng, -3, -4, 1.3, 6, m); crack(cv, rng, 4, 0, 2.2, 5, m); crack(cv, rng, 1, 13, -1.9, 4, m)
        # a dented band and a light gone dark
        dot(cv, 8, 3, AMB[0]); dot(cv, 9, 3, AMB[0])
        mass(cv, [(2, 5, 1.6), (-1, -6, 1.3)], m)
    outline(cv); return cv

def vault(dmg=0, seed=43):
    """the vault: an armoured fleet strongbox strapped shut and sealed with flesh; only a release cracks it"""
    rng = np.random.default_rng(seed); cv = Canvas(68, 68, Z)
    S = lambda pts: cv.cover(poly_fn(sym(pts)))
    box = S([(0, -22), (14, -22), (22, -14), (22, 14), (14, 22), (0, 22)]); plate(cv, box, base=2)
    lid = S([(0, -16), (10, -16), (16, -10), (16, 10), (10, 16), (0, 16)]); plate(cv, lid, base=3)
    # straps: two crossing heavy bands
    for sx in (-1, 1):
        st = P(cv, [(sx * 6, -23), (sx * 10, -23), (sx * 10, 23), (sx * 6, 23)]) & grow(box); plate(cv, st, base=1, panel=False)
        for y in (-19, -8, 8, 19): dot(cv, sx * 8, y, STEEL[4]); dot(cv, sx * 8 + 1, y + 1, STEEL[0])
    # the lock: a ring of amber lights round a dark iris
    ring = disc(cv, 0, 0, 6.5) & ~disc(cv, 0, 0, 4.2); plate(cv, ring, base=1, panel=False, seam=True)
    iris = disc(cv, 0, 0, 4.2); cv.put(iris, DARK)
    for k in range(8):
        a = k * math.pi / 4; lamp(cv, math.cos(a) * 5.3 - 0.5, math.sin(a) * 5.3 - 0.5)
    dot(cv, -1, -1, AMB[1]); dot(cv, 0, 0, AMB[0])
    # corner sky-blue tell-tales
    for (x, y) in ((-17, -17), (16, -17)): lamp(cv, x, y, SKY)
    hullm = cv.solid.copy()
    # flesh seals the lid seam on two sides, and a swelling at one corner
    mass(cv, [(-19, -10, 2.6), (-19.5, -5, 3.4), (-20, 1, 3.6), (-19, 6.5, 2.8), (-17.5, 11, 2.2), (17, 9, 3.4), (15, 14, 3.6), (11.5, 18, 3.0), (18, 4, 2.2)], grow(hullm, 3))
    thin_vein(cv, [(-16, 0), (-13, 3), (-13, 8), (-11, 12)], hullm); thin_vein(cv, [(-16, -8), (-13, -11), (-12, -15)], hullm); thin_vein(cv, [(12, 12), (12.5, 7), (11, 3)], hullm)
    if dmg >= 1:
        m = shrink(cv.solid, 2)
        crack(cv, rng, 0, -6, -1.6, 7, m); crack(cv, rng, 5, 3, 0.5, 7, m); crack(cv, rng, -4, 4, 2.4, 7, m)
        # the iris glows: the core shows through
        cv.put(disc(cv, 0, 0, 3.0), GOLD[3]); cv.put(disc(cv, -0.6, -0.6, 1.5), GOLD[5])
    outline(cv); return cv

def core(ph=0.0):
    """graft core: a faceted gold seed-heart in a thin amber cage; the pickup a vault or a lucky pod holds"""
    cv = Canvas(26, 26, Z)
    # four-lobed gem: diamond plus lobes
    gem = cv.cover(lambda X, Y: (np.abs(X) + np.abs(Y) <= 6.8 + 0.4 * math.sin(ph)) | ((X ** 2 + (Y + 1.5) ** 2) <= 14))
    cv.put(gem, GOLD[2])
    cv.put(gem & (cv.x + cv.y < -1.5), GOLD[3]); cv.put(gem & (cv.x + cv.y < -5), GOLD[4])
    cv.put(gem & (cv.x + cv.y > 3.5), GOLD[1])
    cv.put(gem & (np.abs(cv.x) < 0.6) & (cv.y > -4), GOLD[1])            # centre facet line
    cv.put(gem & ~shrink(gem), GOLD[0])
    dot(cv, -2.5, -3.5, GOLD[5]); dot(cv, -1.5, -3.5, GOLD[5]); dot(cv, -2.5, -2.5, GOLD[4])
    # a cage of two thin amber prongs top and bottom (it was grafted, after all)
    for sy in (-1, 1):
        line(cv, [(-2, sy * 7.5), (0, sy * 9), (2, sy * 7.5)], AMB[2])
    outline(cv); return cv

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
PIX = os.path.join(ROOT, 'art', 'pixel')
LIT = {tuple(c[:3]) for c in (AMB[2], AMB[3], SKY[2], SKY[3], GOLD[3], GOLD[4], GOLD[5])}

def glow(px, everything=False):
    """the glow layer: the lit lamps (and the whole core when it is the pickup), a soft halo round each"""
    from PIL import ImageFilter
    hit = (px[..., 3] > 0) & (everything | np.array([[tuple(p[:3]) in LIT for p in row] for row in px]))
    g = np.zeros_like(px); g[hit] = px[hit]
    im = Image.fromarray(g, 'RGBA'); h = np.array(im.filter(ImageFilter.GaussianBlur(0.9))); h[..., 3] = (h[..., 3] * 0.7).astype(np.uint8)
    out = Image.fromarray(h, 'RGBA'); out.alpha_composite(im); return out

def write(man, key, cv, all_glow=False):
    im = Image.fromarray(cv.px, 'RGBA').resize((cv.w * 2, cv.h * 2), Image.NEAREST); im.save(os.path.join(PIX, key + '.png'))
    d = {'w': im.width / 2.6, 'h': im.height / 2.6, 'px': 0.0, 'py': 0.0}; man[key] = d
    glow(cv.px, all_glow).resize(im.size, Image.NEAREST).save(os.path.join(PIX, key + '_glow.png')); man[key + '_glow'] = dict(d)

if __name__ == '__main__':
    mp = os.path.join(PIX, 'manifest.json'); man = json.load(open(mp))
    for d in (0, 1): write(man, f'st_pod{d}', pod(d)); write(man, f'st_vault{d}', vault(d))
    for i in range(4): write(man, f'st_core{i}', core(i * math.pi / 2), True)
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True); print('ok')
    # richer edges: split hard bands through the in-between family step (colour review, guide rule 7)
    import subprocess
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'art', 'reshade.py'), '--snap', 'st_pod', 'st_vault'], check=True)
