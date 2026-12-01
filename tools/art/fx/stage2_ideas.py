# GRAFT v47: bolder concepts for Stage 2's small enemies (Pat: make them bolder, more like creatures).
# Two ideas each for the mite, the leech and the lamprey. Every sprite points down the screen (+y), like the game's.
#   python3 tools/art/fx/stage2_ideas.py OUTDIR
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (Canvas, poly_fn, plate, line, dot, disc, mass, eye, outline, grow, shrink, shift,
                       save, OL, STEEL, DARK, FLESH, CORE, AMBER, BONE, hx)

def P(cv, pts): return cv.cover(poly_fn(pts))
GLASS = [hx(c) for c in ('#16243a', '#2a4466', '#4f7aa6', '#9cc8ec')]

# ---------------- mites ----------------
def mite_tick(seed=1):
    """A. the Tick: a swollen, veined blood sac behind a small steel shield, six hooked legs, a red needle mouth"""
    cv = Canvas(32, 32)
    for sx in (-1, 1):
        for k, (y0, a) in enumerate(((1, -0.6), (3.5, 0.0), (6, 0.6))):
            pts = [(sx * 4, y0), (sx * 10, y0 - 3 + a * 4), (sx * 13, y0 + 2 + a * 4), (sx * 12, y0 + 4 + a * 4)]
            line(cv, pts, STEEL[1], 2); line(cv, pts[1:3], STEEL[3], 1)
    m = mass(cv, [(0, -6, 7.4), (-3.5, -9, 4.2), (3.5, -9, 4.2), (0, -12, 3.6), (0, -2, 5)])
    line(cv, [(0, -14), (-2, -9), (0, -4)], FLESH[1], 1, m); line(cv, [(3, -12), (4, -7)], FLESH[1], 1, m)
    cv.put(disc(cv, -2.5, -8, 1.6), CORE[3]); dot(cv, -3, -8.5, CORE[5])
    sh = P(cv, [(-6, 7), (-6.5, 1), (-4, -2), (4, -2), (6.5, 1), (6, 7), (2.5, 9), (-2.5, 9)])
    plate(cv, sh, base=3, panel=False)
    line(cv, [(0, -1), (0, 8)], STEEL[1], 1, sh)
    dot(cv, -2, 6, CORE[3]); dot(cv, 2, 6, CORE[3])
    line(cv, [(0, 9), (0, 14)], CORE[2], 1); dot(cv, 0, 14.5, CORE[4])
    outline(cv); return cv

def mite_dart(seed=2):
    """B. the Dart: a needle-nosed wasp with swept glass wings and a glowing sac in its tail"""
    cv = Canvas(30, 32)
    for sx in (-1, 1):
        w = P(cv, [(sx * 2, -1), (sx * 13, -7), (sx * 12, -2), (sx * 4, 3)])
        cv.put(w, GLASS[1]); cv.put(w & ~shrink(w), GLASS[2])
        line(cv, [(sx * 3, 0), (sx * 11, -5)], GLASS[3], 1, w)
    mass(cv, [(0, -6, 3.6), (0, -10, 2.8), (0, -13, 1.8)])
    cv.put(disc(cv, 0, -9, 1.4), CORE[3]); dot(cv, -0.5, -9.5, CORE[5])
    th = disc(cv, 0, 0, 4.2, 1.15); plate(cv, th, base=3, panel=False)
    hd = P(cv, [(-2.6, 4), (2.6, 4), (0.6, 9), (-0.6, 9)]); plate(cv, hd, base=2, panel=False, bevel=False)
    line(cv, [(0, 9), (0, 14)], BONE[3], 1); dot(cv, 0, 14.5, CORE[4])
    dot(cv, -1.4, 5, CORE[3]); dot(cv, 1.4, 5, CORE[3])
    outline(cv); return cv

