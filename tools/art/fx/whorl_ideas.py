# GRAFT v51: three concepts for the enemy that replaces the Nautilus (Pat: "It looks odd when it spins. I'd like to see
# something with that spinning in mind"). Each is built around the spin: the turning part has rotational symmetry and
# a clear handedness, so a turn reads as a turn, and it is drawn again for every frame of one symmetry period so the
# light stays fixed top left while it turns (the way the bloom is drawn). The eye in the middle never turns; it is its
# own sprite and keeps watching the player.
#   python3 tools/art/fx/whorl_ideas.py OUTDIR
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from possessed import (Canvas, poly_fn, plate, line, dot, disc, mass, eye, outline, grow, shrink, lump, save,
                       OL, STEEL, DARK, FLESH, CORE, AMBER, BONE, hx)

def P(cv, pts): return cv.cover(poly_fn(pts))
def pol(r, a): return (math.cos(a) * r, math.sin(a) * r)

# ---------- A. the Samara: four swept wings of membrane on bone ribs, a whirligig seed that went wrong ----------
SAM_N = 4
def samara(phi=0.0, part='all'):
    cv = Canvas(64, 64)
    if part in ('all', 'ring'):
        for k in range(SAM_N):
            a0 = phi + k * 2 * math.pi / SAM_N
            def at(r, off):   # centreline swept back, offset across the wing (+ ahead, - behind)
                u = (r - 7) / 20; a = a0 - 0.62 * u ** 1.25
                return (math.cos(a) * r - math.sin(a) * off, math.sin(a) * r + math.cos(a) * off)
            rs = np.linspace(7, 27, 14)
            wid = [13 * math.sin(min(1, (r - 6) / 15) * math.pi / 2) * (1 - 0.65 * max(0, (r - 19) / 8)) for r in rs]
            lead = [at(r, w * 0.22) for r, w in zip(rs, wid)]; trail = [at(r, -w * 0.78) for r, w in zip(rs, wid)]
            mem = P(cv, lead + trail[::-1])
            lump(cv, mem, ramp=FLESH, spec=False)
            # veins fan from the root back across the membrane
            for j in range(4):
                f = (j + 1) / 5; pts = [at(r, -w * 0.78 * f * min(1, (r - 7) / 9)) for r, w in zip(rs[:-2], wid[:-2])]
                line(cv, pts, FLESH[4] if j % 2 else FLESH[3], 1, shrink(mem))
            cv.put(mem & ~shrink(mem), FLESH[1])
            # the bone rib along the leading edge, thick at the root
            rib = line(cv, lead, None, 2) | line(cv, lead[:6], None, 3)
            cv.put(rib, BONE[2]); cv.put(rib & ~grow(rib & ~shrink(rib)) | (rib & (cv.y < np.median(cv.y[rib]) + 0)), BONE[3])
            line(cv, lead[1:-1], BONE[4], 1)
            tx, ty = at(27.5, 0); cv.put(disc(cv, tx, ty, 2.2), CORE[2]); cv.put(disc(cv, tx - 0.4, ty - 0.4, 1.2), CORE[3]); dot(cv, tx - 0.8, ty - 0.8, CORE[5])
        # the hub: a steel collar bolted to the wing roots
        hub = disc(cv, 0, 0, 10) & ~disc(cv, 0, 0, 6.5)
        plate(cv, hub, base=3, panel=False)
        for k in range(SAM_N):
            x, y = pol(8.2, phi + k * 2 * math.pi / SAM_N + 0.2); dot(cv, x, y, AMBER)
            x, y = pol(8.2, phi + (k + 0.5) * 2 * math.pi / SAM_N); dot(cv, x, y, STEEL[1])
        cv.put(disc(cv, 0, 0, 6.5), DARK)
    if part in ('all', 'core'): core(cv, 6.3)
    outline(cv); return cv

def core(cv, r):
    """the part that never turns: a knot of graft flesh round one big eye"""
    mass(cv, [(0, 0, r), (-r * 0.55, r * 0.35, r * 0.5), (r * 0.55, r * 0.35, r * 0.5), (0, -r * 0.5, r * 0.45)])
    eye(cv, 0, 0.3, r * 0.62, slit=True)

