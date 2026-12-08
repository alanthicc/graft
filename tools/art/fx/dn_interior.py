# GRAFT, Dec 8 12:37 PM Pat: a broken engine or turret showed the level's sky through the hole; "there should probably
# be wreckage and machinery and/or some of the flesh exposed and visable after their destruction". Fills every hole
# that lies inside the hull's outline with the ship's insides: steel pipe runs and ribs in shadow (the lip shades the
# top-left of the hole, the far wall catches the light: rule 4), dark graft flesh welling up in the deeper holes, and a
# few banked embers in the biggest. All on shared families (grey, slate_dusk, flesh, fire); 1 art px steps, no blur.
import numpy as np
from scipy import ndimage
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from onramps import FAM
INK = np.array((12, 14, 18), np.uint8)
G, SD, FL, FI = FAM['grey'], FAM['slate_dusk'], FAM['flesh'], FAM['fire']

def holes(px):
    a = px[..., 3] > 0
    return ndimage.binary_fill_holes(a) & ~a

def fill(px, seed=7, mask=None):
    """px: RGBA art-px hull; fills the enclosed holes (or the given mask) in place and returns px"""
    rng = np.random.default_rng(seed)
    hole = holes(px) if mask is None else mask & (px[..., 3] == 0)
    lab, n = ndimage.label(hole)
    H, W = hole.shape
    yy, xx = np.mgrid[:H, :W]
    # one low-frequency field for the flesh, one for pipe breaks, on the art grid (no smooth result is ever drawn)
    fl = ndimage.gaussian_filter(rng.random((H, W)), 3.0); fl = (fl - fl.mean()) / (fl.std() + 1e-6)
    for i in range(1, n + 1):
        m = lab == i
        area = int(m.sum())
        ys, xs = np.nonzero(m); y0, x0 = ys.min(), xs.min()
        d = ndimage.distance_transform_edt(m)
        # the lip's shadow from the top-left: how far a pixel is from the hole's edge up and to the left
        sh = np.zeros_like(d)
        for k in range(1, 6):
            sh += ~np.roll(np.roll(m, k, 0), k, 1) & m
        sh = sh / 5.0                                  # 0 = lit far wall, 1 = deep under the lip
        out = np.zeros((H, W, 3), np.uint8)
        if area < 30:                                  # a pinhole: just dark steel falling away
            idx = np.clip(5 - d * 1.2 - sh * 2, 1, 6).astype(int)
            out[m] = np.array(G)[idx[m]]
        else:
            vert = rng.random() < 0.6
            u = (xx - x0) if vert else (yy - y0); v = (yy - y0) if vert else (xx - x0)
            per = int(rng.integers(5, 7)); ph = (u % per)
            rib = (v % int(rng.integers(8, 11))) == 0
            # pipe: ink gap, lit edge (top/left side), body, shaded side
            lvl = np.select([ph == 0, ph == 1, ph == per - 1], [0, 8, 4], 6).astype(float)
            lvl = np.where(rib & (ph != 0), 7, lvl)
            lvl = lvl - sh * 4 - np.clip(3 - d, 0, 3) * 0.7      # under the lip and at the rim it all goes dark
            lvl = np.clip(lvl, 0, 9)
            col = np.array(G)[np.rint(lvl).astype(int)]
            col[(lvl < 1.5)] = np.array(SD)[2]
            col[ph == 0] = np.where((d[ph == 0] > 1)[:, None], INK, np.array(SD)[1])
            out[m] = col[m]
            # graft flesh welling up where the hole is deep enough
            if area >= 60:
                f = m & (d >= 2.5) & (fl > 0.15 - min(0.9, area / 900))
                fi = np.clip(3 + (fl - 0.15) * 3 + (1 - sh) * 2.5, 2, 9)
                hi = f & ~np.roll(np.roll(f, 1, 0), 1, 1)           # top-left rim of each blob catches the light
                fi = np.where(hi, fi + 2, fi)
                out[f] = np.array(FL)[np.rint(np.clip(fi, 2, 10)).astype(int)][f]
                # the flesh's lower-right edge in ink
                rim = f & ~np.roll(np.roll(f, -1, 0), -1, 1)
                out[rim] = np.array(FL)[1]
            if area >= 400:                            # banked embers deep in the biggest wrecks
                emb = m & (d >= 4) & (rng.random((H, W)) < 0.012)
                out[emb] = np.array(FI)[int(rng.integers(3, 6))]
        px[m, :3] = out[m]; px[m, 3] = 255
    return px
