# GRAFT Dec 6: the burning wrecks that fall past in Stage 1's background (Pat: "change background ship debris in
# stage 1"). They are pieces of the same allied fleet as the capital ships (capital.py): the same steel ramps, plate
# shading, spine seam and dim cyan running lights, torn off along a jagged line whose edge glows like hot metal.
#   st_bg_wreck0: the front half of an escort frigate
#   st_bg_wreck1: a wing sheared off at the root, its engine nacelle still on it
#   st_bg_wreck2: an allied fighter with its tail blown off
#   python3 tools/art/steel/wrecks.py    (writes the PNGs and merges them into manifest.json; anchor = centre)
import json, math, os, sys
from PIL import Image
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from v19 import K, OUT
from steellib import RAMPS, ell
C = RAMPS['cyan']
HOT = [(255, 236, 170), (255, 170, 70), (220, 90, 30), (120, 50, 30)]

def frigate():
    W, H = 22, 34; s = K(W, H, 2); c = W / 2
    s.sym([(c, 1), (c - 3, 7), (c - 5, 18), (c - 6, 34), (c, 34)], 'gun', 3)
    s.sym([(c - 4, 10), (c - 9, 18), (c - 10, 34), (c - 5, 34)], 'steel', 3)
    s.sym([(c - 5, 16), (c - 8, 20), (c - 8.5, 34), (c - 5.5, 34)], 'steel', 5)
    s.sym([(c, 2), (c - 2, 6), (c - 3, 14), (c, 15)], 'steel', 6)
    for y, w, h in ((16, 3.5, 6), (24, 4, 7)):
        s.sym([(c, y), (c - w, y + 1.5), (c - w, y + h - 1), (c, y + h)], 'steel', 5)
        s.sym([(c, y + 1.5), (c - w * 0.55, y + 2.5), (c - w * 0.55, y + h - 2), (c, y + h - 1)], 'steel', 7)
    s.p(ell(c, 13, 2, 2, 14), 'gun', 4); s.p(ell(c, 11.2, 0.7, 2, 8), 'gun', 2)
    s.line([(c, 6), (c, 34)], RAMPS['steel'][1], None)
    s.dot(c - 8.5, 26, C[2], None, 0, mirror=True)
    return s, ('y', 27)            # torn across, low down

def wing():
    W, H = 30, 22; s = K(W, H, 2)
    # a swept wing, root on the left; the nacelle hangs under its middle
    s.p([(0, 4), (12, 3), (29, 10), (28, 14), (13, 16), (0, 18)], 'steel', 3)
    s.p([(1, 6), (12, 5.5), (26, 10.5), (12, 12), (1, 13)], 'steel', 5)
    s.p([(9, 13), (21, 12.5), (22, 17), (21, 20), (9, 20)], 'gun', 3)
    s.p([(10, 14), (20, 13.8), (20.5, 16.5), (10, 17)], 'steel', 4)
    s.p(ell(21.5, 18.2, 1.3, 1.8, 12), 'gun', 1)
    s.line([(2, 9), (24, 11)], RAMPS['steel'][1], None)
    s.dot(27.5, 12, C[2], None, 0)
    return s, ('x', 5)             # torn off at the root

def fighter():
    W, H = 24, 26; s = K(W, H, 2); c = W / 2
    s.sym([(c, 1), (c - 2.5, 8), (c - 11, 18), (c - 11, 21), (c - 3, 19), (c - 3, 26), (c, 26)], 'steel', 3)
    s.sym([(c, 3), (c - 2, 9), (c - 8.5, 17.5), (c - 2.5, 17), (c, 18)], 'steel', 5)
    s.sym([(c, 5), (c - 1.4, 8), (c - 1.4, 12), (c, 13)], 'steel', 7)
    s.line([(c, 13), (c, 26)], RAMPS['steel'][1], None)
    s.dot(c - 10.2, 19.5, C[2], None, 0, mirror=True)
    return s, ('y', 20)

def tear(a, axis, at_px, seed):
    # cut the sprite along a ragged line and make the last pixels on the kept side glow hot
    rng = np.random.RandomState(seed); H, W = a.shape[:2]; n = W if axis == 'y' else H; cut = []; v = at_px
    for i in range(n):
        if i % 3 == 0: v = at_px + rng.uniform(-4, 4) + 2.5 * math.sin(i * 0.37 + seed)
        cut.append(v)
    for i in range(n):
        v0 = int(round(cut[i]))
        if axis == 'y':
            a[v0:, i] = 0
            for d in range(4):
                y = v0 - 1 - d
                if 0 <= y < H and a[y, i, 3]: a[y, i, :3] = HOT[d]
        else:
            a[i, :v0] = 0
            for d in range(4):
                x = v0 + d
                if 0 <= x < W and a[i, x, 3]: a[i, x, :3] = HOT[d]
    # a few scorch patches on the plating
    for _ in range(5):
        cx, cy, r = rng.randint(0, W), rng.randint(0, H), rng.uniform(2, 4.5)
        yy, xx = np.ogrid[:H, :W]; m = ((xx - cx) ** 2 + (yy - cy) ** 2 < r * r) & (a[..., 3] > 0) & (a[..., 0] < 200)
        a[m, :3] = (a[m, :3] * 0.55).astype(np.uint8)
    return a

def main():
    pad = 3; add = {}
    for i, (fn, seed) in enumerate(((frigate, 3), (wing, 5), (fighter, 11))):
        s, (axis, at) = fn(); im, _ = s.render()
        W, H = im.size[0] + pad * 2, im.size[1] + pad * 2
        base = Image.new('RGBA', (W, H), (0, 0, 0, 0)); base.alpha_composite(im, (pad, pad))
        a = tear(np.array(base), axis, at * s.k + pad, seed)
        ys, xs = np.nonzero(a[..., 3]); a = a[max(0, ys.min() - 1):ys.max() + 2, max(0, xs.min() - 1):xs.max() + 2]
        name = 'st_bg_wreck%d' % i
        Image.fromarray(a).save(os.path.join(OUT, name + '.png'))
        add[name] = {'w': a.shape[1] / 2, 'h': a.shape[0] / 2, 'px': 0.0, 'py': 0.0}
        print(name, a.shape[1], a.shape[0])
    mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp)); man.update(add)
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)

if __name__ == '__main__': main()
