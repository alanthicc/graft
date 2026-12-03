# GRAFT v36: Stage 1's background pieces redone in the steel pixel style.
#  st_carrier (+ _glow, _shadow): the flying carrier you launch from, plated like the warships, with four lift fans,
#    an island tower to starboard, the centre catapult and the two wingman rails, and a scorch aft where it was hit.
#    Drawn 1 design unit = 1 game unit, anchored where your ship sits on the catapult.
#  st_wing: the wingman, an allied interceptor with a cyan canopy and an amber squad stripe, big enough to notice.
#  st_puff_<size><v>: smoke puffs in hand-pixelled lobes with an ink rim, lit from the upper left (sizes s, m, l).
#  st_flame_<size><v>: fire blobs, white-hot core through yellow and orange to a red rim.
#   python3 tools/art/steel/stage1bg.py
import json, math, os, sys
from PIL import Image, ImageFilter
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import v19
from v19 import K, OUT, export, MAN
from steellib import RAMPS, ell, blade, hx
C = RAMPS['cyan']; G = RAMPS['gun']
AMB = [hx('#5a3a12'), hx('#a86a1e'), hx('#ffb347'), hx('#ffe0a0')]

# ---------------- the carrier ----------------
CW, CH, CAX, CAY = 220, 600, 110, 266        # design size; the anchor (your ship on the catapult)
def carrier():
    s = K(CW, CH, 2); c = CAX; Y = lambda y: y + CAY
    # lift fans on outriggers, under everything else
    for fx, fy in ((-88, -96), (88, -96), (-88, 186), (88, 186)):
        s.p([(c + fx * 0.6, Y(fy - 9)), (c + fx, Y(fy - 7)), (c + fx, Y(fy + 7)), (c + fx * 0.6, Y(fy + 9))], 'gun', 3)
        s.p([(c + fx * 0.62, Y(fy - 4)), (c + fx * 0.9, Y(fy - 3)), (c + fx * 0.9, Y(fy + 3)), (c + fx * 0.62, Y(fy + 4))], 'steel', 4)
        s.p(ell(c + fx, Y(fy), 19, 19, 32), 'gun', 2)
        s.p(ell(c + fx, Y(fy), 16, 16, 32), 'gun', 1, rim=False)
        # the blades and hub are st_rotor_<n>, drawn spinning by the game over this empty well
        for k in range(10):
            a = k * math.pi / 5; s.dot(c + fx + math.cos(a) * 10, Y(fy) + math.sin(a) * 10, G[1])
        for k in range(16):
            a = k * math.pi / 8; s.dot(c + fx + math.cos(a) * 17.5, Y(fy) + math.sin(a) * 17.5, C[3], C[2])
    # lower hull: a long armoured hull tapering to a ram bow
    s.sym([(c, Y(-266)), (c - 24, Y(-250)), (c - 50, Y(-200)), (c - 64, Y(-120)), (c - 70, Y(-20)), (c - 70, Y(200)), (c - 64, Y(304)), (c - 30, Y(318)), (c, Y(318))], 'gun', 3)
    # side belts: stepped armour along both flanks
    for k in range(9):
        y0 = -150 + k * 48
        s.sym([(c - 62, Y(y0)), (c - 69, Y(y0 + 6)), (c - 69, Y(y0 + 40)), (c - 62, Y(y0 + 44))], 'steel', 3 + (k % 2), dl=0)
    # the flight deck
    s.sym([(c, Y(-258)), (c - 20, Y(-244)), (c - 44, Y(-198)), (c - 57, Y(-120)), (c - 62, Y(-20)), (c - 62, Y(296)), (c - 56, Y(306)), (c, Y(306))], 'steel', 3, dl=0)
    # deck panels in rows, two columns each side of the catapult
    for r in range(17):
        y0 = -112 + r * 24
        for x0, x1 in ((14, 34), (36, 58)):
            if x1 > 58 - (8 if y0 < -60 else 0): x1 = 58 - (8 if y0 < -60 else 0)
            lv = 4 + ((r + (x0 > 20)) % 2)
            s.sym([(c - x0, Y(y0 + 1)), (c - x1, Y(y0 + 1)), (c - x1, Y(y0 + 22)), (c - x0, Y(y0 + 22))], 'steel', lv, dl=0)
    # two deck elevators and a row of vents break up the plating
    for ex, ey in ((-36, 120), (36, 236)):
        s.p([(c + ex - 17, Y(ey - 15)), (c + ex + 17, Y(ey - 15)), (c + ex + 17, Y(ey + 15)), (c + ex - 17, Y(ey + 15))], 'gun', 2)
        s.p([(c + ex - 15, Y(ey - 13)), (c + ex + 15, Y(ey - 13)), (c + ex + 15, Y(ey + 13)), (c + ex - 15, Y(ey + 13))], 'steel', 6)
        s.p([(c + ex - 11, Y(ey - 9)), (c + ex + 11, Y(ey - 9)), (c + ex + 11, Y(ey + 9)), (c + ex - 11, Y(ey + 9))], 'steel', 5)
        for k in range(5): s.dot(c + ex - 14 + k * 7, Y(ey - 14), AMB[2]); s.dot(c + ex - 14 + k * 7, Y(ey + 14), AMB[2])
    for k in range(6):
        y = -20 + k * 9
        s.p([(c - 54, Y(y)), (c - 44, Y(y)), (c - 44, Y(y + 5)), (c - 54, Y(y + 5))], 'gun', 1, rim=False)
    # forward deck: long chevron plates up to the bow
    for k in range(5):
        y0 = -236 + k * 26; w = 14 + k * 8
        s.sym([(c - 10, Y(y0 + 2)), (c - w, Y(y0 + 10)), (c - w, Y(y0 + 22)), (c - 10, Y(y0 + 16))], 'steel', 5 + (k % 2), dl=0)
    # bow ram plates
    s.sym([(c, Y(-264)), (c - 8, Y(-252)), (c - 10, Y(-238)), (c, Y(-232))], 'steel', 7)
    # the centre catapult groove, with its rails (the emitters are lit by the game)
    s.p([(c - 9, Y(-252)), (c + 9, Y(-252)), (c + 9, Y(36)), (c - 9, Y(36))], 'gun', 1)
    s.sym([(c - 7, Y(-248)), (c - 4.5, Y(-248)), (c - 4.5, Y(32)), (c - 7, Y(32))], 'steel', 5, dl=0)
    s.p([(c - 2, Y(-248)), (c + 2, Y(-248)), (c + 2, Y(32)), (c - 2, Y(32))], 'gun', 0, rim=False)
    # the jet blast deflector behind the catapult
    s.p([(c - 13, Y(40)), (c + 13, Y(40)), (c + 11, Y(50)), (c - 11, Y(50))], 'steel', 6)
    # the wingman rails
    for sd in (-1, 1):
        x = c + sd * 30
        s.p([(x - 4, Y(-44)), (x + 4, Y(-44)), (x + 4, Y(94)), (x - 4, Y(94))], 'gun', 1)
        s.p([(x - 1, Y(-40)), (x + 1, Y(-40)), (x + 1, Y(90)), (x - 1, Y(90))], 'steel', 5, rim=False)
        s.p([(x - 8, Y(98)), (x + 8, Y(98)), (x + 7, Y(105)), (x - 7, Y(105))], 'steel', 6)
        for y in range(-40, 92, 12): s.dot(x + sd * 6, Y(y), AMB[2], AMB[1])
    # the island tower to starboard
    ix = c + 52
    s.p([(ix - 10, Y(-50)), (ix + 14, Y(-56)), (ix + 16, Y(70)), (ix - 10, Y(74))], 'steel', 4)
    s.p([(ix - 7, Y(-42)), (ix + 11, Y(-46)), (ix + 12, Y(36)), (ix - 7, Y(40))], 'steel', 6)
    s.p([(ix - 4, Y(-34)), (ix + 8, Y(-36)), (ix + 8, Y(8)), (ix - 4, Y(10))], 'steel', 7)
    s.p(ell(ix + 2, Y(52), 6, 6, 18), 'gun', 3)
    s.p(ell(ix + 2, Y(52), 3, 3, 12), 'steel', 6)
    s.line([(ix - 3, Y(-30)), (ix + 7, Y(-32))], C[4], C[3])
    s.line([(ix - 3, Y(-24)), (ix + 7, Y(-26))], C[3], C[2])
    # stern: the engine block and four nozzles
    s.sym([(c - 6, Y(290)), (c - 40, Y(292)), (c - 42, Y(318)), (c - 6, Y(318))], 'gun', 2, dl=0)
    for x in (-32, -14, 14, 32):
        s.p(ell(c + x, Y(314), 6, 5, 18), 'gun', 1, rim=False)
        s.p(ell(c + x, Y(314), 3, 2.5, 12), 'cyan', 3, rim=False)
        s.dot(c + x, Y(314), C[5], C[4], 1)
    # the scorch aft to port, where it has already been hit
    sx, sy = c - 34, Y(222)
    s.p([(sx - 14, sy - 10), (sx - 2, sy - 16), (sx + 12, sy - 8), (sx + 10, sy + 10), (sx - 4, sy + 14), (sx - 16, sy + 4)], 'gun', 1, rim=False)
    s.p([(sx - 7, sy - 5), (sx + 3, sy - 8), (sx + 6, sy + 2), (sx - 3, sy + 7)], 'gun', 0, rim=False)
    s.line([(sx - 9, sy + 2), (sx - 1, sy - 3), (sx + 7, sy + 1)], AMB[2], AMB[1])
    # deck edge lines and amber hazard dashes at the bow
    for y in range(-180, 300, 16): s.dot(c - 59, Y(y), AMB[1]); s.dot(c + 59, Y(y), AMB[1])
    for k in range(6): s.line([(c - 18 + k * 7, Y(-226)), (c - 15 + k * 7, Y(-222))], AMB[2])
    return s

