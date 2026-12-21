#!/usr/bin/env python3
"""Gunship v02 native-resolution art into production (Pat, Dec 21: "the gunship doesnt need redesign, its just blurry
at its enlarged size and needs fixing"; #17 ChatGPT 7920194413, Codex 7921279798).

The 1.5x Gunship came from 144x200 cells resampled to 216x300 (tools/godot/gunship_scale.py). Codex ran ChatGPT's
laboratory/foundry/gunship_native.py on the private registered master (lab commit 87b31b0f) and got the same Modern
sheets cut straight at 216x300 from the 1152x1600 compositions: same design, rig, anchors, muzzles and damage states.
This copies them from tools/godot/src/gunship-v02-native, gives sprites the game's hard alpha (the core stays a soft
mask), applies Pat's enemy recolor once, then rebuilds the Classic and Neo looks and the lit-hull normal maps from
the fresh colour. No resize anywhere. Runs once; run gunship_scale.py never again on these.
  python3 tools/godot/gunship_native_prod.py
"""
import json, os, shutil, subprocess, sys
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'godot', 'src', 'gunship-v02-native')
ART = os.path.join(ROOT, 'godot', 'art')
SHEETS = ['rear', 'armor', 'turrets', 'cloth_left', 'cloth_right', 'falls']
CELL = (216, 300)

def main():
    man_p = os.path.join(ART, 'manifest.json'); man = json.load(open(man_p))
    outs = []
    for k in SHEETS + ['core']:
        dst = os.path.join(ART, 'bio_mg2_%s.png' % k)
        im = np.asarray(Image.open(os.path.join(SRC, k + '.png')).convert('RGBA')).copy()
        old = Image.open(dst).size
        assert (im.shape[1], im.shape[0]) == old, (k, im.shape, old)   # the 216x300 sheet contract holds
        if k != 'core':
            im[..., 3] = np.where(im[..., 3] > 127, 255, 0)            # hard alpha, as every game sprite
            im[im[..., 3] == 0, :3] = 0
        Image.fromarray(im, 'RGBA').save(dst)
        man['bio_mg2_' + k] = {'h': float(im.shape[0]), 'px': 0.0, 'py': 0.0, 'w': float(im.shape[1])}
        if k != 'core': outs.append(dst)
    json.dump(man, open(man_p, 'w'), sort_keys=True, separators=(',', ':'))
    tools = os.path.join(ROOT, 'tools', 'godot')
    subprocess.run([sys.executable, os.path.join(tools, 'enemy_recolor.py'), 'other'] + outs, check=True)
    subprocess.run([sys.executable, os.path.join(tools, 'make_looks.py')], check=True)
    for k in SHEETS:
        subprocess.run([sys.executable, os.path.join(tools, 'normal_maps.py'), os.path.join(ART, 'bio_mg2_%s.png' % k),
                        os.path.join(ART, 'n', 'bio_mg2_%s.png' % k), '--cell', str(CELL[0]), str(CELL[1])], check=True)
    print('gunship native: %d sheets + core, looks and normals rebuilt' % len(outs))

if __name__ == '__main__': main()