# ---------- B. the Sawmaw: a mouth turned inside out, a ring of hooked steel claws on a gum of flesh ----------
SAW_N = 8
def sawmaw(phi=0.0, part='all', hand=1):
    """hand: 1 hooks the claws for a clockwise turn, -1 for anticlockwise (drawn again, so the light stays top left)"""
    cv = Canvas(64, 64)
    if part in ('all', 'ring'):
        # the claws first so the gum overlaps their roots: each hooks forward the way it turns
        for k in range(SAW_N):
            a = phi + k * 2 * math.pi / SAW_N
            back = [pol(14, a - hand * 0.30), pol(19, a - hand * 0.22), pol(24, a - hand * 0.02), pol(27.5, a + hand * 0.20)]
            front = [pol(26.5, a + hand * 0.26), pol(22, a + hand * 0.20), pol(17, a + hand * 0.20), pol(14, a + hand * 0.24)]
            cl = P(cv, back + front)
            plate(cv, cl, base=3 if k % 2 else 2, panel=False)
            line(cv, [pol(16, a - hand * 0.04), pol(23, a + hand * 0.05)], STEEL[1], 1, shrink(cl))
            x, y = pol(26.6, a + hand * 0.2); dot(cv, x, y, STEEL[5])
        # the gum: a lumpy ring of flesh, one bulb between each pair of claws and one over each root
        # (darker than the usual flesh and in fat overlapping lobes, so at game size it reads as meat, not as a ring of shots)
        bulbs = []
        for k in range(SAW_N * 2):
            a = phi + k * math.pi / SAW_N + hand * 0.05; bulbs.append((*pol(15.0 + (0.6 if k % 2 else 0), a), 3.9 if k % 2 else 4.6))
        GUM = [FLESH[0], FLESH[0], FLESH[1], FLESH[2], FLESH[3], FLESH[4]]
        g = mass(cv, bulbs, ramp=GUM)
        for k in range(SAW_N):
            x, y = pol(16.8, phi + (k + 0.5) * 2 * math.pi / SAW_N + hand * 0.05); cv.put(disc(cv, x, y, 1.1), CORE[3]); dot(cv, x - 0.3, y - 0.3, CORE[4])
        # the inner collar: steel, notched, an amber bead on every other notch
        col = disc(cv, 0, 0, 11.6) & ~disc(cv, 0, 0, 7.6)
        plate(cv, col, base=2, panel=False)
        for k in range(SAW_N):
            a = phi + k * 2 * math.pi / SAW_N
            line(cv, [pol(8, a), pol(11.4, a)], OL, 1, col)
            if k % 2 == 0: x, y = pol(9.7, a + hand * 0.38); dot(cv, x, y, AMBER)
        cv.put(disc(cv, 0, 0, 7.6), DARK)
    if part in ('all', 'core'):
        core(cv, 7.0)
        for k in range(10):
            a = k * math.pi / 5 + 0.3; x, y = pol(6.6, a); t = P(cv, [pol(7.4, a - hand * 0.22), pol(7.4, a + hand * 0.22), pol(5.2, a)]); cv.put(t, BONE[3]); dot(cv, x, y, BONE[4])
    outline(cv); return cv

# ---------- C. the Brittle: six armoured arms that curl like a brittle star, each ending in a lit sucker ----------
BRI_N = 6
def brittle(phi=0.0, part='all'):
    cv = Canvas(64, 64)
    if part in ('all', 'ring'):
        arms = []
        for k in range(BRI_N):
            a0 = phi + k * 2 * math.pi / BRI_N
            pts = []
            for i in range(13):
                u = i / 12; r = 8 + 19 * u; a = a0 - 1.05 * u ** 1.7
                pts.append((math.cos(a) * r, math.sin(a) * r, 4.4 - 2.6 * u, a))
            arms.append(pts)
        # webbing of flesh between the arm roots
        web = []
        for k in range(BRI_N):
            a = phi + (k + 0.5) * 2 * math.pi / BRI_N - 0.25; web.append((*pol(8.5, a), 3.6)); web.append((*pol(11.2, a - 0.2), 2.4))
        mass(cv, web)
        for pts in arms:
            # each arm is one tapered plated stroke, ringed into segments, with a few hooked spines on its outer side
            L = [(x - math.sin(a) * r, y + math.cos(a) * r) for x, y, r, a in pts]
            R = [(x + math.sin(a) * r, y - math.cos(a) * r) for x, y, r, a in pts]
            arm = P(cv, L + R[::-1]) | disc(cv, pts[0][0], pts[0][1], pts[0][2])
            plate(cv, arm, base=2, panel=False)
            inner = shrink(arm)
            for i in range(2, 12, 2):
                x, y, r, a = pts[i]
                line(cv, [(x - math.sin(a) * (r + 0.5), y + math.cos(a) * (r + 0.5)), (x + math.sin(a) * (r + 0.5), y - math.cos(a) * (r + 0.5))], STEEL[1], 1, inner)
            # a row of lit suckers down the inner, concave side
            for i in range(3, 12, 2):
                x, y, r, a = pts[i]; dot(cv, x - math.sin(a) * r * 0.45, y + math.cos(a) * r * 0.45, FLESH[4])
            x, y, r, a = pts[-1]; tx, ty = x + math.cos(a - 1.2) * 1.5, y + math.sin(a - 1.2) * 1.5
            cv.put(disc(cv, tx, ty, 2.0), CORE[2]); cv.put(disc(cv, tx - 0.3, ty - 0.3, 1.1), CORE[3]); dot(cv, tx - 0.7, ty - 0.7, CORE[5])
        # the central plate: a six-sided collar
        hexo = P(cv, [pol(9.6, phi + (k + 0.5) * math.pi / 3) for k in range(6)]) & ~disc(cv, 0, 0, 6.6)
        plate(cv, hexo, base=3, panel=False)
        for k in range(BRI_N):
            x, y = pol(8.1, phi + k * math.pi / 3); dot(cv, x, y, AMBER if k % 2 else STEEL[5])
        cv.put(disc(cv, 0, 0, 6.6), DARK)
    if part in ('all', 'core'): core(cv, 6.4)
    outline(cv); return cv

CONCEPTS = {'samara': (samara, SAM_N), 'sawmaw': (sawmaw, SAW_N), 'brittle': (brittle, BRI_N)}

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    os.makedirs(out, exist_ok=True)
    for name, (fn, n) in CONCEPTS.items():
        save(fn(0.0), os.path.join(out, f'idea_{name}.png'))
    print('ok')

# v51 (Pat's pick): the Sawmaw replaces the Nautilus. SAW_F frames cover one claw period (45 degrees) for each hand.
SAW_F = 10
def jobs(E):
    for h, tag in ((1, 'r'), (-1, 'l')):
        for i in range(SAW_F):
            yield f'st_saw_{tag}{i}', (lambda i=i, h=h: sawmaw(i * 2 * math.pi / SAW_N / SAW_F, part='ring', hand=h)), E, {}
    yield 'st_saw_core', lambda: sawmaw(part='core'), E, {}
