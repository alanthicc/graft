# GRAFT v35: Stage 3's crawler tank, seen from straight above, nose down (towards the player), after Pat's
# reference (art/ref/tank-reference.png): a wide slate-teal steel body with four chunky tread blocks at the
# corners that roll (4 frames), long armoured side pods with vents and hatches, outriggers with green running
# lights, a grille at the nose, graft flesh packed into its seams with red veins creeping out over the plates, and a turret that turns on its own (a separate sprite) with one long heavy barrel.
# One texel = one game unit; PNGs are written 2x nearest.
#   python3 tools/art/fx/tank.py OUTDIR      (preview sprites: tank_hull_0..3.png, tank_gun.png)
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (Canvas, plate, line, dot, disc, outline, grille, save, shift, grow, shrink, OL, DARK, hx)
from layered import P, light, bead, thin_vein
from possessed import mass

SLATE = [hx(c) for c in ('#0c171a', '#1a2c31', '#2c464d', '#46666e', '#6c8f95', '#a8c6c8')]
TRK = [hx(c) for c in ('#0b0c0e', '#1e2124', '#34383c', '#53585e', '#7d838a', '#aab0b6')]
GREEN = hx('#5cff8a'); GREEN_D = hx('#1e7a3e'); RED = hx('#ff3a3a'); RED_D = hx('#7a1010')
CW, CH = 60, 74

def tread_block(cv, x0, x1, y0, y1, frame):
    """a chunky tread block: dark belt, bright cleat bars every 3 texels that roll, knobs on the outer edge"""
    m = P(cv, [(x0 + 1, y0), (x1 - 1, y0), (x1, y0 + 1.5), (x1, y1 - 1.5), (x1 - 1, y1), (x0 + 1, y1), (x0, y1 - 1.5), (x0, y0 + 1.5)])
    cv.put(m, TRK[1])
    ph = np.floor(cv.y + frame * 0.75) % 3
    bar = m & (ph == 0) & (np.abs(cv.x - (x0 + x1) / 2) < (x1 - x0) / 2 - 0.8)
    cv.put(bar, TRK[3]); cv.put(bar & ~shift(bar, 0, 1), TRK[4]); cv.put(bar & (np.abs(cv.x - (x0 + x1) / 2) < 1), TRK[2])
    cv.put(m & (ph == 2), TRK[0])
    # the side faces catch light on the left
    cv.put(m & (cv.x < x0 + 1.2) & (ph != 2), TRK[2])
    cv.put(m & ~shrink(m), OL)
    return m

