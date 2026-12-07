# Stage 3, the sun catchers (Dec 7): bring Stage 3's own enemies into the Heliostat's family.
# 1. The lens and the Loom's core: their blue eye turns to a sun eye on the shared fire ramp (its gold ring went to copper with copper.py).
# 2. The weaver: the insect is replaced by one of the Heliostat's own mirror dishes (st_hs_sat), so a weaver pair is
#    two of the queen's dishes spinning their thread. Same art px, no free rotation.
# Run once on the finished sprites; it is a no-op on sprites already done.
#   python3 tools/art/sun3.py
import glob, os, shutil, sys, json
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
PIX = os.path.join(HERE, '..', '..', 'art', 'pixel')
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.uint8)
EYE = {'#0a1830': '#4e1514', '#1c3a66': '#7a1e18', '#6fa0e0': '#e04a16', '#b4d4ff': '#ff8c26', '#f0f8ff': '#fff6dc'}

def lens():
    n = 0
    files = [(f, 13.5) for f in sorted(glob.glob(os.path.join(PIX, 'st_lens*.png')))] + [(os.path.join(PIX, 'st_loom_core.png'), 24.5)]
    for f, rad in files:   # the Loom's core is a big lens, with the same eye
        if '_st' in os.path.basename(f) or f.endswith('_glow.png'): continue
        a = np.asarray(Image.open(f).convert('RGBA')).copy(); h, w = a.shape[:2]
        yy, xx = np.mgrid[:h, :w]; near = np.hypot(yy + .5 - h / 2, xx + .5 - w / 2) <= rad
        hit = False
        for s, t in EYE.items():
            m = near & (a[..., 3] > 0) & np.all(a[..., :3] == hx(s), -1)
            if m.any(): a[m, :3] = hx(t); hit = True
        if hit: Image.fromarray(a, 'RGBA').save(f, optimize=True); n += 1
    print('lens eyes', n)

def weaver():
    man_p = os.path.join(PIX, 'manifest.json'); man = json.load(open(man_p))
    for s, t in (('st_hs_sat', 'st_weaver'), ('st_hs_sat_glow', 'st_weaver_glow')):
        shutil.copyfile(os.path.join(PIX, s + '.png'), os.path.join(PIX, t + '.png'))
        w, h = Image.open(os.path.join(PIX, t + '.png')).size
        man[t] = {'w': w / 2.6, 'h': h / 2.6, 'px': 0.0, 'py': 0.0}   # enemy scale: 1 art px = 1 unit at ENEMY_S
    json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
    print('weaver = heliostat dish', man.get('st_weaver'))

if __name__ == '__main__':
    lens(); weaver()
