"""Bring Codex's Ossuary restart v01 (lab/reproducible-toolkit e55322e4, laboratory/foundry/ossuary-restart-v01)
into production (Pat Dec 21 7:10 PM "Fit it").

1. The old Ossuary art is overwritten (it is in git before Dec 23).
2. The new native layers take the production names; the cluster yaw poses become bio_os_<k>_y0..y6
   (-45..+45 deg, y3 = straight down), with manifest px/py so _spr lands each on its pivot.
3. Pat's Dec 18 enemy recolor (enemy_recolor.py other) runs once on every new file, face masks lifted.
Then run: seam_damage.py, ossuary_tissue.py, ossuary_v01_glow.py, normal_maps.py --all, make_looks.py.
usage: python3 tools/godot/ossuary_v01_import.py <runtime dir of the package>
"""
import json, os, shutil, subprocess, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
ART = os.path.join(ROOT, 'godot', 'art')
RT = sys.argv[1]
rig = json.load(open(os.path.join(RT, 'rig.json')))
man = json.load(open(os.path.join(ART, 'manifest.json')))
# 2. the new native layers under the production names
new = []
for f in sorted(os.listdir(os.path.join(RT, 'native'))):
    k = f[:-4]
    shutil.copy2(os.path.join(RT, 'native', f), os.path.join(ART, f))
    w, h = Image.open(os.path.join(ART, f)).size
    man[k] = {'h': float(h), 'px': 0.0, 'py': 0.0, 'w': float(w)}
    new.append(os.path.join(ART, f))
for k, frames in rig['yaw'].items():
    for i, fr in enumerate(frames):
        key = 'bio_os_%s_y%d' % (k, i)
        dst = os.path.join(ART, key + '.png')
        shutil.copy2(os.path.join(RT, fr['file']), dst)
        w, h = Image.open(dst).size
        px, py = fr['pivotPx']
        man[key] = {'h': float(h), 'px': round(px - w / 2.0, 3), 'py': round(py - h / 2.0, 3), 'w': float(w)}
        new.append(dst)
# (the seam and tissue steps are rebuilt next)
json.dump(man, open(os.path.join(ART, 'manifest.json'), 'w'), sort_keys=True, separators=(',', ':'))
# 3. Pat's recolor, once, faces lifted toward white
F = rig['registration']['faceAnchorsHullPx']
masks = ['%g,%g,15,21' % (F[s][0], F[s][1]) for s in ('left', 'center', 'right')]
cmd = [sys.executable, os.path.join(ROOT, 'tools', 'godot', 'enemy_recolor.py'), 'other'] + new
for m in masks: cmd += ['--mask', m]
subprocess.check_call(cmd)
print('brought in', len(new), 'new files')
