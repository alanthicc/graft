# Dec 3 (Pat): "do a repaint pass on the ships. Make sure they are all matching the underlying jet", then, seeing it:
# "I like the gunmetal color, can we make the jet that color instead?". The gunmetal is the steel Gemini painted the
# Gull in: gunmetal.json holds its tint (how far red, green and blue sit from grey) at each brightness, measured once
# from the Gull's plates as Gemini painted them. Every steel pixel of the jet and of each ship's armour keeps its own
# brightness and takes that tint, so the jet and all three ships are the one gunmetal. Saturated pixels are trim and
# lights (the jet's red and copper, the Lancer's and Halo's cyan, the Gull's gold) and stay as painted, so each ship
# keeps its own trim.
# finish(pre, kind_of) runs at the end of each ship's generator (vl.py, gull.py, halo.py): it repaints the plates just
# written and remakes their mutated (lpm) and Rival (lpr) copies. jet() repaints the jet's sprites (st_ship, its
# stage looks and their roll frames); run this file to do that: python3 tools/art/fx/lancer/jetpaint.py
import os, sys, glob, json
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', '..', '..', 'art', 'pixel')
_T = np.array(json.load(open(os.path.join(HERE, 'gunmetal.json'))))
# Gunmetal's brightest steel sits well below the jet's silver faces: brightness above KNEE is pulled in by SLOPE.
# (Not exactly idempotent above the knee, so generators repaint from fresh plates and the jet from git: see jet().)
KNEE, SLOPE = 110, 0.55
TINT = np.stack([np.interp(np.arange(256), _T[:, 0], _T[:, c]) for c in (1, 2, 3)], 1)   # brightness -> rgb offset

def accent(p):
    """trim and lights: clearly coloured and not too dark"""
    p = p.astype(np.float64); mx = p.max(-1); mn = p.min(-1)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    return ((sat > 0.5) & (mx > 60)) | ((g - r > 55) & (b - r > 55)) | ((r - np.maximum(g, b)) > 45)

def repaint(a):
    o = a.copy(); mask = (o[..., 3] > 0) & ~accent(o[..., :3])
    Lf = o[..., :3].astype(np.float64).mean(-1)
    Lf = np.where(Lf > KNEE, KNEE + (Lf - KNEE) * SLOPE, Lf)   # bright silver faces come down to gunmetal's highlights
    L = np.clip(np.round(Lf), 0, 255).astype(int)
    o[mask, :3] = np.clip(Lf[mask][:, None] + TINT[L[mask]], 0, 255).round().astype(np.uint8)
    return o

def finish(pre, kind_of):
    sys.path.insert(0, os.path.dirname(HERE))
    from mutate_plates import mutate
    from rival import recolor
    files = sorted(f for f in glob.glob(os.path.join(OUT, pre + '_lp*_*.png')) if '_lpm' not in f and '_lpr' not in f)
    for f in files:
        out = repaint(np.array(Image.open(f).convert('RGBA')))
        Image.fromarray(out, 'RGBA').save(f)
        b = os.path.basename(f)[:-4]; lv, i = b[len(pre) + 3:].split('_'); lv, i = int(lv), int(i)
        mutate(Image.fromarray(out, 'RGBA'), kind_of(i)).save(os.path.join(OUT, '%s_lpm%d_%d.png' % (pre, lv, i)))
        if lv == 0: recolor(Image.fromarray(out, 'RGBA')).save(os.path.join(OUT, '%s_lpr_%d.png' % (pre, i)))
    print('repainted', len(files), pre, 'plates in gunmetal')

def jet():
    files = [f for f in glob.glob(os.path.join(OUT, 'st_ship*.png')) if not f.endswith('_glow.png')]
    for f in files: Image.fromarray(repaint(np.array(Image.open(f).convert('RGBA'))), 'RGBA').save(f)
    print('repainted', len(files), 'jet sprites in gunmetal')

if __name__ == '__main__': jet()