def hull(frame=0, seed=201):
    rng = np.random.default_rng(seed); cv = Canvas(CW, CH)
    # four tread blocks at the corners
    for sx in (-1, 1):
        for (y0, y1) in ((-34, -13), (12, 34)):
            xa, xb = (19, 28) if sx > 0 else (-28, -19)
            tread_block(cv, xa, xb, y0, y1, frame)
    # axle housings between each pair of blocks
    for sx in (-1, 1):
        ax = P(cv, [(sx * 18, -13), (sx * 25, -12), (sx * 25, 11), (sx * 18, 12)]); plate(cv, ax, base=1, panel=False, ramp=SLATE)
    # the core body: rear deck (top), turret well, and a rounded nose with a grille (bottom)
    body = P(cv, [(-11, -33), (11, -33), (13, -30), (13, 24), (9, 31), (-9, 31), (-13, 24), (-13, -30)]); plate(cv, body, base=2, ramp=SLATE)
    # side pods: long armoured slabs, broad at the shoulders, stepped at the rear
    for sx in (-1, 1):
        pod = P(cv, [(sx * 11, -31), (sx * 17, -31), (sx * 20, -27), (sx * 20, -18), (sx * 22, -15), (sx * 22, 20), (sx * 19, 24), (sx * 11, 24)])
        plate(cv, pod, base=3, ramp=SLATE, light=(-0.7, -0.7))
        # shoulder hatch with a dark port
        hat = P(cv, [(sx * 13.5, -24), (sx * 19, -24), (sx * 19, -17), (sx * 13.5, -17)]); plate(cv, hat, base=2, ramp=SLATE, panel=False)
        port = disc(cv, sx * 16.2, -20.5, 1.8); cv.put(port, SLATE[0]); dot(cv, sx * 16.2 - 0.6, -21.2, SLATE[2])
        # long lower panel with vent slots
        pan = P(cv, [(sx * 13, -2), (sx * 20.5, -2), (sx * 20.5, 18), (sx * 13, 18)]); plate(cv, pan, base=3, ramp=SLATE, panel=False, light=(-0.8, -0.4))
        for vy in (1, 3):
            for vx in (15, 16.5):
                dot(cv, sx * vx, vy, SLATE[0]); dot(cv, sx * vx, vy + 0.9, SLATE[0])
        # notch blocks at the rear end of each pod
        nb = P(cv, [(sx * 14, -35), (sx * 18.5, -35), (sx * 18.5, -31), (sx * 14, -31)]); plate(cv, nb, base=3, ramp=SLATE, panel=False)
        dot(cv, sx * 16, -33.5, SLATE[1])
    # outriggers on the flanks with green running lights
    for sx in (-1, 1):
        orr = P(cv, [(sx * 22, 3), (sx * 27.5, 4), (sx * 27.5, 13), (sx * 22, 14)]); plate(cv, orr, base=2, ramp=SLATE, panel=False)
        for gy in (5.5, 11.5):
            dot(cv, sx * 28.2, gy, GREEN); dot(cv, sx * 27.4, gy, GREEN_D)
        for gy in (6.5, 8.5, 10.5): line(cv, [(sx * 23.2, gy), (sx * 26.3, gy)], SLATE[1])
    # rear deck: engine louvres and a raised block
    hullm = cv.solid.copy()
    for ly in range(-31, -24, 2): line(cv, [(-7, ly), (7, ly)], SLATE[1], mask=hullm)
    blk = P(cv, [(-4, -23), (4, -23), (4, -18), (-4, -18)]); plate(cv, blk, base=4, ramp=SLATE, panel=False)
    dot(cv, -2, -21, SLATE[1]); dot(cv, 2, -21, SLATE[1])
    # turret well
    well = disc(cv, 0, 0, 9.5); cv.put(well, SLATE[1]); cv.put(well & ~shrink(well), OL)
    # front: two sensor domes, the nose grille and red lamps
    for dx in (-4, 4):
        d = disc(cv, dx, 15, 2.4); plate(cv, d, base=3, ramp=SLATE, panel=False, seam=False); dot(cv, dx - 0.7, 14.3, SLATE[5])
    gr = P(cv, [(-8, 22), (8, 22), (6, 29), (-6, 29)]); cv.put(gr, SLATE[0])
    for gx in range(-6, 7, 2): line(cv, [(gx, 23), (gx * 0.8, 28)], SLATE[2])
    cv.put(gr & ~shrink(gr), OL)
    for dx in (-3, 3): dot(cv, dx, 30.5, RED); dot(cv, dx, 31.3, RED_D)
    # a few scuffs
    for _ in range(18):
        x, y = rng.uniform(-20, 20), rng.uniform(-30, 22); ix, iy = int(x + cv.w / 2), int(y + cv.h / 2)
        if hullm[iy, ix] and rng.random() < 0.5: cv.px[iy, ix] = SLATE[1]
    # the graft has got into it: red veins creep over the pods and deck from flesh packed into the seams
    hullm = cv.solid.copy()
    for sx in (-1, 1):
        thin_vein(cv, [(sx * 12, -12), (sx * 15, -9), (sx * 17.5, -9.5), (sx * 20, -6)], hullm)
        thin_vein(cv, [(sx * 12, 6), (sx * 14.5, 8), (sx * 14, 12), (sx * 17, 15)], hullm)
        thin_vein(cv, [(sx * 9.5, -16), (sx * 7, -13), (sx * 7.5, -10)], hullm)
        thin_vein(cv, [(sx * 10, 9), (sx * 8, 12), (sx * 8.5, 18), (sx * 6, 21)], hullm)
    thin_vein(cv, [(3, -27), (5.5, -24), (8, -24.5), (10, -21)], hullm)
    # a lump of graft flesh over the left engine louvres, and beads in the pod seams
    mass(cv, [(-6, -27, 3.6), (-3, -25.5, 2.6), (-8.5, -24, 2.2), (-2.5, -29, 1.8)], hullm)
    for (x, y, r) in ((-12, -10, 1.9), (12.2, -3, 1.6), (-12, 8.5, 1.5), (12, 13, 2.0), (9.2, 9.8, 1.3), (-8, 19.5, 1.3)):
        bead(cv, x, y, r, hullm)
    outline(cv); return cv

