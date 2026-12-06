# The Spire, the fifth ship (SHIP 4), from Pat's Gemini pictures (Dec 4): the layered shell
# (art/gen/ship_spire2_shell_gemini.jpg), the slim dark jet under it (ship_spire2_jet2_gemini.png) and the five
# drones the shell's plates turn into (ship_spire2_drones_gemini.png). Pat approved the preview built from the same
# code (tools/art/spire/gemini: native.py reads Gemini's pixel grid back to one cell a pixel, clean.py keys it and
# shrinks it, seg.py cuts the shell into its plates along the ink lines, drones.py turns the drones to fire up and
# paints them in the shell's steel).
# The shell has five plates a side: nose, shoulder, flank, wing, tail. The game grows 3, 6 and 9 slots a side on its
# three rings, so each plate is cut into pieces from the core outward: ring 0 the nose (3), ring 1 the shoulder (3)
# and tail (3), ring 2 the flank (4) and wing (5). In Focus a plate whose pieces are all on flies off as its drone.
# Writes art/pixel/sp_ship, sp_lp{lv}_{p}, sp_lpm{lv}_{p}, sp_lpr_{p}, sp_dr_{name} with manifest entries, and
# src/game/06c6-spire-plates.js. Run from the repo root: python3 tools/art/spire/gemini/spire.py
import os, sys, json, math, tempfile, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', '..', 'fx')); sys.path.insert(0, os.path.join(HERE, '..', '..', 'fx', 'lancer'))
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..')); OUT = os.path.join(ROOT, 'art', 'pixel'); GEN = os.path.join(ROOT, 'art', 'gen')
NS = 2.0           # the size Pat saw in the preview beside the Lancer and Gull: parts.py and drones.py draw at NS
                   # sprite px a unit, and SLOT is in those px
S = 1.15           # sprite px per game unit (Dec 6, art rule 1): one sprite px to 2 screen px at SHIP_S 1.15, like
                   # every ship and enemy. The whole shell is shrunk at once from its native picture, keeping its ink
                   # and lit trim, and each pixel goes to the plate the cut gave the native pixel under it.
JK = 0.66          # Dec 4, Pat: every jet in one scale and smaller than its shell, so the jet is drawn at about the
                   # Lancer's jet height (0.66 of the size it first came in at); the shell keeps its size
LV = 6             # fold levels: the Spire's plates don't fold, so every level is the same
CUT = {'nose': 3, 'shoulder': 3, 'tail': 3, 'flank': 4, 'wing': 5}
# per side, slot j of each ring -> (plate, piece)
RING = [[('nose', k) for k in range(3)],
        [('shoulder', k) for k in range(3)] + [('tail', k) for k in range(3)],
        [('flank', k) for k in range(4)] + [('wing', k) for k in range(5)]]
NAMES = ['nose', 'shoulder', 'flank', 'wing', 'tail']
# where each drone flies to in Focus: a V ahead of the jet's nose (sprite px from the core, right side)
# Dec 4, Pat: spread a third wider than first built
SLOT = {'nose': (6.67, -112), 'shoulder': (33.33, -103), 'flank': (58.67, -95), 'wing': (84, -88), 'tail': (109.33, -81)}