# ---------------- leeches (the front, +y, is what latches onto a host) ----------------
def leech_maw(seed=3):
    """A. the Maw: a fat slug of flesh behind a steel collar, its front one round sucker ringed with teeth"""
    cv = Canvas(30, 40)
    mass(cv, [(0, -12, 3.6), (0, -8, 5.2), (0, -2, 6.6), (-3, -6, 3.8), (3, -6, 3.8)])
    sac = disc(cv, 0, -9, 2.6); cv.put(sac, CORE[2]); cv.put(disc(cv, -0.6, -9.6, 1.2), CORE[4])
    col = disc(cv, 0, 5, 7.4, 0.55); plate(cv, col, base=3, panel=False)
    for x in (-5, -2.5, 0, 2.5, 5): dot(cv, x, 4.2, STEEL[1])
    dot(cv, -4, 3.4, CORE[3]); dot(cv, 4, 3.4, CORE[3])
    mo = disc(cv, 0, 11, 6); cv.put(mo, FLESH[1]); cv.put(mo & ~shrink(mo), FLESH[0])
    for i in range(10):
        a = i * math.pi / 5; dot(cv, math.cos(a) * 4.6, 11 + math.sin(a) * 4.6, BONE[4])
    th = disc(cv, 0, 11, 2.4); cv.put(th, CORE[1]); dot(cv, 0, 11, CORE[3])
    outline(cv); return cv

def leech_hook(seed=4):
    """B. the Hook: an armoured crab body with two hooked pincers, dragging a swollen glass sac full of blood"""
    cv = Canvas(32, 40)
    sac = disc(cv, 0, -9, 6.6, 1.15); cv.put(sac, GLASS[1])
    mass(cv, [(0, -9, 4.4), (-1.5, -12, 2.6)], sac, ramp=CORE)
    cv.put(sac & ~shrink(sac), GLASS[2]); dot(cv, -3, -14, GLASS[3]); dot(cv, -2, -15, GLASS[3])
    for sx in (-1, 1):
        cl = P(cv, [(sx * 3, 2), (sx * 9, 4), (sx * 10, 10), (sx * 7, 15), (sx * 3, 16), (sx * 5, 12), (sx * 6, 8), (sx * 3, 6)])
        plate(cv, cl, base=3, panel=False)
        dot(cv, sx * 4, 15, BONE[4])
        for k in (-1, 1):
            pts = [(sx * 5, -1 + k * 2), (sx * 11, -3 + k * 3), (sx * 13, 1 + k * 3)]
            line(cv, pts, STEEL[1], 1)
    body = disc(cv, 0, 1, 6.2, 0.8); plate(cv, body, base=2, panel=False)
    line(cv, [(-4, 0), (4, 0)], STEEL[1], 1, body)
    dot(cv, -2, 4, CORE[3]); dot(cv, 2, 4, CORE[3])
    outline(cv); return cv

# ---------------- lampreys: a head and a body segment (the game strings segments behind the head) ----------------
def lam_serpent_head(seed=5):
    """A. the Serpent: an armoured skull with its jaws split wide, teeth and a burning eye in the throat"""
    cv = Canvas(34, 36)
    for sx in (-1, 1):
        fin = P(cv, [(sx * 6, -8), (sx * 15, -14), (sx * 12, -6), (sx * 8, -3)]); plate(cv, fin, base=2, panel=False)
        jaw = P(cv, [(sx * 2, 2), (sx * 9, 0), (sx * 10, 7), (sx * 6, 15), (sx * 3, 13), (sx * 5, 7)])
        plate(cv, jaw, base=3, panel=False)
        for k in range(3): dot(cv, sx * (4.8 - k * 0.2), 7 + k * 2.5, BONE[4])
    th = P(cv, [(-4, 2), (4, 2), (2, 12), (-2, 12)]); cv.put(th, FLESH[1])
    eye(cv, 0, 6, 2.6, slit=True)
    sk = P(cv, [(-8, -12), (-4, -15), (4, -15), (8, -12), (9, -1), (4, 3), (-4, 3), (-9, -1)]); plate(cv, sk, base=3, panel=False)
    line(cv, [(0, -14), (0, 2)], STEEL[1], 1, sk)
    for sx in (-1, 1): dot(cv, sx * 5, -3, AMBER)
    outline(cv); return cv

