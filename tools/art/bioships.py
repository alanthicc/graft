"""GRAFT's enemies as wet, half-mechanical bio-ships (run: python3 tools/art/bioships.py).

Glossy dark chitin shells grown over slick purple flesh, with ribbed metal engines, glowing vents and eye
clusters. Parts are separate sprites so the game can move them (jaws, gill blades, the brood sac, glow), and
slime strands are drawn by the game. Everything faces down the screen, at 2 pixels per game unit, and goes to
art/pixel as b_<monster>_<part>.png.
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from wetlib import *

OUT_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'pixel')
PARTS = {}
def keep(name, sc, pivot=True):
    """save a part and its glow layer; the manifest pivot is the scene's origin (0, 0) unless pivot=False (centre)"""
    sc.save(os.path.join(OUT_DIR, name + '.png'), os.path.join(OUT_DIR, name + '_glow.png'))
    PARTS[name] = sc
    w, h = sc.W / PXS, sc.H / PXS
    d = {'w': w, 'h': h}
    if pivot: d.update(px=round(-(sc.x0 + w / 2), 3), py=round(-(sc.y0 + h / 2), 3))
    MAN[name] = d
    if sc.glow[..., 3].any(): MAN[name + '_glow'] = dict(d)
MAN = {}

# ---------- drone: a lancer ----------
def drone_body():
    s = Scene(-23, -28, 23, 22, seed=3)
    for bl in ((0, -3, 7.5, 12), (0, 8, 5.5, 8), (-6, -8, 4.5, 5.5, 0.5), (6, -8, 4.5, 5.5, -0.5), (0, -16, 4.2, 4), (-5.5, 3, 3, 4, 0.3), (5.5, 3, 3, 4, -0.3)):
        s.blob('flesh', *bl[:4], h=2.6, rot=bl[4] if len(bl) > 4 else 0)
    s.bumps('flesh', 110, 0.9, 0.45)
    # a narrow dorsal spine with arched ribs grown over the flesh, gaps of flesh between them
    s.tube('shell', [(0, -17), (0, -7), (0, 4)], 2.4, 3.0, lift=2.6, flat=0.7)
    for y, w in ((-12.5, 6.2), (-6.5, 7.6), (-0.5, 7.0)):
        s.tube('shell', bez((-w, y + 2.6), (0, y - 2.6), (w, y + 2.6)), 1.25, 1.25, lift=3.6, flat=0.9)
    # curved horn plates closing into a beak
    for m in (1, -1):
        sx = lambda pts: [(x * m, y) for (x, y) in pts]
        s.tube('shell', sx(bez((4.5, 4.5), (7.5, 10), (1.2, 19))), 2.0, 0.4, lift=2.0, flat=0.8)
        s.tube('shell', sx(bez((4.5, -13), (11, -14.5), (17.5, -25))), 2.3, 0.35, lift=1.8, flat=0.85)
        s.tube('shell', sx(bez((7, -4), (12.5, -4.5), (16.5, -10.5))), 1.7, 0.3, lift=1.6, flat=0.85)
        s.tube('metal', [(3.4 * m, -14), (3.4 * m, -22.5)], 1.9, 1.9, mat='metal', lift=2.0, flat=0.9)
        s.vent(6.6 * m, -9.5, 1.7, 2.8, 0.4 * m, ribs=4)
        for (x, y, r) in ((2.9, 8.5, 1.0), (3.4, 11.2, 0.8), (2.5, 13.6, 0.6)): s.eye(x * m, y, r)
    for m in (1, -1):   # slick strands of sinew strung between shell and flesh
        for pts in (bez((2, -11), (5.5, -12.5), (9, -16)), bez((3, -4), (6.5, -5), (10.5, -6)), bez((5.5, 3), (7.5, 5.5), (6.5, 9))):
            s.tube('sinew', [(x * m, y) for (x, y) in pts], 0.55, 0.4, mat='flesh', lift=2.6, flat=1.0)
    s.render()
    for m in (1, -1): s._vent(3.4 * m, -22.6, 1.4, 0.8, 0, 0, VIOLET)   # engine mouths glow violet
    return s
