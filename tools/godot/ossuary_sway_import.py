"""Ossuary sway parts (director item 2, #17 7933469919): Codex's accessory-free hulls and loose hair, cloth and charms
(lab e55322e4, laboratory/foundry/ossuary-restart-v01/runtime/parts) brought in for startOssuaryMid.gd's sway.
Same recolor as the hulls already in the game, run once here, then checked: the bare hull with every part in its rest
place must equal the production hull pixel for pixel, or nothing is written.
usage: python3 tools/godot/ossuary_sway_import.py <runtime dir>      then: normal_maps.py on bio_sw_dmg, make_looks.py"""
import json, os, shutil, subprocess, sys, tempfile
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.join(HERE, '..', '..', 'godot', 'art')
RT = sys.argv[1]
HULL = {'hull_intact_bare': ('bio_sw_b4', 'bio_b4'), 'hull_p3_damaged_bare': ('bio_sw_osd_B', 'bio_osd_B'), 'hull_p3_bare': ('bio_sw_os_B', 'bio_os_B')}
PARTS = ['cloth_left', 'cloth_right', 'trinket_left', 'trinket_right', 'hair_left', 'hair_right']     # draw order, back to front
L = lambda p: np.asarray(Image.open(p).convert('RGBA'))
F = json.load(open(os.path.join(RT, 'rig.json')))['registration']['faceAnchorsHullPx']
tmp = tempfile.mkdtemp(); fs = {}
for k in list(HULL) + PARTS:
    fs[k] = os.path.join(tmp, k + '.png'); shutil.copy2(os.path.join(RT, 'parts', k + '.png'), fs[k])
cmd = [sys.executable, os.path.join(HERE, 'enemy_recolor.py'), 'other'] + list(fs.values())
for s in ('left', 'center', 'right'): cmd += ['--mask', '%g,%g,15,21' % tuple(F[s])]
subprocess.check_call(cmd, stdout=subprocess.DEVNULL)
out, bad = {}, 0
for h, (key, prod) in HULL.items():
    full = L(fs[h]).copy()
    for p in PARTS:
        a = L(fs[p]); m = a[..., 3] > 0; full[m] = a[m]
    ref = L(os.path.join(ART, prod + '.png')); vis = (full[..., 3] > 0) | (ref[..., 3] > 0)
    d = int(((np.abs(full.astype(int) - ref).max(2) > 0) & vis).sum()); bad += d
    print(prod, 'rest pose differs in', d, 'px'); out[key] = L(fs[h])
if bad: sys.exit('not written')
for p in PARTS: out['bio_sw_' + p] = L(fs[p])
# the whole P3 hull with its plates on, bare
b = out['bio_sw_osd_B'].copy()
for p in ('bio_osd_p1', 'bio_osd_p0'):
    a = L(os.path.join(ART, p + '.png')); m = a[..., 3] > 0; b[m] = a[m]
out['bio_sw_dmg'] = b
man = json.load(open(os.path.join(ART, 'manifest.json')))
for k, a in out.items():
    Image.fromarray(a).save(os.path.join(ART, k + '.png')); man[k] = {'h': float(a.shape[0]), 'px': 0.0, 'py': 0.0, 'w': float(a.shape[1])}
json.dump(man, open(os.path.join(ART, 'manifest.json'), 'w'), sort_keys=True, separators=(',', ':'))
full = b.copy()
for p in PARTS: a = out['bio_sw_' + p]; m = a[..., 3] > 0; full[m] = a[m]
ref = L(os.path.join(ART, 'bio_os_dmg.png')); print('bio_os_dmg rest pose differs in', int(((np.abs(full.astype(int) - ref).max(2) > 0) & ((full[..., 3] > 0) | (ref[..., 3] > 0))).sum()), 'px; wrote', len(out))
