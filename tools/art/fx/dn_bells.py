# GRAFT, Dec 8 12:30 PM Pat on the chase Dreadnought's engines: "the standard engines are only half constructed, they
# have no underside" and "strange black smudges on the sides". The picture cut (dn_chase.py) stopped each nozzle bell
# at the top of its exhaust glow, so the bells end in a flat line of fire, and the plume's dark shoulders stayed beside
# them. This closes each bell with the lower half of its mouth ring (seen from above, like the bells' top rims), lit
# from the top left, inked, and takes the thick dark blobs beside the bells away. On the art grid, shared grey ramp.
import os, sys
import numpy as np
from scipy import ndimage
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
from onramps import FAM
G = np.array(FAM['grey']); INK = np.array((12, 14, 18))
# each nozzle's glow, as found in the clean cut: x0, x1 (glow), bottom glow row
BELLS = [(92, 130, 1609), (409, 449, 1609), (174, 209, 1646), (332, 365, 1646)]

def fire_mask(px):
    rgb = px[..., :3].astype(int); m = np.zeros(px.shape[:2], bool)
    for c in FAM['fire'][2:]: m |= np.all(rgb == c, -1)
    return m & (px[..., 3] > 0)

def fix(px):
    px = px.copy(); a = px[..., 3] > 0
    rgb = px[..., :3].astype(int); L = rgb.sum(2)
    fire = fire_mask(px)
    for gx0, gx1, gy in BELLS:
        # the glow's own rows here (the damaged hull may have lost or moved it)
        win = fire[gy - 8:gy + 4, gx0 - 3:gx1 + 4]
        if win.sum() < 10: continue
        ys, xs = np.nonzero(win); yb = gy - 8 + ys.max()
        xl, xr = gx0 - 3, gx1 + 3                      # the bell wall keeps going past the glow by its rim
        # smudges: thick dark blobs beside the bell, from 24 rows above the mouth down
        z0, z1, zx0, zx1 = yb - 24, yb + 8, xl - 14, xr + 15
        D = np.zeros(a.shape, bool); D[z0:z1, zx0:zx1] = (a & (L < 150))[z0:z1, zx0:zx1]
        core = ndimage.binary_erosion(D, np.ones((3, 3), bool))
        blob = ndimage.binary_propagation(core, mask=D)
        blob[:, xl:xr + 1] = False                     # never inside the bell itself
        px[blob] = 0
        # the mouth: an ellipse seen from above, its inside burning, framed by a steel ring that is thin and in
        # shadow on the far (top) side and a thick lit lip on the near (bottom) side, inked round the outside
        hw = (xr - xl) / 2.0 + 0.5; cx = (xl + xr) / 2.0; ry = 6.0 if hw > 20 else 5.0; cy = yb - 1.5
        FI = np.array(FAM['fire'])
        for y in range(int(cy - ry) - 1, int(cy + ry) + 3):
            for x in range(xl - 1, xr + 2):
                dx, dy = (x - cx) / hw, (y - cy) / ry
                ro = dx * dx + dy * dy                                       # outer ring edge at 1
                ri = (dx * hw / (hw - 3)) ** 2 + ((y - cy + 1.2) / (ry - 2.4)) ** 2   # inner mouth, set high
                if ro > 1.0:
                    # ink just outside the ring's lower half; above the middle the bell wall carries on
                    if y > cy and ro < 1.0 + 2.2 / ry and px[y, x, 3] == 0 or (y > cy and ro < 1.0 + 2.2 / ry and y > yb):
                        px[y, x, :3] = INK; px[y, x, 3] = 255
                    continue
                if ri <= 1.0:
                    g = ri                                                   # white core out to orange at the rim
                    px[y, x, :3] = FI[11 if g < 0.25 else 10 if g < 0.45 else 9 if g < 0.62 else 7 if g < 0.8 else 5]
                elif y < cy - 0.5:
                    px[y, x, :3] = G[2 if dy < -0.6 else 3]                  # far side: the inner wall, in shadow
                else:
                    u = (x - (cx - hw)) / (2 * hw)
                    lvl = 11 - u * 5 - max(0.0, dy) * 2.5                     # near lip: lit from the top left
                    px[y, x, :3] = G[int(np.clip(round(lvl), 4, 12))]
                px[y, x, 3] = 255
    # bits the smudges leave floating (thin dark slivers no longer joined to the hull)
    a = px[..., 3] > 0; lab, n = ndimage.label(a)
    if n > 1:
        sz = ndimage.sum(a, lab, range(1, n + 1)); keep = np.zeros(n + 1, bool); keep[1:] = sz >= 40
        px[a & ~keep[lab] & (np.arange(a.shape[0])[:, None] > 1500)] = 0
    return px
