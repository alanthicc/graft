# Dec 3 (Pat): the Halo, the third ship (Options, SHIP), my own design that Pat picked ("Your ship after all!"): the
# jet lightly armoured (a nose sheath, shoulder plates, tail plates) inside two pairs of curved arcs that open round it
# like a targeting reticle, with short sensor tines. On focus the arcs swing forward and flatten into one crossbar
# across the nose, so the ship reads as a T (a hammerhead). Its gun is the lock-on gun.
# The game keeps the slot count per ring (3, 6, 9 a side), so each piece is cut into panels that grow from the hull
# outward: ring 0 is the nose sheath, the shoulder plate and the tail plate; ring 1 the inner arc (4) and the two side
# tines; ring 2 the outer arc (8) and its tine. Each panel has an open and a focused polygon with the same corners,
# blended at each fold step.
# Dec 4 (Pat): painted from his Gemini picture art/gen/ship_halo2_gemini.jpg (before: ship_halo_armored.jpg), its
# violet core glow made a dark opening where the jet's core sits and its drawn flames removed (clean_pic()).
# The picture is framed on the jet's core (CORE_Y), so the plates' shapes are traced with the core at (0, -4) and
# moved down by DY.
# Writes art/pixel/sh_lp{lv}_{p}, sh_lpm{lv}_{p}, sh_lpr_{p} with manifest entries, and src/game/06c4-halo-plates.js.
# Run from the repo root: python3 tools/art/fx/lancer/halo.py
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import numpy as np
from PIL import Image
import armour5 as A
import gemini_plates as GP
import gemini_heliostat as GHS
from mutate_plates import mutate, kind_of
from rival import recolor
from possessed import hx
ROOT = os.path.join(HERE, '..', '..', '..', '..'); OUT = os.path.join(ROOT, 'art', 'pixel'); GEN = os.path.join(ROOT, 'art', 'gen')
PIC = os.path.join(GEN, 'ship_halo2_gemini.jpg')   # Dec 4: Pat's second Halo picture (rings, cross blocks, pods)
A.CW, A.CH = 104, 120; A.TRIM = hx('#ff5a6e'); A.BEAD = False
U = 35.652173913043484 / 41; OX, OY = 0.087, -2.511; LV = 6
# framed at 12 picture pixels a texel (as the Gull), the core (446, 568) on the jet's core (0, -4)
PPT = 12.0
CORE_Y = 2.9   # the jet's core in plate texels (the player's origin)
DY = CORE_Y + 4   # the outlines below were traced with the core at (0, -4); they are moved down by DY
V0 = 568 - CORE_Y * PPT   # the picture row at texel y = 0
BOX = (104 - 448 / PPT * 2, 120 - V0 / PPT * 2, 104 + (896 - 448) / PPT * 2, 120 + (1200 - V0) / PPT * 2); GP.BOX = BOX   # blade_paint reads GP.BOX

def lp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def mid(a, b): return lp(a, b, 0.5)
def span(q, n):
    """a quad a, b, c, d whose edges a-b and d-c run out along its length, cut into n panels from a-d outward"""
    a, b, c, d = q; out = []
    for k in range(n):
        t0, t1 = k / n, (k + 1) / n
        out.append([lp(a, b, t0), lp(a, b, t1), lp(d, c, t1), lp(d, c, t0)])
    return out
def fin(p, n):
    """the 5-corner fin (base a0, b0; sides up to a1, b1; tip) cut into n - 1 panels along the sides and its tip"""
    a0, b0, b1, tip, a1 = p
    return span([a0, a1, b1, b0], n - 1) + [[a1, tip, b1]]
def grid(q):
    """a quad cut 2 x 2"""
    a, b, c, d = q; m = lambda u, v: lp(lp(a, b, u), lp(d, c, u), v)
    return [[m(u, v), m(u + .5, v), m(u + .5, v + .5), m(u, v + .5)] for u in (0, .5) for v in (0, .5)]

# open / focused outlines from the Halo T sketch (ship texels, x right, y down, right side only)
def xf(poly, pos, ang):
    a = math.radians(ang); c, s = math.cos(a), math.sin(a)
    return [(pos[0] + x * c - y * s, pos[1] + x * s + y * c) for x, y in poly]
