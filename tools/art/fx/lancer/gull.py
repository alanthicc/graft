# Dec 2 (Pat): the Gull, a second ship to pick in Options (SHIP). Its armour grows in the gull-arrowhead shape Pat
# picked from the ship sketches (G2): a short nose cone that slides forward on focus, thick stealth-bomber wing roots,
# forward gull blades with forward fins at their tips, and plates by the engines. On focus every piece folds back
# into a slender arrowhead.
# The game keeps the Lancer's slot count per ring (3, 6, 9 a side), so each piece is cut into panels that grow from
# the hull outward: ring 0 is the nose cone and the wing root (2 panels); ring 1 the gull blade (4) and the engine pods
# (2); ring 2 the tip fin (5) and the flank plates by the engines (4). Each panel has an open and a focused polygon
# with the same corners, blended at each fold step.
# Painted from Pat's Gemini picture art/gen/ship_gull3_gemini.jpg (before: ship_gull2_gemini.jpg, ship_gull_gemini.jpg).
# Dec 4 (Pat): fully encased but for the core, so the game draws all its rings over the hull (06d-lancer-armour.js).
# Writes art/pixel/sg_lp{lv}_{p}, sg_lpm{lv}_{p}, sg_lpr_{p} with manifest entries, and src/game/06c2-gull-plates.js.
# Run from the repo root: python3 tools/art/fx/lancer/gull.py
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
PIC = os.path.join(GEN, 'ship_gull3_gemini.jpg')
A.CW, A.CH = 104, 120; A.TRIM = hx('#ff5a6e'); A.BEAD = False
U = 35.652173913043484 / 41; OX, OY = 0.087, -2.511; LV = 6
BOX = GP.BOX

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

# Dec 3 (Pat: "the Lancer is bigger and better designed than the other ships"): redrawn to Pat's second Gemini picture,
# art/gen/ship_gull2_gemini.jpg, made from the Lancer's picture and the first Gull picture. On the plate canvas BOX it
# stands as tall as the Lancer: a long segmented nose, thick wing roots edged in gold, arms out to raised wingtip pods,
# gold-edged plates under the wings and long tail booms. The game draws its own thrusters, so the drawn flames and the
# glow inside the core are left off (no plate covers them).
# open / focused outlines (ship texels, x right, y down, right side only); picture pixel (u, v) is texel
# (u * 0.0837 - 37.5, v * 0.0833 - 49)
# Dec 4 (Pat): redrawn again to Pat's third Gemini picture, art/gen/ship_gull3_gemini.jpg (same framing as the second),
# and fully grafted the armour now encases the whole jet but the core: a belly plate runs from under the core down
# between the tail booms, and the flank plates under the wings reach down to the booms, so no jet shows through.
# The booms grow swept rear fins. Slots per side stay 3 / 6 / 9.
NOSE = ([(0, -49.5), (5, -45), (8.8, -36), (9, -14), (0, -9)], [(0, -54), (3, -48), (5.5, -36), (7, -20), (0, -15)])
ROOTW = ([(4.6, -7.8), (22.3, 1.2), (22.5, 7.5), (6, 9.5)],   # top edge on the gold trim (Dec 4), so no dark frame above it
         [(4, -18), (10, -3), (12.5, 7), (5, 0)])
BLADE = ([(21, -5), (31, -8.5), (34.5, 0.5), (22, 6)], [(2.3, -38), (6.5, -28), (10, -10), (4.5, -19)])
POD = ([(7, 17), (7.5, 43), (12.5, 43), (13, 17)], [(5.5, 17), (6, 46), (8.5, 46), (9.5, 17)])
# Dec 4 (Pat: "copy and flip upside down the panels above and paste them there. And give the center piece the same
# fine detail and lines as the rest of the model"): the picture is first built up (composite()) with the shoulder panels
# copied upside down below themselves and a keel cut from the nose's own plating; the belly and flank plates are
# traced on that.
# The belly starts below the jet's core (texel 2.9), so the core stays open between the shoulders.
BELLY = ([(0, 9), (4.6, 9), (5, 9.6), (4.7, 21.5), (0, 25.8)], [(0, 8), (3.6, 8), (4, 8.6), (3.8, 20), (0, 24)])
# Dec 2 (Pat: a grey piece hung off the nose in focus): folded, the fins tuck in under the nose cone, not past its tip
FIN = ([(30, -5), (36, -5), (36, -15.5), (33.5, -18.5), (30.5, -16)], [(0.3, -44), (1.2, -40), (2.6, -32), (2.2, -29.5), (0.7, -34)])
TAIL = ([(12.5, 26.5), (26, 35.5), (25.5, 40.5), (12.5, 34)], [(8, 26), (10.5, 36), (9.5, 40), (7.5, 33)])
FLANK = ([(4.2, 9.3), (6, 28.5), (24.4, 17.4), (23.8, 9.3)], [(4, 8.5), (5, 26), (12, 18), (12.5, 8.5)])
def panels(f):
    """the 18 entries (layer, polygon, root) at fold f: ring 0, then ring 1, then ring 2, each from the hull out"""
    g = f * f * (3 - 2 * f)
    def at(pair): return [lp(a, b, g) for a, b in zip(*pair)]
    def root(q): return mid(q[0], q[-1])
    nose = at(NOSE)
    out = [(0, nose, (1.0, lp(nose[4], nose[3], 0.3)[1]))]
    out += [(0, q, root(q)) for q in span(at(ROOTW), 2)]
    out += [(1, q, root(q)) for q in span(at(BLADE), 3)]
    out += [(1, q, root(q)) for q in span(at(POD), 2)]
    belly = at(BELLY); out += [(1, belly, (1.0, 12.0))]
    out += [(2, q, mid(q[0], q[-1])) for q in fin(at(FIN), 3)]
    out += [(2, q, root(q)) for q in span(at(TAIL), 2)]
    out += [(2, q, root(q)) for q in grid(at(FLANK))]
    assert [l for l, _, _ in out] == [0] * 3 + [1] * 6 + [2] * 9
    return out