def gun(seed=202):
    """the turret: a squat armoured head with one long heavy barrel pointing down (+y), ribbed at the sleeve"""
    cv = Canvas(24, 60)
    b = P(cv, [(-2, 4), (2, 4), (2, 25), (-2, 25)]); cv.put(b, TRK[3]); cv.put(b & (cv.x < -0.6), TRK[4]); cv.put(b & (cv.x > 1), TRK[2])
    mz = P(cv, [(-2.8, 22), (2.8, 22), (2.8, 27), (-2.8, 27)]); cv.put(mz, TRK[2]); cv.put(mz & (cv.x < -1.5), TRK[3]); cv.put(mz & (np.abs(cv.y - 24.5) < 0.6), TRK[0])
    dot(cv, 0, 26.6, OL)
    sl = P(cv, [(-4.5, 2), (4.5, 2), (4, 11), (-4, 11)]); cv.put(sl, SLATE[4])
    for ry in (3, 5, 7, 9): cv.put(sl & (np.abs(cv.y - ry) < 0.55), SLATE[2])
    cv.put(sl & (cv.x < -3.3), SLATE[5])
    head = P(cv, [(-7, -7), (-4, -10), (4, -10), (7, -7), (7, 3), (4, 5), (-4, 5), (-7, 3)]); plate(cv, head, base=3, ramp=SLATE, panel=False)
    top = P(cv, [(-4, -8), (4, -8), (5, -5), (5, 1), (-5, 1), (-5, -5)]); plate(cv, top, base=4, ramp=SLATE, panel=False)
    hatch = disc(cv, -1.5, -4, 2); cv.put(hatch, SLATE[2]); cv.put(hatch & ~shrink(hatch), OL)
    dot(cv, 2.5, -5.5, GREEN); dot(cv, 2.5, -4.7, GREEN_D)
    gm = cv.solid.copy()
    thin_vein(cv, [(3.5, -1), (2.5, 2), (0.6, 4), (0.4, 9)], gm)
    bead(cv, 4.6, -1.5, 1.6, gm); bead(cv, -5, 1.5, 1.2, gm)
    outline(cv); return cv

GROUND = np.array(hx('#3a2418')[:3], float)
def dim(cv, k=0.82, warm=0.1):
    """v37 (Pat): sit it down on the planet: darker, and a touch of the ground's brown, so it reads as below you"""
    a = cv.px[..., 3] > 0; rgb = cv.px[..., :3].astype(float)
    rgb = rgb * k * (1 - warm) + GROUND * warm
    cv.px[..., :3] = np.where(a[..., None], np.clip(rgb, 0, 255), cv.px[..., :3]).astype(np.uint8); return cv

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    for f in range(4): save(hull(f), os.path.join(out, f'tank_hull_{f}.png'))
    save(gun(), os.path.join(out, 'tank_gun.png')); print('ok')
