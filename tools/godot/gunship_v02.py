# Gunship v02 into production (Codex's Foundry package, lab branch ee8f4d55, laboratory/foundry/gunship-v02; Pat asked
# for it bigger with the source aspect kept). The Modern sheets are copied from tools/godot/src/gunship-v02 (fresh,
# never recoloured), given Pat's enemy recolor once, and written as godot/art/bio_mg2_*.png; core.png is an alpha
# mask tinted in game and is not recoloured. Then run tools/godot/make_looks.py for the Classic and New Arcade looks.
#   python3 tools/godot/gunship_v02.py
import json, os, shutil, subprocess, sys
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'godot', 'src', 'gunship-v02')
ART = os.path.join(ROOT, 'godot', 'art')
SHEETS = ['rear', 'armor', 'turrets', 'cloth_left', 'cloth_right', 'falls']

def main():
    man_p = os.path.join(ART, 'manifest.json'); man = json.load(open(man_p))
    outs = []
    for k in SHEETS + ['core']:
        dst = os.path.join(ART, 'bio_mg2_%s.png' % k)
        shutil.copyfile(os.path.join(SRC, k + '.png'), dst)
        w, h = Image.open(dst).size
        man['bio_mg2_' + k] = {'h': float(h), 'px': 0.0, 'py': 0.0, 'w': float(w)}
        if k != 'core': outs.append(dst)
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'godot', 'enemy_recolor.py'), 'other'] + outs, check=True)
    json.dump(man, open(man_p, 'w'), indent=0, sort_keys=True)
    print('wrote', len(outs) + 1, 'gunship v02 sheets')

if __name__ == '__main__': main()
