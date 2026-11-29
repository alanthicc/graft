# GRAFT v32: the allied capital ships that go down in Stage 1's background.
# One long battleship, nose up like your own side, drawn once and cut in two along a jagged break so the game can
# pull the bow and stern apart as it falls. Both halves share one canvas and one anchor (the hull's middle), so
# drawn at the same spot and angle they make the whole ship again. The break edges glow like torn hot metal.
#   python3 tools/art/steel/capital.py    (writes st_bg_cap.png (whole), st_bg_cap_bow/stern.png and merges them into manifest.json)
import json, math, os, sys
from PIL import Image
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import v19
from v19 import K, OUT
from steellib import RAMPS, ell, blade
C = RAMPS['cyan']

WD, HD = 46, 156          # design units; at k=2 that is 92 x 312 px, 46 x 156 game units at scale 1
BREAK_Y = 74              # where the hull snaps (design units)

def capital():
    s = K(WD, HD, 2); c = WD / 2
    # keel and long spine
    s.sym([(c, 2), (c - 4, 12), (c - 7, 40), (c - 8, 100), (c - 9, 138), (c - 6, 152), (c, 154)], 'gun', 3)
    # broad armoured flanks, stepped like a battleship's belt
    s.sym([(c - 7, 30), (c - 13, 44), (c - 15, 70), (c - 15, 104), (c - 12, 126), (c - 8, 132), (c - 8, 34)], 'steel', 3)
    s.sym([(c - 8, 48), (c - 12.5, 56), (c - 13, 96), (c - 8.5, 104)], 'steel', 5)
    # wing sponsons carrying the main batteries
    s.sym([(c - 14, 78), (c - 22, 84), (c - 22.5, 96), (c - 14, 100)], 'steel', 2)
    s.sym([(c - 15, 82), (c - 20, 86), (c - 20, 94), (c - 15, 96)], 'steel', 4)
    s.sym([(c - 12, 118), (c - 19, 124), (c - 19, 132), (c - 11, 134)], 'steel', 2)
    # bow: a long armoured ram
    s.sym([(c, 4), (c - 3, 10), (c - 5, 26), (c - 2, 30), (c, 30)], 'steel', 6)
    # superstructure: the bridge tower and stacked decks along the spine
    for k, (y, w, h) in enumerate([(36, 4.5, 9), (50, 5.5, 12), (66, 5, 8), (84, 6, 14), (104, 5, 10)]):
        s.sym([(c, y), (c - w, y + 2), (c - w, y + h - 1), (c, y + h)], 'steel', 5 + (k % 2))
        s.sym([(c, y + 2), (c - w * 0.55, y + 3), (c - w * 0.55, y + h - 2), (c, y + h - 1)], 'steel', 7)
    # turrets down the spine and on the sponsons
    for y in (44, 60, 94, 114): s.p(ell(c, y, 2.6, 2.6, 16), 'gun', 4); s.p(ell(c, y - 2.4, 0.8, 2.6, 8), 'gun', 2)
    for x, y in ((c - 18, 90), (c + 18, 90), (c - 15.5, 128), (c + 15.5, 128)): s.p(ell(x, y, 2.2, 2.2, 14), 'gun', 4)
    # engine block at the stern, four nozzles
    s.sym([(c - 3, 138), (c - 10, 140), (c - 11, 152), (c - 3, 152)], 'gun', 2)
    for x in (c - 7.5, c - 3.2, c + 3.2, c + 7.5): s.p(ell(x, 153, 1.8, 1.4, 12), 'gun', 1)
    # panel seams and running lights (dim cyan, so nothing reads as an enemy shot)
    s.line([(c, 14), (c, 136)], RAMPS['steel'][1], None)
    for y in (40, 70, 100, 126): s.dot(c - 13.5, y, C[2], None, 0, mirror=True)
    for x in (c - 7.5, c - 3.2, c + 3.2, c + 7.5): s.dot(x, 154, C[3], None, 0)
    return s

def jag(w_px, k, seed=7):
    # the break line across the hull, in pixels: a ragged zigzag around BREAK_Y
    rng = np.random.RandomState(seed); ys = []; y = BREAK_Y * k
    for x in range(w_px):
        if x % 3 == 0: y = BREAK_Y * k + rng.uniform(-7, 7) + 5 * math.sin(x * 0.21)
        ys.append(y)
    return ys

def main():
    s = capital(); im, _ = s.render()
    k = s.k; pad = 4
    W, H = im.size[0] + pad * 2, im.size[1] + pad * 2
    base = Image.new('RGBA', (W, H), (0, 0, 0, 0)); base.alpha_composite(im, (pad, pad))
    a = np.array(base); cut = jag(W, k)
    yy = np.arange(H)[:, None]; line = np.array(cut)[None, :] + pad
    bow = a.copy(); stern = a.copy(); a = a.copy()
    bow[(yy >= line).repeat(1, 1)] = 0
    stern[(yy < line).repeat(1, 1)] = 0
    # torn edges: the last few pixels either side of the break glow hot
    for arr, sgn in ((bow, -1), (stern, 1)):
        for x in range(W):
            y0 = int(round(cut[x] + pad))
            for d in range(4):
                y = y0 + (d if sgn > 0 else -1 - d)
                if 0 <= y < H and arr[y, x, 3] > 0:
                    col = [(255, 236, 170), (255, 170, 70), (220, 90, 30), (120, 50, 30)][d]
                    arr[y, x, :3] = col
    man_add = {}
    for name, arr in (('st_bg_cap', a), ('st_bg_cap_bow', bow), ('st_bg_cap_stern', stern)):
        Image.fromarray(arr).save(os.path.join(OUT, name + '.png'))
        man_add[name] = {'w': W / 2, 'h': H / 2, 'px': 0.0, 'py': 0.0}
    mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp))
    man.update(man_add); json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print('capital', W, H, 'break at', BREAK_Y * k + pad, 'px of', H)

if __name__ == '__main__': main()