def spike(w, L, tip=3): return [(-w / 2, 0), (w / 2, 0), (w / 2, -L + tip), (0, -L), (-w / 2, -L + tip)]
def arcq(c, r0, r1, a0, a1, n):
    """an arc cut into n quads from angle a0 to a1 (degrees): outer edge, then inner"""
    P = lambda r, a: (c[0] + r * math.cos(math.radians(a)), c[1] + r * math.sin(math.radians(a)))
    out = []
    for k in range(n):
        b0, b1 = a0 + (a1 - a0) * k / n, a0 + (a1 - a0) * (k + 1) / n
        out.append([P(r0, b0), P(r1, b0), P(r1, b1), P(r0, b1)])
    return out
# Dec 4 (Pat's second Halo picture, ship_halo2_gemini.jpg): traced on the picture at 12 px a texel. A long nose sheath,
# a centre shoulder panel with two arms (the cross blocks beside the core), the rear engine pods, an inner ring (4)
# and a thick outer ring (8) round the core, and the small pod off each upper ring tip. Focus still folds the rings
# forward into the crossbar of the T and pulls the cross blocks in.
def tuck(poly, x0, k, dy=0): return [(x0 + (x - x0) * k, y + dy) for x, y in poly]
NSH_O = [(0, -51), (3.2, -48), (4.3, -40), (4.6, -29), (4.6, -16), (0, -14)]   # down the spine to the core socket
NSH = (NSH_O, [(x, y - 3) for x, y in NSH_O])
SHL_O = [(7.5, -15), (16.5, -15), (17, 8), (15.5, 15), (12, 15), (9.5, 7), (7.5, 1)]
SHL = (SHL_O, tuck(SHL_O, 7, 0.6))
TLP_SRC = [(4, 12), (8, 13), (9.5, 20), (9.5, 34), (7, 37.5), (4.5, 36)]   # the engine pod as drawn
# the picture's jet is longer than the game's: the pods are painted from the whole drawn pod but squashed so they
# end at the jet's own engines, where the game's flames come out
TLP_O = [(x, 12 + (y - 12) * 0.55) for x, y in TLP_SRC]
TLP = (TLP_O, tuck(TLP_O, 4, 0.75))
TF_O = [(16, -15.5), (16, -10), (22.5, -11.5), (23.3, -13.5), (22.5, -15.8)]
TB_O = [(16, 1), (16, 7.5), (21.5, 8.5), (22.8, 5), (22, 1.5)]
TINE_F = (TF_O, tuck(TF_O, 7, 0.55, -2))
TINE_B = (TB_O, tuck(TB_O, 7, 0.55))
TINE_O = (xf(spike(4, 9, 3), (27, -33.5), 72), xf(spike(4, 8, 3), (17, -27.5), 75))
# the rings: open round the core, then folded forward and flat into the crossbar (a very wide arc centred far below)
INNER = (((0, -4), 21.5, 26, -60, 42), ((0, 34), 54.5, 58.5, -90, -78))
OUTER = (((0, -4), 30.5, 36, -72, 50), ((0, 34), 60, 64.5, -90, -75))
def panels(f):
    """the 18 entries (layer, polygon, root) at fold f: ring 0, then ring 1, then ring 2, each from the hull out"""
    g = f * f * (3 - 2 * f)
    def at(pair): return [(x, y + DY) for x, y in (lp(a, b, g) for a, b in zip(*pair))]
    def arcs(pair, n): return [at(pr) for pr in zip(arcq(*pair[0], n), arcq(*pair[1], n))]
    def root(q): return mid(q[0], q[-1])
    nose = at(NSH)
    out = [(0, nose, (1.0, lp(nose[3], nose[2], 0.3)[1]))]
    out += [(0, at(SHL), root(at(SHL))), (0, at(TLP), root(at(TLP)))]
    out += [(1, q, root(q)) for q in arcs(INNER, 4)]
    out += [(1, at(TINE_F), mid(*at(TINE_F)[:2])), (1, at(TINE_B), mid(*at(TINE_B)[:2]))]
    out += [(2, q, root(q)) for q in arcs(OUTER, 8)]
    out += [(2, at(TINE_O), mid(*at(TINE_O)[:2]))]
    assert [l for l, _, _ in out] == [0] * 3 + [1] * 6 + [2] * 9
    return out