# ---------------- the wingman ----------------
def wingman():
    s = K(30, 36, 2); c = 15
    s.sym([(c, 1), (c - 3, 8), (c - 4, 16), (c - 14, 26), (c - 13.5, 29), (c - 4, 27), (c - 3.5, 33), (c, 34)], 'steel', 4)
    s.sym([(c - 4.5, 17), (c - 12, 25), (c - 11, 26.5), (c - 4.5, 23)], 'steel', 6)          # wing panel
    s.sym([(c - 4, 26), (c - 8, 33), (c - 6.5, 34), (c - 3, 31)], 'steel', 3)                  # tail fins
    s.sym([(c - 1.6, 3), (c - 2.6, 10), (c - 2.6, 30), (c - 1.4, 32)], 'steel', 6, dl=0)     # spine
    s.p(ell(c, 11, 1.8, 4.2, 16), 'cyan', 3)                                                   # canopy
    s.dot(c - 0.5, 9.5, C[5])
    s.line([(c - 11, 26), (c - 5, 20)], AMB[2], AMB[1], mirror=True)                           # squad stripe
    s.dot(c - 13.5, 28, (255, 74, 90), (255, 74, 90)); s.dot(c + 13.5, 28, (90, 255, 140), (90, 255, 140))
    s.dot(c - 2, 34.5, C[4], C[3]); s.dot(c + 2, 34.5, C[4], C[3])
    return s

