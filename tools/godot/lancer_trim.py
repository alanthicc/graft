#!/usr/bin/env python3
"""Trim the little spikes off the Lancer's arm tips, keep the gun barrels (Pat's play note, Dec 19 08:19: "Can we
shave off these little spikes on the end and just leave the gun barrels?"). Under each arm's dark barrel ring the
pale cone is cleared, walked up from the bottom while the rows stay light and narrow; the ring and its light stay. Runs on every look's bio_lc_k0..6 and on the
charge mask, in place, so run it once.
  python3 tools/godot/lancer_trim.py
"""
import glob, os
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ART = os.path.join(ROOT, 'godot', 'art')

def cones(a):
    """per arm (left and right half of the frame): the rows of the pale spike under the dark barrel ring, walked up from
    the bottom while the opaque pixels are light and narrow; returns [(x0, x1, y_top), ...]"""
    al = a[..., 3] > 128
    lum = a[..., :3].astype(float).mean(-1)
    h, w = al.shape
    out = []
    for x0, x1 in ((0, w // 2), (w // 2, w)):
        top = None
        for y in range(h - 1, h * 2 // 3, -1):
            xs = np.nonzero(al[y, x0:x1])[0]
            if len(xs) == 0:
                if top is None: continue
                break
            if xs.max() - xs.min() > 12 or lum[y, x0:x1][al[y, x0:x1]].mean() < 100: break
            top = y
        if top is not None:
            xs = np.nonzero(al[top:, x0:x1].any(0))[0]
            out.append((x0 + xs.min() - 1, x0 + xs.max() + 2, top))
    return out

def main():
    for k in range(7):
        ref = np.array(Image.open(os.path.join(ART, 'bio_lc_k%d.png' % k)).convert('RGBA'))
        mz = cones(ref)
        assert len(mz) == 2, (k, mz)
        paths = [os.path.join(ART, 'bio_lc_k%d.png' % k)] + glob.glob(os.path.join(ART, 'look', '*', 'bio_lc_k%d.png' % k))
        for p in paths:
            a = np.array(Image.open(p).convert('RGBA'))
            for x0, x1, y in mz:
                a[y:, max(0, x0):x1] = 0
            Image.fromarray(a).save(p)
        print('k%d muzzles' % k, mz)
    # the charge mask lights the same arms: clear the same cones (from the middle frame's lights)
    ref = np.array(Image.open(os.path.join(ART, 'bio_lc_k3.png')).convert('RGBA'))
    for p in [os.path.join(ART, 'bio_lc_charge.png')] + glob.glob(os.path.join(ART, 'look', '*', 'bio_lc_charge.png')):
        a = np.array(Image.open(p).convert('RGBA'))
        for x0, x1, y in cones(ref):
            a[y:, max(0, x0):x1] = 0
        Image.fromarray(a).save(p)

if __name__ == '__main__': main()