def pieces(img, ox, oy, n):
    """the plate cut into n pieces from the core outward, across the line from the core to the plate's middle"""
    ys, xs = np.nonzero(img[..., 3] > 0); X = xs + ox + 0.5; Y = ys + oy + 0.5
    mx, my = X.mean(), Y.mean(); L = math.hypot(mx, my) or 1; d = (mx / L, my / L)
    t = X * d[0] + Y * d[1]; order = np.argsort(t, kind='stable'); out = []
    for k in range(n):
        sel = order[len(order) * k // n: len(order) * (k + 1) // n]
        m = np.zeros(img.shape[:2], bool); m[ys[sel], xs[sel]] = True
        a = img.copy(); a[~m] = 0
        yy, xx = np.nonzero(m); y0, y1, x0, x1 = yy.min(), yy.max(), xx.min(), xx.max()
        sub = a[y0:y1 + 1, x0:x1 + 1]
        cx = ox + (x0 + x1 + 1) / 2; cy = oy + (y0 + y1 + 1) / 2
        # its root: the piece's pixel nearest the core (thorn shards hang from it)
        j = np.argmin(np.hypot(xx + ox + 0.5, yy + oy + 0.5)); rx, ry = xx[j] + ox + 0.5, yy[j] + oy + 0.5
        cxm, cym = (xx + ox + 0.5).mean(), (yy + oy + 0.5).mean()
        out.append(dict(img=sub, c=(cx, cy), m=(cxm, cym), r=(rx, ry), n=int(m.sum())))
    return out

def main():
    work = tempfile.mkdtemp(); cwd = os.getcwd(); os.chdir(work)
    try:
        from native import native
        from clean import clean, shrink
        o, _ = native(os.path.join(GEN, 'ship_spire2_shell_gemini.jpg')); Image.fromarray(o).save('shell_nat.png')
        Image.fromarray(clean(o)).save('shell_clean.png')
        j, _ = native(os.path.join(GEN, 'ship_spire2_jet2_gemini.png')); Image.fromarray(j).save('jet2_nat.png')
        shutil.copy(os.path.join(GEN, 'ship_spire2_drones_gemini.png'), 'drones_g.png')
        from parts import parts, K
        from drones import drones
        from seg import segment, CX, CY
        sys.path.insert(0, os.path.join(HERE, '..', '..', 'pike')); from crisp import crisp, thin_ink
        from scipy import ndimage as nd
        P = parts(); D = drones(); KS = K * S / NS   # native px to sprite px
        D = {nm: crisp(d, S / NS, 0.3, 26, glow=True) for nm, d in D.items()}
        nat = np.array(Image.open('shell_nat.png')); g = segment(nat); cl = np.array(Image.open('shell_clean.png'))
        names = [nm + sd for nm in NAMES for sd in 'RL']; lab = np.full(g.shape, -1)
        for i, nm in enumerate(names): lab[g == nm] = i
        _, (iy, ix) = nd.distance_transform_edt(lab < 0, return_indices=True); near = lab[iy, ix]
        # the core and anything outside the plates is not shell: the jet's core shows there
        keep = np.isin(g, names) | ((g != 'core') & (cl[..., 3] > 0) & (np.hypot(*np.mgrid[0:g.shape[0], 0:g.shape[1]][::-1] - np.array([CX, CY])[:, None, None]) > 17))
        cl = cl.copy(); cl[~keep] = 0
        sm = thin_ink(crisp(cl, KS, 0.33, 26, glow=True)); h, w = sm.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]   # ink share: see pike.py INK_T
        sy = np.clip(((yy + 0.5) / KS).astype(int), 0, g.shape[0] - 1); sx = np.clip(((xx + 0.5) / KS).astype(int), 0, g.shape[1] - 1)
        l2 = near[sy, sx]; l2[sm[..., 3] == 0] = -1
        for i, nm in enumerate(names):
            mk = l2 == i; ys, xs = np.nonzero(mk); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
            sub = sm[y0:y1 + 1, x0:x1 + 1].copy(); sub[~mk[y0:y1 + 1, x0:x1 + 1]] = 0
            P[nm] = dict(img=sub, ox=x0 - CX * KS, oy=y0 - CY * KS)
        # the jet: its drawn exhaust cut (the game draws its own flames), its core on the ship's centre
        jt = np.array(Image.open('jet2_nat.png')); jt[167:] = 0; jt = crisp(clean(jt, flames=False), KS * JK, 0.3, 26, glow=True)
        JCX, JCY = 56.8 * KS * JK, 97.0 * KS * JK
    finally:
        os.chdir(cwd); shutil.rmtree(work, ignore_errors=True)
    from mutate_plates import mutate, kind_of
    from rival import recolor
    man = json.load(open(os.path.join(OUT, 'manifest.json')))
    for k in [k for k in man if k.startswith('sp_')]: del man[k]
    def save(nm, a, cx, cy):
        Image.fromarray(a, 'RGBA').save(os.path.join(OUT, nm + '.png'))
        man[nm] = {'w': a.shape[1] / S, 'h': a.shape[0] / S, 'px': round(-cx / S, 3), 'py': round(-cy / S, 3)}
    h, w = jt.shape[:2]
    save('sp_ship', jt, w / 2 - JCX, h / 2 - JCY)
    for nm in NAMES: save('sp_dr_' + nm, D[nm], 0, 0)
    cut = {}
    for nm in NAMES:
        for sd in 'RL':
            p = P[nm + sd]; cut[nm + sd] = pieces(p['img'], p['ox'], p['oy'], CUT[nm])
    row = [None] * 36; plate = [None] * 36
    base = [0, 6, 18]
    for ri in range(3):
        for jj, (nm, k) in enumerate(RING[ri]):
            for side, sd in ((0, 'R'), (1, 'L')):
                i = base[ri] + 2 * jj + side; pc = cut[nm + sd][k]
                for lv in range(LV): save('sp_lp%d_%d' % (lv, i), pc['img'], *pc['c'])
                im = Image.fromarray(pc['img'], 'RGBA')
                mm = mutate(im, kind_of(i))
                for lv in range(LV):
                    mm.save(os.path.join(OUT, 'sp_lpm%d_%d.png' % (lv, i))); man['sp_lpm%d_%d' % (lv, i)] = dict(man['sp_lp0_%d' % i])
                recolor(im).save(os.path.join(OUT, 'sp_lpr_%d.png' % i)); man['sp_lpr_%d' % i] = dict(man['sp_lp0_%d' % i])
                g = lambda x, y: [round(x / S, 2), round(y / S, 2)]
                rad = max(1.0, math.sqrt(min(pc['n'] / S / S, 260) / math.pi))
                row[i] = g(*pc['m']) + [None, None] + g(*pc['r']) + [round(rad, 2)]
                plate[i] = NAMES.index(nm) * 2 + side
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    # each plate's own centre (units), for where its drone lifts off from
    pc = []
    for nm in NAMES:
        for sd in 'RL':
            ys, xs = np.nonzero(P[nm + sd]['img'][..., 3] > 0)
            pc.append([round((xs.mean() + P[nm + sd]['ox']) / S, 2), round((ys.mean() + P[nm + sd]['oy']) / S, 2)])
    slots = [[round(SLOT[nm][0] * (1 if sd == 'R' else -1) / NS, 2), round(SLOT[nm][1] / NS, 2)] for nm in NAMES for sd in 'RL']
    js = ('// ---------- the Spire armour: plate data (generated by tools/art/spire/gemini/spire.py; do not edit) ----------\n'
          '// LP_S[level][plate] = [centre x, y, bead x, y, root x, y, radius], laid out like LP (06c-lancer-plates.js).\n'
          '// SP_PLATE[slot plate] = which of the ten shell plates it is a piece of (name * 2 + side, names nose, shoulder,\n'
          '// flank, wing, tail; side 0 right, 1 left); SP_PC: each shell plate\'s centre; SP_SLOT: where its drone flies.\n'
          'const LP_S = %s;\nconst SP_PLATE = %s;\nconst SP_PC = %s;\nconst SP_SLOT = %s;\nconst SP_NAMES = %s;\n'
          % (json.dumps([row] * LV, separators=(',', ':')), json.dumps(plate), json.dumps(pc, separators=(',', ':')),
             json.dumps(slots, separators=(',', ':')), json.dumps(NAMES)))
    open(os.path.join(ROOT, 'src', 'game', '06c6-spire-plates.js'), 'w').write(js)
    print('spire: jet, 5 drones,', 36 * LV, 'plates')

if __name__ == '__main__': main()