def clean_pic():
    """Pat's picture with the magenta keyed out, the drawn engine flames removed (the game draws its own) and the
    violet glow in the core turned into a dark opening (the game's own red core sits there)"""
    a = np.array(Image.open(PIC).convert('RGB')).astype(int); H, W, _ = a.shape
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; yy, xx = np.mgrid[0:H, 0:W]
    ok = ~((r > 150) & (b > 150) & (g < 110))
    violet = (b > g + 45) & (r > g + 20)
    ok &= ~((yy > 1040) & (violet | ((r > 200) & (b > 200))))
    o = a.copy()
    o[631:664, 420:480] = o[680:681, 420:480]                  # the spine, continued up to the socket over the drip
    for y in range(596, 631): o[y, 433:467] = o[y, 428]         # close the socket ring where the drip cut it
    e = ((xx - 449) / 38.0) ** 2 + ((yy - 560) / 50.0) ** 2
    core = ((e < 1.12) & (b > g + 12) & (yy < 631)) | (e < 1.0)
    t = np.clip(np.sqrt(e), 0, 1)[..., None] ** 3
    o[core] = (np.array([10, 12, 20]) * (1 - t[core]) + np.array([34, 36, 50]) * t[core]).astype(int)
    halo = (e < 1.5) & (b > g + 30) & (yy < 631) & ~core
    o[halo] = (22, 24, 34)
    ok[631:664, 420:480] = True; ok[596:631, 433:467] = True; ok[core | halo] = True
    ok &= ~((o[..., 0] > 180) & (o[..., 2] > 180) & (o[..., 1] < 150))   # pink fringe at the keyed edge
    R, G, B = o[..., 0], o[..., 1], o[..., 2]
    fringe = ok & (G < 30) & (R > 30) & (B > 30) & (np.abs(R - B) < 50)   # the dark outline, tinted by the magenta behind it
    o[fringe] = (12, 12, 24)
    return o, ok
def source():
    a, ok = clean_pic(); a = a.astype(np.int64); ok = GP.trim_rim(a, ok)
    S = np.zeros((a.shape[0] + 1, a.shape[1] + 1, 3), np.int64); N = np.zeros((a.shape[0] + 1, a.shape[1] + 1), np.int64)
    S[1:, 1:] = np.cumsum(np.cumsum(a * ok[..., None], 0), 1); N[1:, 1:] = np.cumsum(np.cumsum(ok, 0), 1)
    return S, N, a.shape[1] / (BOX[2] - BOX[0]), a.shape[0] / (BOX[3] - BOX[1])

def render(i, f):
    A.use(panels(f)); A.POST = None
    cv = A.draw({i}, 'gun', ship=False)
    a = cv.px[..., 3] > 0; ys, xs = np.nonzero(a); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    im = np.array(Image.fromarray(cv.px[y0:y1 + 1, x0:x1 + 1], 'RGBA').resize(((x1 - x0 + 1) * 2, (y1 - y0 + 1) * 2), Image.NEAREST))
    return im, (2 * x0, 2 * y0), [tuple(q) for q in A.PL[i][1]], cv.w, cv.h, (x0, x1, y0, y1)

# Dec 3 (Pat): "paint it to match the jet like the others". Gemini drew the arcs a neutral gunmetal; every steel pixel
# is moved onto the Lancer's blue steel at the same brightness (its plates match the jet), keeping the cyan lights and
# the red trim as they are.
def jet_ramp():
    import glob
    px = []
    for fn in glob.glob(os.path.join(OUT, 'sv_lp*_*.png')):
        if 'lpm' in fn or 'lpr' in fn: continue
        a = np.array(Image.open(fn).convert('RGBA')).reshape(-1, 4); px.append(a[a[:, 3] > 200, :3])
    p = np.concatenate(px).astype(np.float64); keep = ~accent(p); p = p[keep]
    L = p.mean(1); xs, ys = [], []
    for lo in range(0, 256, 6):
        m = (L >= lo) & (L < lo + 6)
        if m.sum() > 20: xs.append(L[m].mean()); ys.append(p[m].mean(0))
    xs = np.array(xs); ys = np.array(ys)
    return np.stack([np.interp(np.arange(256), xs, ys[:, c]) for c in range(3)], 1)
def accent(p):
    r, g, b = p[..., 0].astype(int), p[..., 1].astype(int), p[..., 2].astype(int)
    return ((g - r > 55) & (b - r > 55)) | ((r - np.maximum(g, b)) > 45)