# ---------------- smoke and fire ----------------
SMOKE = [hx(c) for c in ['#0d0e12', '#1d1d24', '#2c2c35', '#3f3e49', '#55545f', '#6e6d78']]
FIRE = [hx(c) for c in ['#3a0d0a', '#8a1f12', '#d2461c', '#ff8a2a', '#ffc65a', '#fff3c8']]
LIGHT = np.array([-0.55, -0.6, 0.58]); LIGHT /= np.linalg.norm(LIGHT)
def lobes(r, seed, n):
    rng = np.random.RandomState(seed); out = [(0.0, 0.0, r * 0.62)]
    for i in range(n):
        a = rng.uniform(0, 2 * math.pi); d = rng.uniform(0.25, 0.5) * r
        out.append((math.cos(a) * d, math.sin(a) * d * 0.85, r * rng.uniform(0.34, 0.5)))
    return out
def blob(r, seed, ramp, fire=False, n=5):
    """r is the radius in pixels. Each pixel takes the lobe that is highest there (a sphere), shaded by its normal."""
    sz = int(math.ceil(r * 2 + 4)); cx = cy = sz / 2
    ys, xs = np.mgrid[0:sz, 0:sz] + 0.5
    hgt = np.full((sz, sz), -1.0); nrm = np.zeros((sz, sz, 3)); lob = np.full((sz, sz), -1)
    for k, (lx, ly, lr) in enumerate(lobes(r, seed, n)):
        dx = (xs - cx - lx) / lr; dy = (ys - cy - ly) / lr; d2 = dx * dx + dy * dy
        inside = d2 < 1; h = np.sqrt(np.maximum(0, 1 - d2)) * lr + (lr * 0.3)
        better = inside & (h > hgt)
        hgt[better] = h[better]; lob[better] = k
        nz = np.sqrt(np.maximum(0, 1 - d2))
        nrm[better] = np.stack([dx, dy, nz], -1)[better]
    solid = lob >= 0
    if fire:
        # fire is hottest in the middle and burns out toward the rim
        rr = np.hypot(xs - cx, ys - cy) / r
        v = (1 - rr) * 1.25 + (nrm @ LIGHT) * 0.25
        lv = np.clip(np.floor(v * (len(ramp) - 1) + 0.5), 1, len(ramp) - 1).astype(int)
    else:
        v = np.clip(nrm @ LIGHT, 0, 1)
        lv = np.clip(np.floor(1.2 + v * (len(ramp) - 2.0) + 0.5), 1, len(ramp) - 1).astype(int)
        # seams where one lobe sits on another, so the puff reads as a cluster
        seam = solid & ((np.roll(lob, 1, 0) != lob) & (np.roll(lob, 1, 0) >= 0) | (np.roll(lob, 1, 1) != lob) & (np.roll(lob, 1, 1) >= 0))
        lv[seam] = np.maximum(1, lv[seam] - 1)
    out = np.zeros((sz, sz, 4), np.uint8)
    rmp = np.array(ramp)
    out[solid, :3] = rmp[lv[solid]]; out[solid, 3] = 255
    edge = solid & ~(np.roll(solid, 1, 0) & np.roll(solid, -1, 0) & np.roll(solid, 1, 1) & np.roll(solid, -1, 1))
    out[edge, :3] = rmp[0] if not fire else rmp[1]
    return Image.fromarray(out, 'RGBA')

