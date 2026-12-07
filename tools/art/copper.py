# Stage 1 trim: gold to copper (Dec 7, Pat picked "Copper" over brass). The Dreadnought's trim lines, the Halberd
# fleet's ships and flak, and the needler/bloom gems used yellows within a hair of pickup gold (rule 6). Each such
# colour is swapped, pixel for pixel, for a step of the shared amber family by its lightness: dark copper through
# the vein gold #e8a83c to cream #fff0c8 (never amber's #ffc865 or orange #f29a2a). Run once on the finished
# sprites (like pinkfix.py); it is a no-op on sprites already done.
# Usage: python3 tools/art/copper.py
import glob, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from onramps import FAM, GOLD, oklab

PIX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', 'pixel')
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
COPPER = [tuple(c) for c in FAM['amber'][4:11] if tuple(c) not in (hx('#ffc865'), hx('#f29a2a'))] + [hx('#fff0c8')]
KEYS = ['st_dn_*', 'st_hb_*', 'st_hf_*', 'st_needler*', 'st_bloom*', 'st_carrier*']
LO, HI = 0.62, 0.97            # the lightness span of the old gold trim, mapped onto COPPER[1:]
G = np.array(GOLD)

def is_gold(lab):
    d = np.linalg.norm(lab[:, None] - G[None], axis=2).min(1)
    C = np.hypot(lab[:, 1], lab[:, 2]); h = np.degrees(np.arctan2(lab[:, 2], lab[:, 1]))
    return (h > 75) & (h < 112) & (C > 0.06) & ((d < 0.09) | (lab[:, 0] > 0.6))

def target(L):
    rl = oklab(np.array(COPPER, float))[:, 0]
    t = rl[1] + np.clip((L - LO) / (HI - LO), 0, 1) * (rl[-1] - rl[1])
    return COPPER[int(np.abs(rl - t).argmin())]

def main():
    files = sorted({f for k in KEYS for f in glob.glob(os.path.join(PIX, k + '.png'))})
    swap, n = {}, 0
    for f in files:
        im = Image.open(f); mode = im.mode; a = np.asarray(im.convert('RGBA')).copy()
        op = a[..., 3] > 0
        u = np.unique(a[op][:, :3], axis=0)
        if not len(u): continue
        lab = oklab(u.astype(float)); g = is_gold(lab) & ~np.array([tuple(c) in COPPER for c in u])
        if not g.any(): continue
        for c, l in zip(map(tuple, u[g]), lab[g]): swap.setdefault(c, target(l[0]))
        for c in map(tuple, u[g]):
            m = op & np.all(a[..., :3] == c, -1); a[m, :3] = swap[c]
        Image.fromarray(a, 'RGBA').save(f, optimize=True); n += 1
    for c, t in sorted(swap.items()): print('#%02x%02x%02x -> #%02x%02x%02x' % (c + t))
    print(n, 'sprites changed')

if __name__ == '__main__':
    main()