def drone_jaw():   # right tusk, hinged at (0,0); the game mirrors it for the left
    s = Scene(-3, -3, 7, 13, seed=5)
    s.blob('flesh', 0.3, 0.3, 2.2, 2.2, h=1.6)
    s.tube('shell', bez((0, -0.5), (4.6, 4), (1.4, 11.8)), 1.9, 0.3, lift=1.2, flat=0.85)
    return s.render()

# ---------- sower: a brood carrier ----------
def pod(s, x, y, r):   # a glowing egg under wet skin
    s.after.append(('eye', x, y, r, [hexc(c) for c in ('4a0a30', '9c1a5a', 'e8467e', 'ffa0c6', 'fff0f6')]))
def sower_sac():   # the swollen brood abdomen behind the carapace; the game pulses it
    s = Scene(-20, -37, 20, 3, seed=7)
    for bl in ((0, -17, 13, 12), (0, -28, 8, 6.5), (-8.5, -13, 6.5, 8, 0.4), (8.5, -13, 6.5, 8, -0.4), (0, -5, 10, 6)):
        s.blob('flesh', *bl[:4], h=3.2, rot=bl[4] if len(bl) > 4 else 0)
    s.bumps('flesh', 120, 1.0, 0.45)
    for y in (-24, -10):   # ribbed metal clamps biting into the sac
        s.tube('metal', bez((-12.5, y + 3.5), (0, y - 3.5), (12.5, y + 3.5)), 1.1, 1.1, mat='metal', lift=2.6)
    s.tube('shell', [(0, -34), (0, -27)], 1.6, 0.8, lift=2.8, flat=0.8)
    for (x, y, r) in ((-6, -19.5, 2.4), (6, -20, 2.2), (0, -15, 2.6), (-10.5, -14, 1.7), (10.5, -14.5, 1.7), (-3, -29, 1.5), (3.5, -29, 1.4), (-5, -5, 1.6), (5, -5.5, 1.6)):
        pod(s, x, y, r)
    return s.render()
def sower_body():   # the carapace, head and seed tubes
    s = Scene(-24, -19, 24, 30, seed=11)
    for bl in ((0, 2, 11, 14), (0, 13, 8, 8), (-8.5, -6, 6, 7, 0.3), (8.5, -6, 6, 7, -0.3), (-9, 6, 5, 6), (9, 6, 5, 6)):
        s.blob('flesh', *bl[:4], h=2.8, rot=bl[4] if len(bl) > 4 else 0)
    s.bumps('flesh', 110, 0.9, 0.45)
    for x in (-6, 0, 6):   # ribbed metal seed tubes
        s.tube('metal', [(x * 0.7, 12), (x, 25.5 - abs(x) * 0.4)], 1.9, 1.9, mat='metal', lift=2.0, flat=0.9)
    s.tube('shell', [(0, -17), (0, 0), (0, 19.5)], 3.0, 1.6, lift=2.8, flat=0.7)
    for y, w in ((-11, 9), (-3, 11), (5, 10)):
        s.tube('shell', bez((-w, y + 3), (0, y - 3), (w, y + 3)), 1.3, 1.3, lift=3.6, flat=0.9)
    for m in (1, -1):
        sx = lambda pts: [(x * m, y) for (x, y) in pts]
        s.tube('shell', sx(bez((5, -13), (13, -13), (21.5, -18))), 3.0, 0.4, lift=2.2, flat=0.8)
        s.tube('shell', sx(bez((7, -3), (15, -3), (21.5, -5))), 2.6, 0.4, lift=2.0, flat=0.8)
        s.tube('shell', sx(bez((7, 8), (14, 10), (16.5, 15))), 2.0, 0.35, lift=1.8, flat=0.8)
        for pts in (bez((3, -8), (7, -9), (12, -11.5)), bez((4, 1), (8.5, 0.5), (13, -1)), bez((4, 10), (7, 11), (10.5, 12.5))):
            s.tube('sinew', sx(pts), 0.55, 0.4, mat='flesh', lift=2.9)
        s.vent(10 * m, -7.5, 2.2, 2.8, 0.5 * m, ribs=4); s.vent(10.5 * m, 3.5, 2.0, 2.5, 0.4 * m, ribs=3)
    for (x, y, r) in ((-1.8, 15, 0.9), (1.8, 15, 0.9), (0, 17.4, 0.75), (-2.6, 12.6, 0.6), (2.6, 12.6, 0.6)): s.eye(x, y, r)
    s.render()
    for x in (-6, 0, 6): s._vent(x, 25.6 - abs(x) * 0.4, 1.4, 0.8, 0, 0, VIOLET)
    return s
