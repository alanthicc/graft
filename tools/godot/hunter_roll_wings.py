#!/usr/bin/env python3
# Pat note94: the victory corkscrew's back-half roll frames (hr_*105..180) lost the feathered wing tips (the Blender
# feather cards render one-sided, so from below they vanish). Rebuild them: a roll of a degrees seen from below has
# the silhouette of roll 180-a seen from above, mirrored on the long axis. Fill only the empty pixels of each back
# frame with that mirrored front frame, a little darker and cooler (the underside), so the back frame's own body
# detail stays. Originals are kept in tools/godot/src/hunter_roll_orig so a rerun starts from them.
import os, shutil
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ART = os.path.join(ROOT, 'godot', 'art')
ORIG = os.path.join(ROOT, 'tools', 'godot', 'src', 'hunter_roll_orig')
os.makedirs(ORIG, exist_ok=True)
def front(b):
    return 'hb0_p0' if b == 0 else 'hr_%s%d' % ('m' if b < 0 else 'p', abs(b))
for s in (1, -1):
    for a in range(105, 181, 15):
        if a == 180 and s < 0: continue
        nm = 'hr_%s%d' % ('m' if s < 0 else 'p', a)
        o = os.path.join(ORIG, nm + '.png')
        if not os.path.exists(o): shutil.copy(os.path.join(ART, nm + '.png'), o)
        back = np.asarray(Image.open(o).convert('RGBA')).astype(np.float32)
        f = np.asarray(Image.open(os.path.join(ART, front(s * (180 - a)) + '.png')).convert('RGBA')).astype(np.float32)[:, ::-1]
        fill = (back[..., 3] < 128) & (f[..., 3] > 0)
        under = f.copy()
        under[..., 0] *= 0.66; under[..., 1] *= 0.66; under[..., 2] *= 0.68
        out = back.copy()
        out[fill] = under[fill]
        Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(os.path.join(ART, nm + '.png'))
        print(nm, 'filled', int(fill.sum()))