def composite():
    """Pat's picture made ready to paint from: the drawn flames out, the core glow and all but the wingtip pods' red
    lights turned to steel, then the lower jet encased: the shoulder panels copied and flipped upside down below
    themselves, and a centre keel cut from the nose's segmented column (turned over, narrowed, ending in a gold point)"""
    from PIL import ImageDraw, ImageFilter
    a = np.array(Image.open(PIC).convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; H, W = r.shape; CX = 448
    yy = np.arange(H)[:, None]; xx = np.arange(W)[None, :]
    fl = (r > 170) & (g > 90) & (b < 150) & (r - b > 70) & (yy > 700)
    fl |= (r > 200) & (g > 200) & (b > 150) & (yy > 860)
    cols = ((np.abs(xx - CX) < 75) & (yy > 860)) | ((np.abs(np.abs(xx - CX) - 125) < 45) & (yy > 1040))
    fl |= cols & ((r > b + 15) | (r > g + 40))
    core = (yy > 575) & (yy < 700) & (np.abs(xx - CX) < 44) & ((r > b + 30) | ((r > 190) & (g > 190)))
    a[core] = (70, 95, 116)
    red = ((r > 140) & (g < 90) & (b < 100)) | ((r > g + 55) & (r > b + 45) & (g < 120) & (r > 90))
    a[red & ~(((xx < 130) | (xx > 766)) & (yy < 470))] = (70, 95, 116)
    a[fl] = (255, 0, 255)
    key = lambda c: ((c[..., 0] > 150) & (c[..., 2] > 150) & (c[..., 1] < 130)) | ((c[..., 0] > c[..., 1] + 50) & (c[..., 2] > c[..., 1] + 50))
    cv = Image.fromarray(np.dstack([a, np.where(key(a), 0, 255)]).astype(np.uint8), 'RGBA')
    def poly(pts):
        m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon(pts, fill=255); return np.array(m) > 0
    def cut(pts):
        m = poly(pts) & ~key(a); o = np.zeros((H, W, 4), np.uint8); o[m, :3] = a[m]; o[m, 3] = 255
        return Image.fromarray(o, 'RGBA')
    # the keel: the nose column (rows 250-470) turned over and narrowed to fit between the booms
    nose = cut([(386, 250), (510, 250), (510, 472), (386, 472)]).crop((386, 250, 510, 472)).transpose(Image.FLIP_TOP_BOTTOM).resize((112, 178), Image.NEAREST)
    keel = Image.new('RGBA', (W, H)); keel.alpha_composite(nose, (CX - 56, 700))
    k = np.array(keel); k[~poly([(CX - 56, 700), (CX + 56, 700), (CX + 56, 850), (CX, 898), (CX - 56, 850)])] = 0
    kk = Image.fromarray(k, 'RGBA'); ring = kk.split()[3].filter(ImageFilter.MaxFilter(7))
    lay = Image.new('RGBA', (W, H), (8, 10, 22, 0)); lay.putalpha(ring); lay.alpha_composite(kk)
    tip = Image.new('RGBA', (W, H))
    ImageDraw.Draw(tip).polygon([(CX - 50, 852), (CX, 892), (CX + 50, 852), (CX + 50, 846), (CX, 884), (CX - 50, 846)], fill=(214, 168, 74, 255))
    lay.alpha_composite(tip); cv.alpha_composite(lay)
    # the shoulder panels, copied and flipped upside down about their bottom edge (row 706)
    PANEL = [(160, 612), (226, 568), (300, 524), (336, 500), (400, 500), (400, 712), (168, 712), (156, 668)]
    for pts in (PANEL, [(2 * CX - x, y) for x, y in PANEL]):
        p = cut(pts).transpose(Image.FLIP_TOP_BOTTOM)
        cv.alpha_composite(p.transform((W, H), Image.AFFINE, (1, 0, 0, 0, 1, -(2 * 706 - (H - 1))), resample=Image.NEAREST))
    c = np.array(cv)
    return c[..., :3].astype(np.int64), c[..., 3] > 0

def source():
    a, ok = composite(); ok = GP.trim_rim(a, ok)
    S = np.zeros((a.shape[0] + 1, a.shape[1] + 1, 3), np.int64); N = np.zeros((a.shape[0] + 1, a.shape[1] + 1), np.int64)
    S[1:, 1:] = np.cumsum(np.cumsum(a * ok[..., None], 0), 1); N[1:, 1:] = np.cumsum(np.cumsum(ok, 0), 1)
    return S, N, a.shape[1] / (BOX[2] - BOX[0]), a.shape[0] / (BOX[3] - BOX[1])

def render(i, f):
    A.use(panels(f)); A.POST = None
    cv = A.draw({i}, 'gun', ship=False)
    a = cv.px[..., 3] > 0; ys, xs = np.nonzero(a); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    im = np.array(Image.fromarray(cv.px[y0:y1 + 1, x0:x1 + 1], 'RGBA').resize(((x1 - x0 + 1) * 2, (y1 - y0 + 1) * 2), Image.NEAREST))
    return im, (2 * x0, 2 * y0), [tuple(q) for q in A.PL[i][1]], cv.w, cv.h, (x0, x1, y0, y1)

def main():
    src = source(); man = json.load(open(os.path.join(OUT, 'manifest.json')))
    for k in [k for k in man if k.startswith('sg_lp')]: del man[k]
    data = []
    for lv in range(LV):
        f = lv / (LV - 1); rows = []
        for i in range(36):
            _, _, p0, _, _, _ = render(i, 0)
            im, c, p, cw, ch, (x0, x1, y0, y1) = render(i, f)
            im[..., 3] = np.where(GP.flesh(im), 255, im[..., 3]); im[GP.flesh(im), :3] = (90, 100, 116)   # no flesh roots: the Gull's plates lock on clean
            out = GP.blade_paint(im, c, p, cw, ch, p0, src)
            name = 'sg_lp%d_%d' % (lv, i); Image.fromarray(out, 'RGBA').save(os.path.join(OUT, name + '.png'))
            cxT = (x0 + x1 + 1) / 2 - cw / 2; cyT = (y0 + y1 + 1) / 2 - ch / 2
            man[name] = {'w': out.shape[1] / 2.3, 'h': out.shape[0] / 2.3, 'px': round(-(OX + cxT * U), 3), 'py': round(-(OY + cyT * U), 3)}
            mutate(Image.fromarray(out, 'RGBA'), kind_of(i)).save(os.path.join(OUT, 'sg_lpm%d_%d.png' % (lv, i))); man['sg_lpm%d_%d' % (lv, i)] = dict(man[name])
            if lv == 0: recolor(Image.fromarray(out, 'RGBA')).save(os.path.join(OUT, 'sg_lpr_%d.png' % i)); man['sg_lpr_%d' % i] = dict(man[name])
            l, q, r = A.PL[i]
            cx = sum(x for x, _ in q) / len(q); cy = sum(y for _, y in q) / len(q)
            area = abs(sum(q[j][0] * q[j - 1][1] - q[j - 1][0] * q[j][1] for j in range(len(q)))) / 2
            bx, by = r[0] * 0.75 + cx * 0.25, r[1] * 0.75 + cy * 0.25
            g = lambda x, y: [round(OX + x * U, 2), round(OY + y * U, 2)]
            # Dec 3 (Pat: "remove a few of those lights on the tip of the Gull's wings. Even one would be fine"): of the
            # five wingtip fin plates only the middle one keeps its light
            bead = g(bx, by) if i // 2 == 11 else [None, None]   # Dec 4: one light, on each wingtip pod's tip
            rows.append(g(cx, cy) + bead + g(*r) + [round(max(1.0, math.sqrt(area / math.pi) * U), 2)])
        data.append(rows)
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    import jetpaint; jetpaint.finish('sg', kind_of)   # every ship's steel matches the jet's
    js = ('// ---------- the Gull armour: plate data (generated by tools/art/fx/lancer/gull.py; do not edit) ----------\n'
          '// LP_G[level][plate] = [centre x, y, bead x, y, root x, y, radius], laid out like LP (06c-lancer-plates.js).\n'
          'const LP_G = %s;\n' % json.dumps(data, separators=(',', ':')))
    open(os.path.join(ROOT, 'src', 'game', '06c2-gull-plates.js'), 'w').write(js)
    print('painted', 36 * LV, 'gull plates')

if __name__ == '__main__': main()