def sower_gill():   # right rear blade, hinged on its inner end at (0,0); it beats like a gill
    s = Scene(-3, -6, 17, 10, seed=13)
    s.blob('flesh', 3, 1.5, 4.5, 3.2, h=2.0); s.bumps('flesh', 20, 0.8, 0.4)
    s.tube('shell', bez((0, -1), (8, -3.5), (16, -1)), 2.4, 0.35, lift=1.6, flat=0.8)
    s.tube('shell', bez((5, 1.5), (9, 3), (11.5, 7.5)), 1.4, 0.3, lift=1.4, flat=0.85)
    s.vent(3.2, 2.6, 1.6, 1.2, 0, ribs=3)
    return s.render()

# ---------- needler: a wasp-lancet that dives ----------
def needler_body():
    s = Scene(-9, -17, 9, 23, seed=17)
    for bl in ((0, -10, 3.6, 6.5), (0, -1.5, 4.2, 4.5), (0, 5.5, 3.2, 3.6)):
        s.blob('flesh', *bl, h=2.2)
    s.bumps('flesh', 30, 0.8, 0.4)
    for y in (-14, -10.5, -7):
        s.tube('shell', bez((-3.6, y + 1.4), (0, y - 1.4), (3.6, y + 1.4)), 1.0, 1.0, lift=2.4, flat=0.9)
    s.tube('shell', [(0, -4.5), (0, 3)], 3.4, 2.6, lift=1.6, flat=0.75)
    s.tube('shell', bez((-3, 3), (0, 5.5), (3, 3)), 1.3, 1.3, lift=2.6)
    s.tube('metal', [(0, 7.5), (0, 21.5)], 1.5, 0.25, mat='metal', lift=1.6, flat=0.9)
    for m in (1, -1):
        s.tube('shell', [(1.6 * m, 6), (3.2 * m, 9), (1.4 * m, 11.5)], 0.9, 0.3, lift=1.6)
        s.tube('sinew', [(2.6 * m, -7), (4.6 * m, -4), (3.8 * m, -0.5)], 0.45, 0.35, mat='flesh', lift=2.0)
        s.eye(1.7 * m, 4.6, 0.75)
    s.vent(0, -12.5, 1.2, 1.6, 0, ribs=2)
    return s.render()
def needler_wing():   # right wing, root at (0,0), reaching out along +x; the game beats and mirrors it
    s = Scene(-2, -4, 16, 4, seed=19)
    s.tube('shell', bez((0, 0), (7, -2.2), (15, 0.4)), 1.6, 0.35, lift=0.6, flat=0.45)
    s.tube('sinew', bez((1, 0.8), (7, 1.6), (12, 1.2)), 0.5, 0.25, mat='flesh', lift=0.6)
    s.blob('flesh', 0.5, 0, 1.6, 1.6, h=1.4)
    return s.render()