def lam_serpent_seg(alt=0, seed=6):
    """a vertebra: a deep steel collar with two back-swept spines, a cord of flesh running through it to the next one,
    and a glowing gill on each flank"""
    cv = Canvas(32, 26)
    m = mass(cv, [(0, -6, 4.4), (0, -9, 3.6), (-2.5, -4, 2.6), (2.5, -4, 2.6)])
    for sx in (-1, 1):
        sp = P(cv, [(sx * 6, 2), (sx * (14 + alt), -7), (sx * 11, -6), (sx * 6, -2)]); plate(cv, sp, base=2, panel=False, bevel=False)
    ring = disc(cv, 0, 2, 7.6, 0.95); plate(cv, ring, base=3, panel=False)
    for sx in (-1, 1):
        g = P(cv, [(sx * 4.5, -1), (sx * 6.5, 0), (sx * 6.5, 5), (sx * 4.5, 6)]); cv.put(g, CORE[2]); cv.put(g & shift(g, 0, 1) & ~shift(g, 0, -1), CORE[3])
    dk = P(cv, [(-2.5, -4), (2.5, -4), (1.5, 8), (-1.5, 8)]) & ring; cv.put(dk, STEEL[1])
    dot(cv, 0, 1, AMBER if alt else STEEL[4])
    outline(cv); return cv

def lam_centi_head(seed=7):
    """B. the Centipede: a domed head with two scything mandibles and long feelers sweeping ahead"""
    cv = Canvas(34, 36)
    for sx in (-1, 1):
        line(cv, [(sx * 3, 6), (sx * 8, 12), (sx * 13, 16)], STEEL[2], 1)
        md = P(cv, [(sx * 3, 3), (sx * 9, 5), (sx * 10, 11), (sx * 6, 15), (sx * 7, 10), (sx * 4, 7)])
        cv.put(md, BONE[3]); cv.put(md & ~shrink(md), BONE[1]); dot(cv, sx * 6, 14, BONE[4])
    hd = disc(cv, 0, -2, 8.4, 0.95); plate(cv, hd, base=3, panel=False)
    pl = disc(cv, 0, -5, 5, 0.8); plate(cv, pl, base=4, panel=False, bevel=False)
    for sx in (-1, 1):
        e = disc(cv, sx * 4, 2, 1.8); cv.put(e, CORE[2]); dot(cv, sx * 4 - 0.5, 1.5, CORE[5])
    mass(cv, [(-6, -8, 2.2), (-8, -5, 1.5)], hd)
    outline(cv); return cv

def lam_centi_seg(alt=0, seed=8):
    """a body section: a broad arched plate over flesh with a pair of jointed legs; alternate sections swing the legs the other way"""
    cv = Canvas(36, 24)
    sw = 1 if alt else -1
    mass(cv, [(0, -6, 4.4), (-3, -5, 3), (3, -5, 3)])
    for sx in (-1, 1):
        pts = [(sx * 7, 1), (sx * 12, -2 + sw * 2), (sx * 16, 4 + sw * 3)]
        line(cv, pts, STEEL[1], 2); line(cv, pts, STEEL[3], 1); dot(cv, sx * 16, 5 + sw * 3, BONE[4])
    sg = disc(cv, 0, 1, 9, 0.78); plate(cv, sg, base=3 if alt else 2, panel=False)
    inner = disc(cv, 0, 0, 5.5, 0.6); plate(cv, inner, base=4 if alt else 3, panel=False, bevel=False)
    for sx in (-1, 1): dot(cv, sx * 6.5, 3, CORE[3])
    outline(cv); return cv

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    os.makedirs(out, exist_ok=True)
    for n, f in (('mite_tick', mite_tick), ('mite_dart', mite_dart), ('leech_maw', leech_maw), ('leech_hook', leech_hook),
                 ('lam_serpent_head', lam_serpent_head), ('lam_serpent_seg', lam_serpent_seg),
                 ('lam_serpent_seg2', lambda: lam_serpent_seg(1)), ('lam_centi_head', lam_centi_head),
                 ('lam_centi_seg', lam_centi_seg), ('lam_centi_seg2', lambda: lam_centi_seg(1))):
        save(f(), os.path.join(out, n + '.png'))
    print('ok')