RAMP = None
def match_jet(out):
    global RAMP
    if RAMP is None: RAMP = jet_ramp()
    o = out.copy(); a = o[..., 3] > 0; rgb = o[..., :3].astype(np.float64)
    m = a & ~accent(o[..., :3])
    L = np.clip(rgb.mean(2), 0, 255).astype(int)
    o[m, :3] = np.clip(RAMP[L[m]], 0, 255).astype(np.uint8)
    return o

# Dec 3 (Pat): "make sure all the ships have different trim colors". The Lancer keeps cyan, so the Halo's lights
# (Gemini painted them cyan too) turn violet: each cyan pixel keeps its brightness and saturation, its hue moves.
VIOLET_H = 0.75
def violet(out):
    import colorsys
    o = out.copy(); r, g, b = (o[..., k].astype(int) for k in range(3))
    m = (o[..., 3] > 0) & (g - r > 40) & (b - r > 40)
    for y, x in zip(*np.nonzero(m)):
        h, sat, v = colorsys.rgb_to_hsv(*(o[y, x, :3] / 255.0))
        o[y, x, :3] = [round(c * 255) for c in colorsys.hsv_to_rgb(VIOLET_H, min(1, sat * 0.9), v)]
    return o

def main():
    src = source(); man = json.load(open(os.path.join(OUT, 'manifest.json')))
    for k in [k for k in man if k.startswith('sh_lp')]: del man[k]
    data = []
    for lv in range(LV):
        f = lv / (LV - 1); rows = []
        for i in range(36):
            _, _, p0, _, _, _ = render(i, 0)
            if i // 2 == 2: p0 = [(x, y + DY) for x, y in TLP_SRC] if i % 2 == 0 else [(-x, y + DY) for x, y in TLP_SRC][::-1]   # the tail plate paints from the whole pod
            im, c, p, cw, ch, (x0, x1, y0, y1) = render(i, f)
            im[..., 3] = np.where(GP.flesh(im), 255, im[..., 3]); im[GP.flesh(im), :3] = (90, 100, 116)   # no flesh roots: the Halo's plates lock on clean
            out = violet(GP.blade_paint(im, c, p, cw, ch, p0, src))
            name = 'sh_lp%d_%d' % (lv, i); Image.fromarray(out, 'RGBA').save(os.path.join(OUT, name + '.png'))
            cxT = (x0 + x1 + 1) / 2 - cw / 2; cyT = (y0 + y1 + 1) / 2 - ch / 2
            man[name] = {'w': out.shape[1] / 2.3, 'h': out.shape[0] / 2.3, 'px': round(-(OX + cxT * U), 3), 'py': round(-(OY + cyT * U), 3)}
            mutate(Image.fromarray(out, 'RGBA'), kind_of(i)).save(os.path.join(OUT, 'sh_lpm%d_%d.png' % (lv, i))); man['sh_lpm%d_%d' % (lv, i)] = dict(man[name])
            if lv == 0: recolor(Image.fromarray(out, 'RGBA')).save(os.path.join(OUT, 'sh_lpr_%d.png' % i)); man['sh_lpr_%d' % i] = dict(man[name])
            l, q, r = A.PL[i]
            cx = sum(x for x, _ in q) / len(q); cy = sum(y for _, y in q) / len(q)
            area = abs(sum(q[j][0] * q[j - 1][1] - q[j - 1][0] * q[j][1] for j in range(len(q)))) / 2
            bx, by = r[0] * 0.75 + cx * 0.25, r[1] * 0.75 + cy * 0.25
            g = lambda x, y: [round(OX + x * U, 2), round(OY + y * U, 2)]
            rows.append(g(cx, cy) + g(bx, by) + g(*r) + [round(max(1.0, math.sqrt(area / math.pi) * U), 2)])
        data.append(rows)
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    import jetpaint; jetpaint.finish('sh', kind_of)   # every ship's steel matches the jet's
    js = ('// ---------- the Halo armour: plate data (generated by tools/art/fx/lancer/halo.py; do not edit) ----------\n'
          '// LP_H[level][plate] = [centre x, y, bead x, y, root x, y, radius], laid out like LP (06c-lancer-plates.js).\n'
          'const LP_H = %s;\n' % json.dumps(data, separators=(',', ':')))
    open(os.path.join(ROOT, 'src', 'game', '06c4-halo-plates.js'), 'w').write(js)
    print('painted', 36 * LV, 'halo plates')

if __name__ == '__main__': main()