# ---------- bloom: a spore bud that bursts ----------
def bloom():
    s = Scene(-14, -14, 14, 14, seed=23)
    s.blob('flesh', 0, 0, 5.5, 5.5, h=2.6); s.bumps('flesh', 24, 0.8, 0.4)
    for i in range(5):
        a = i * 2 * np.pi / 5 - np.pi / 2
        c, sn = np.cos(a), np.sin(a); c2, s2 = np.cos(a + 0.55), np.sin(a + 0.55); c3, s3 = np.cos(a + 0.95), np.sin(a + 0.95)
        s.blob('flesh', 6.5 * np.cos(a + 0.6), 6.5 * np.sin(a + 0.6), 2.6, 2.6, h=1.8)
        s.tube('shell', bez((3.5 * c, 3.5 * sn), (9.5 * c2, 9.5 * s2), (12.5 * c3, 12.5 * s3)), 2.0, 0.3, lift=1.8, flat=0.85)
    s.vent(0, 0, 2.6, 2.6, 0, ribs=3, ramp=EYE)
    return s.render()

# ---------- husk: an armoured brood turret; the game draws its tracking iris ----------
def husk():
    s = Scene(-24, -24, 24, 24, seed=29)
    s.blob('flesh', 0, 0, 19, 19, h=3.0); s.bumps('flesh', 90, 1.0, 0.5)
    for i in range(9):
        a = i * 2 * np.pi / 9 + 0.2
        c, sn = np.cos(a), np.sin(a)
        s.tube('shell', bez((9.5 * c, 9.5 * sn), (15 * np.cos(a + 0.12), 15 * np.sin(a + 0.12)), (20.5 * np.cos(a + 0.3), 20.5 * np.sin(a + 0.3))), 4.6, 1.2, lift=2.6, flat=0.55)
        s.tube('sinew', [(8 * np.cos(a + 0.36), 8 * np.sin(a + 0.36)), (14.5 * np.cos(a + 0.4), 14.5 * np.sin(a + 0.4))], 0.5, 0.4, mat='flesh', lift=3.4)
    s.tube('metal', ring(0, 0, 8.6, n=48), 1.5, 1.5, mat='metal', lift=3.6)
    s.carve('flesh', s.ell(0, 0, 7.4, 7.4), 2.5)
    s.vent(0, 0, 7.0, 7.0, 0, ribs=0)
    s.rib_col = FLESH[0]
    sc = s.render(vent_ramp=[hexc(c) for c in ('0a0208', '1a0614', '2e0a22', '3e1030', '501640')])
    sc.glow[...] = 0
    return sc

# ---------- the Pollen Gate: rings of horn blades and flesh tongues around a maw ----------
def gate_blade():   # one outer blade, pointing out along +y, centred on its image
    s = Scene(-11, -27, 11, 27, seed=31)
    s.blob('flesh', 0, -21, 6, 5, h=2.4); s.blob('flesh', 1, -12, 4, 6, h=2.0); s.bumps('flesh', 24, 0.8, 0.4)
    s.tube('shell', bez((-1, -22), (7, -2), (1.5, 26)), 6.0, 0.6, lift=2.0, flat=0.6)
    s.tube('shell', bez((-5, -16), (-6, -4), (-3, 6)), 1.8, 0.3, lift=1.8)
    s.tube('sinew', bez((-4, -20), (-1, -14), (3, -12)), 0.5, 0.4, mat='flesh', lift=2.8)
    return s.render()
def gate_petal():   # one inner tongue of flesh with a vent
    s = Scene(-8, -15, 8, 15, seed=37)
    for bl in ((0, -9, 4.5, 5), (0, 0, 5, 6), (0, 9, 3.5, 4.5)): s.blob('flesh', *bl, h=2.4)
    s.bumps('flesh', 30, 0.8, 0.45)
    for m in (1, -1): s.tube('shell', bez((4 * m, -12), (6.5 * m, 1), (0.8 * m, 14)), 1.2, 0.35, lift=2.2)
    s.vent(0, 0.5, 2.2, 4.0, 0, ribs=4)
    return s.render()
