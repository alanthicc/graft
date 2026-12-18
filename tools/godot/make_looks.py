"""Classic and New Arcade (Neo) versions of every High Orbit sprite, for the F2 look switch (Pat, Dec 18).

The same treatment Codex's Foundry gives Kagura (laboratory/foundry/import_enemy.py convert), widened to all sprites:
  neo      each body pixel snaps to the nearest shared colour step (tools/art/onramps.FAM, OKLab, lightness x1.3)
  classic  the sprite is shrunk to half size, snapped to every other step, and drawn back at 2x (chunky pixels)
  modern   the art as it is (no files written)
Glow pixels (pink/red, amber, bright cyan and the pickup golds) are kept as they are, so lights, eyes, the heart and
reserved colours never change. Bullets, explosions and the painted background are left out: bullets stay the
cleanest, brightest thing on screen, and the background stays a darker painting.
usage: python3 tools/godot/make_looks.py   (writes godot/art/look/{neo,classic}/<key>.png and godot/art/rig/look/...)
"""
import os, sys, re
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
from onramps import FAM, GOLD, oklab

ART = os.path.join(ROOT, 'godot', 'art')
SKIP = re.compile(r'^(pb_|xp_|bio_deb|bio_far|bio_pl_|bio_sat|bio_tz|bio_planet)')
FOUNDRY = re.compile(r'^(bio_lc_charge|bio_mg2_core)')   # a white mask tinted in game, not a sprite

def reserved(rgb):
    r, g, b = rgb.astype(float).T
    return ((r >= 155) & (r - g >= 40) & (r >= b)) | ((g >= 155) & (b >= 155) & (r + 30 < g))

def palette(stride):
    cols = np.array([c for v in FAM.values() for c in v[::stride]], dtype=np.uint8)
    d = np.linalg.norm(oklab(cols.astype(float))[:, None] - GOLD, axis=2)
    return cols[(d.min(1) >= .07) & ~reserved(cols)]

PAL = {1: palette(1), 2: palette(2)}
LAB = {k: oklab(v.astype(float)) for k, v in PAL.items()}

def snap(a, stride):
    rgb = a[:, :, :3]
    vis = a[:, :, 3] > 0
    cols = rgb[vis].copy()
    for s in range(0, len(cols), 8192):
        ch = cols[s:s + 8192]
        x = oklab(ch.astype(float))
        keep = reserved(ch) | (np.linalg.norm(x[:, None] - GOLD, axis=2).min(1) < .07)
        m = ~keep
        if m.any():
            d = (x[m, None] - LAB[stride]) * [1.3, 1, 1]
            ch[m] = PAL[stride][np.square(d).sum(2).argmin(1)]
        cols[s:s + 8192] = ch
    rgb[vis] = cols
    return a

def neo(im):
    return Image.fromarray(snap(np.array(im, dtype=np.uint8), 1))

def classic(im):
    w, h = im.size
    hw, hh = max(1, (w + 1) // 2), max(1, (h + 1) // 2)
    small = np.array(im.resize((hw, hh), Image.LANCZOS), dtype=np.uint8)
    small[:, :, 3] = np.where(small[:, :, 3] >= 128, 255, 0)
    small = snap(small, 2)
    return Image.fromarray(small).resize((hw * 2, hh * 2), Image.NEAREST).crop((0, 0, w, h))

def run(src_dir, out_root, keys):
    n = 0
    for k in keys:
        im = Image.open(os.path.join(src_dir, k + '.png')).convert('RGBA')
        for name, fn in (('neo', neo), ('classic', classic)):
            d = os.path.join(out_root, name)
            os.makedirs(d, exist_ok=True)
            fn(im).save(os.path.join(d, k + '.png'), optimize=True)
        n += 1
    return n

if __name__ == '__main__':
    keys = sorted(f[:-4] for f in os.listdir(ART) if f.endswith('.png') and not SKIP.match(f) and not FOUNDRY.match(f))
    print('sprites', run(ART, os.path.join(ART, 'look'), keys))
    rig = os.path.join(ART, 'rig')
    print('rig', run(rig, os.path.join(rig, 'look'), [f[:-4] for f in os.listdir(rig) if f.endswith('.png')]))
