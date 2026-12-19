#!/usr/bin/env python3
"""Second Lancer trim (Pat's play note, Dec 19 09:30: "Can you trim these nubs off, so we just are left with the rounded
barrel?"; 09:38: "shaved off just under the orange dot and rounded off"). Each arm ends in a round dark barrel collar
with a small muzzle nub under it. The nub is cut on the row just under the orange muzzle dot, and the last row's
corners are rounded off. Runs on every look's bio_lc_k0..6 and the
charge mask, in place, once. Prints the cut rows (stage.gd LC_ORBS sits at the barrel end).
  python3 tools/godot/lancer_trim2.py
"""
import glob, os
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ART = os.path.join(ROOT, 'godot', 'art')
ROUND = [1]   # pixels taken off each side, from the last row upward

def cuts(a):
    al = a[..., 3] > 128
    lum = a[..., :3].astype(float).mean(-1)
    h, w = al.shape
    out = []
    for x0, x1 in ((0, w // 2), (w // 2, w)):
        cut = None
        for y in range(185, h):
            m = al[y, x0:x1]
            px = a[y, x0:x1].astype(int)
            orange = m & (px[:, 0] - px[:, 2] > 60) & (px[:, 0] > 150)
            if orange.any():
                cut = y + 1
                break
        if cut is None:   # no clear orange in this arm's frame: the dot sits two rows under the collar's narrowing
            for y in range(185, h):
                xs = np.nonzero(al[y, x0:x1])[0]
                if len(xs) and xs.max() - xs.min() + 1 <= 8:
                    cut = y + 2
                    break
        out.append((x0, x1, cut))
    return out

def trim(a, cs):
    for x0, x1, cut in cs:
        if cut is None: continue
        a[cut:, x0:x1] = 0
        for i, n in enumerate(ROUND):
            y = cut - 1 - i
            xs = np.nonzero(a[y, x0:x1, 3] > 0)[0]
            if len(xs) == 0: continue
            l, r = x0 + xs.min(), x0 + xs.max()
            a[y, l:l + n] = 0
            a[y, r - n + 1:r + 1] = 0
    return a

def main():
    for k in range(7):
        ref = np.array(Image.open(os.path.join(ART, 'bio_lc_k%d.png' % k)).convert('RGBA'))
        cs = cuts(ref)
        assert all(c[2] is not None for c in cs), (k, cs)
        for p in [os.path.join(ART, 'bio_lc_k%d.png' % k)] + glob.glob(os.path.join(ART, 'look', '*', 'bio_lc_k%d.png' % k)):
            Image.fromarray(trim(np.array(Image.open(p).convert('RGBA')), cs)).save(p)
        print('k%d cut rows' % k, [c[2] for c in cs])
    # the charge mask lights the same arms: clear it below the middle frame's cut rows
    cs = cuts(np.array(Image.open(os.environ.get('LC_REF', os.path.join(ART, 'bio_lc_k3.png'))).convert('RGBA')))
    for p in [os.path.join(ART, 'bio_lc_charge.png')] + glob.glob(os.path.join(ART, 'look', '*', 'bio_lc_charge.png')):
        a = np.array(Image.open(p).convert('RGBA'))
        for x0, x1, cut in cs:
            a[cut:, x0:x1] = 0
        Image.fromarray(a).save(p)

if __name__ == '__main__': main()