def gate_core():
    s = Scene(-21, -21, 21, 21, seed=41)
    s.blob('flesh', 0, 0, 18, 18, h=2.6); s.bumps('flesh', 60, 1.0, 0.45)
    s.tube('shell', ring(0, 0, 15, n=56), 4.2, 4.2, lift=1.8, flat=0.6)
    for i in range(10):
        a = i * 2 * np.pi / 10
        s.tube('shell', [(12 * np.cos(a), 12 * np.sin(a)), (7.5 * np.cos(a + 0.12), 7.5 * np.sin(a + 0.12))], 1.6, 0.3, lift=2.8)
    for i in range(5):
        a = i * 2 * np.pi / 5 + 0.3
        s.tube('metal', [(14 * np.cos(a), 14 * np.sin(a)), (19 * np.cos(a), 19 * np.sin(a))], 1.5, 1.5, mat='metal', lift=2.6)
    s.carve('flesh', s.ell(0, 0, 7.5, 7.5), 1.2)
    s.vent(0, 0, 6.0, 6.0, 0, ribs=5, ramp=EYE)
    return s.render()

# ---------- the Lattice Warden: a living core in a ribcage, held by six knots ----------
def warden_knot():
    s = Scene(-12, -12, 12, 12, seed=43)
    s.blob('flesh', 0, 0, 8, 8, h=2.6); s.bumps('flesh', 26, 0.8, 0.45)
    for i in range(4):
        a = i * np.pi / 2 + 0.4
        s.tube('shell', bez((4 * np.cos(a), 4 * np.sin(a)), (8 * np.cos(a + 0.2), 8 * np.sin(a + 0.2)), (11.5 * np.cos(a + 0.5), 11.5 * np.sin(a + 0.5))), 2.2, 0.3, lift=1.8, flat=0.8)
    s.eye(0, 0, 2.2)
    return s.render()
def warden_heart(kind='heart'):
    s = Scene(-30, -28, 30, 28, seed=47)
    for bl in ((0, 0, 17, 16), (-9, -6, 9, 9), (9, -6, 9, 9), (0, 10, 10, 9)): s.blob('flesh', *bl, h=3.2)
    s.bumps('flesh', 120, 1.1, 0.5)
    for i, y in enumerate((-14, -6, 2, 10)):
        w = (19, 23, 23, 19)[i]
        for m in (1, -1):
            s.tube('shell', bez((2.5 * m, y - 3), (w * 0.8 * m, y - 4), (w * m, y + 6)), 2.0, 0.5, lift=3.0, flat=0.85)
    s.tube('shell', [(0, -22), (0, -4), (0, 20)], 2.6, 1.6, lift=3.2, flat=0.75)
    for m in (1, -1):
        s.tube('metal', bez((-0 + 8 * m, -21), (16 * m, -18), (22 * m, -10)), 1.6, 1.6, mat='metal', lift=3.0)
        s.vent(11 * m, -1, 3.0, 4.5, 0.35 * m, ribs=4); s.vent(7 * m, 13, 2.4, 3.2, -0.3 * m, ribs=3)
    for (x, y, r) in ((-2.5, 17, 1.2), (2.5, 17, 1.2), (0, 20, 1.0)): s.eye(x, y, r)
    if kind == 'hot': return s.render(ramps={'flesh': HOTFLESH}, vent_ramp=ORANGE)
    if kind == 'calc':
        s.after = []
        return s.render(ramps={'flesh': BONE, 'shell': BONE})
    return s.render()

if __name__ == '__main__':
    import json
    keep('b_drone_body', drone_body()); keep('b_drone_jaw', drone_jaw())
    keep('b_sower_sac', sower_sac()); keep('b_sower_body', sower_body()); keep('b_sower_gill', sower_gill())
    keep('b_needler_body', needler_body()); keep('b_needler_wing', needler_wing())
    keep('b_bloom', bloom()); keep('b_husk', husk())
    keep('b_gate_blade', gate_blade(), False); keep('b_gate_petal', gate_petal(), False); keep('b_gate_core', gate_core())
    keep('b_warden_knot', warden_knot())
    for k in ('heart', 'hot', 'calc'): keep('b_warden_' + k, warden_heart(k))
    mp = os.path.join(OUT_DIR, 'manifest.json'); man = json.load(open(mp))
    for k in [k for k in man if k.startswith('b_')]: del man[k]
    man.update(MAN); json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print('drew', ', '.join(PARTS))
