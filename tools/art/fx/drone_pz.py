# The possessed drone: hand-placed half silhouette (mirrored, the right side one shade darker for the light),
# then the regions marked C (bone carapace) are rib-shaded, the core and flesh are painted on top.
import math, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from possessed import Canvas, STEEL, BONE, FLESH, CORE, FLAME, OL, DARK, AMBER, disc, eye, lump, blob, line, dot, shrink, grow, shift, outline
HALF = [
"..................",
"..................",
"..........x.......",
".........xyx......",
".........kyk......",
"........k353k...kC",
"........k242k.kCCC",
".......kkk1kkCCCCC",
"..........kCCCCCCC",
".........kCCCCCCCC",
"........kCCCCCCCCC",
".......kCCCCCCCCCC",
"....k54kCCCCCCCCCC",
"..k543kCCCCCCCCCCC",
".k5433kCCCCCCCCCCC",
".k5433kCCCCCCCCCCC",
".k4433kCCCCCCCCCCC",
".k4433kCCCCCCCCCCC",
"..k443kCCCCCCCCCCC",
"..k4433kCCCCCCCCCC",
"...k443kCCCCCCCCCC",
"...k4433kCCCCCCCCC",
"....k4433kCCCCCCCC",
"....k443333kCCCCCC",
".....k44333333kkkk",
"....k3344444444kkk",
".....k334444444444",
".....k333444444433",
"......k33333333333",
"......k33333333333",
".......k3333333333",
".......k3333333333",
"......k4k333333333",
".....k454k33333333",
".....k343kk3333333",
".....k343k.kk33333",
".....k343k...kk333",
"......k33k....kkkk",
"......k33k........",
".......k3k........",
".......kk.........",
]
CH = {'k': OL, 'D': DARK, 'x': FLAME[1], 'y': FLAME[2], 'z': FLAME[3], 'b': BONE[1]}
for i in range(6): CH[str(i + 1)] = STEEL[min(5, i + (1 if i in (1, 2) else 0))]
def ooze(cv, m):
    cv.put(m, FLESH[3]); cv.put(m & ~shift(m, 0, 1), FLESH[4]); cv.put(shift(m, 0, 1) & ~m & cv.solid, FLESH[1])
    ys, xs = np.nonzero(m & ~shift(m, 0, 1))
    for i in range(0, len(ys), 5): cv.px[ys[i], xs[i]] = FLESH[5]
def build(seed=3, frame=0):
    rng = np.random.default_rng(seed)
    rows = [r.ljust(18, '.')[:18] for r in HALF]
    H = len(rows) + 2; W = 36
    cv = Canvas(W, H)
    car = np.zeros((H, W), bool)
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            for xx, right in ((x, False), (W - 1 - x, True)):
                if c == '.': continue
                if c == 'C': car[y, xx] = True; cv.solid[y, xx] = True; continue
                col = CH[c]
                if right and c.isdigit() and c not in '1': col = STEEL[int(c) - 2 + (1 if c in '23' else 0)]
                if right and c == 'b': col = BONE[0]
                cv.px[y, xx] = col; cv.solid[y, xx] = True
    # the bone carapace: stacked segments like a shell grown over the hull, each lit along its top edge,
    # a dark groove under it, the spine paler, the right side a shade darker
    ys, xs = np.nonzero(car)
    for y, x in zip(ys, xs):
        right = x >= W // 2; edge = abs(x + 0.5 - W / 2)
        r = int(math.floor(y - 6 + edge * edge / 30)) % 3          # the segments bow, so the shell reads as curved
        c = 4 if r == 0 else 3 if r == 1 else 1
        side = (x + 0.5 - W / 2) / 13                               # round shading, lit from the left
        if c > 1: c = max(2, min(4, c + (1 if side < -0.25 else 0) - (1 if side > 0.15 else 0) - (1 if abs(side) > 0.85 else 0)))
        if edge < 1.0 and r != 2: c = 4 if not right else 3
        cv.px[y, x] = BONE[c]
    cv.solid[...] = cv.px[..., 3] > 0
    # spine ridge down the carapace
    # steel socket and the red core
    ring = disc(cv, 0.0, 31 - H / 2 + 0.5, 6.2); cv.put(ring, STEEL[1]); cv.put(ring & ~shrink(ring), OL)
    cv.put(ring & ~shift(ring, 1, 1) & ~(ring & ~shrink(ring)), STEEL[4]); cv.put(ring & ~shift(ring, -1, -1) & shrink(ring), STEEL[0])
    eye(cv, 0.0, 31 - H / 2 + 0.5, 4.5)
    # hull detail: rivets on the flanks, a vent slot on each
    for (x, y) in ((3, 15), (3, 19), (32, 15), (32, 19)): cv.px[y, x] = STEEL[5] if x < 18 else STEEL[3]; cv.px[y + 1, x + 1] = STEEL[0]
    # the possession: flesh welling out between the shell's segments on one side, and down that flank
    # flesh squeezed out of the grooves between the shell's segments, swelling where it meets the hull
    grooves = car & np.array([[int(math.floor(y - 6 + (abs(x + 0.5 - W / 2)) ** 2 / 30)) % 3 == 2 for x in range(W)] for y in range(H)])
    left = grooves & (cv.x < -2) & (cv.y < 24 - H / 2)
    fl = left | (shift(left, 0, 1) & car & (cv.x < -4) & (rng.random((H, W)) < 0.5))
    ooze(cv, fl); lump(cv, blob(cv, [(-13, 15 - H / 2 + 0.5, 2.6), (-14.5, 20 - H / 2 + 0.5, 2.2), (-9, 23.5 - H / 2 + 0.5, 1.8)]), rng=rng)
    ooze(cv, grooves & (cv.x > 5) & (cv.x < 10) & (cv.y > 16 - H / 2) & (cv.y < 19 - H / 2)); lump(cv, blob(cv, [(10.5, 19 - H / 2 + 0.5, 1.6)]), rng=rng)
    hull = cv.solid.copy()
    pts = [(4.5, 29 - H / 2), (7.5, 27.5 - H / 2), (10, 26.5 - H / 2), (12, 24.5 - H / 2)]
    m = line(cv, pts, None, 1, hull & ~ring); cv.put(shift(m, 0, 1) & hull & ~ring & ~m, FLESH[0]); cv.put(m, FLESH[3])
    # cable tendrils trailing off the back, swaying each frame
    for (x, n, ph) in ((-3.5, 6, 0.0), (-1.5, 7, 1.3), (1.5, 7, 2.1), (3.5, 6, 0.6)):
        y0 = 7 - H / 2 + 0.5; pts = [(x, y0)]
        for i in range(n): pts.append((x + math.sin(i * 0.8 + ph + frame * 0.9) * 1.2 + (x * 0.15 * i), y0 - 1 - i))
        line(cv, pts, STEEL[2], 1); dot(cv, pts[-1][0], pts[-1][1], FLESH[3])
    cv.px[1:5, W - 11:W - 8] = cv.px[1:5, 8:11][:, ::-1]
    outline(cv)
    return cv
if __name__ == '__main__':
    cv = build(); out = sys.argv[1]
    Image.fromarray(cv.px, 'RGBA').resize((cv.w * 2, cv.h * 2), Image.NEAREST).save(os.path.join(out, 'pz_drone.png'))
    big = Image.fromarray(cv.px, 'RGBA').resize((cv.w * 8, cv.h * 8), Image.NEAREST); bg = Image.new('RGBA', big.size, (38, 48, 63, 255)); bg.alpha_composite(big); bg.save(os.path.join(out, 'pz_drone_x8.png')); print('ok')