ROT_N = 12   # rotor frames across one blade gap (60 degrees); the game cycles them
def rotor(f):
    s = K(36, 36, 2); c = 18
    a0 = 0.3 + f * (math.pi / 3) / ROT_N
    for b in range(6):
        a = a0 + b * math.pi / 3
        P = lambda r, d: (c + math.cos(a + d) * r, c + math.sin(a + d) * r)
        s.p([P(4, 0), P(15, 0.2), P(14, 0.55), P(4, 0.5)], 'steel', 4)
        s.p([P(5, 0.05), P(13.5, 0.22), P(13, 0.36), P(5, 0.25)], 'steel', 5, rim=False)
    s.p(ell(c, c, 5, 5, 16), 'steel', 6)
    s.p(ell(c, c, 2, 2, 10), 'gun', 1, rim=False)
    return s

def put(name, im):
    im.save(os.path.join(OUT, name + '.png'))
    MAN[name] = {'w': im.size[0] / 2, 'h': im.size[1] / 2, 'px': 0, 'py': 0}

def main():
    v19.SC = 1.0
    d = export('st_carrier', carrier(), CAX, CAY, pad=4, blur=2.4)
    # the shadow: the carrier's silhouette, solid
    a = np.array(Image.open(os.path.join(OUT, 'st_carrier.png')))
    sh = np.zeros_like(a); sh[a[..., 3] > 0] = [4, 8, 16, 255]
    Image.fromarray(sh).save(os.path.join(OUT, 'st_carrier_shadow.png')); MAN['st_carrier_shadow'] = dict(d)
    export('st_wing', wingman(), 15, 18, pad=3, blur=1.6)
    for f in range(ROT_N): export('st_rotor_%d' % f, rotor(f), 18, 18, pad=2, glow=False)
    # smoke puffs from a wisp to a big billow, and flames to match; the game picks the size nearest what it needs
    for size, r, n in (('s', 5, 3), ('m', 9, 5), ('l', 14, 6), ('x', 24, 7), ('y', 40, 8), ('z', 64, 9)):
        for v in range(3):
            put('st_puff_%s%d' % (size, v), blob(r, 100 + v * 7 + r, SMOKE, n=n))
            if size in 'smlx':
                put('st_flame_%s%d' % (size, v), blob(r * 0.8, 300 + v * 5 + r, FIRE, fire=True, n=max(3, n - 1)))
    man_p = os.path.join(OUT, 'manifest.json'); man = json.load(open(man_p)); man.update(MAN)
    json.dump(man, open(man_p, 'w'), indent=1)
    print('done', len(MAN))

if __name__ == '__main__':
    main()
