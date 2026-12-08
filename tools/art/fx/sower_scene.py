# GRAFT, Dec 7 (Stage 1 regulars at ~1.25x, Pat 9:52 PM sent the Gemini seed-layer): rewrites only the sower
# (st_sower4*, export.py's jobs from gemini_sower4.py), drops the seed drill's st_sower3* art, then the sower's stage
# skins (Stages 2-4 borrow it).
#   python3 tools/art/fx/sower_scene.py
import os, sys, json, glob, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import export as EX
mp = os.path.join(EX.OUT, 'manifest.json'); man = json.load(open(mp))
for k in [k for k in man if k.startswith('st_sower3') or k.startswith('st_sower4')]: man.pop(k)
for f in glob.glob(os.path.join(EX.OUT, 'st_sower3*.png')) + glob.glob(os.path.join(EX.OUT, 'st_sower4*.png')): os.remove(f)
for key, fn, scale, kw in EX.jobs():
    if key.startswith('st_sower4'):
        EX.write(key, fn(), scale, kw.get('px', 0.0), kw.get('py', 0.0), kw.get('glow', True), man, kw.get('glowfn'))
json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
A = os.path.dirname(HERE)
for st in (2, 3, 4): subprocess.run([sys.executable, os.path.join(A, 'stage_skin.py'), str(st)], check=True)
sys.path.insert(0, A); import rules4 as R4, numpy as np
from PIL import Image
for p in glob.glob(os.path.join(R4.SK.PIX, '*_st4*.png')):     # stage_skin.py 4 rewrites every Stage 4 skin
    px = np.asarray(Image.open(p).convert('RGBA')).copy(); a = px[..., 3] > 0
    for c, d in R4.TRIM.items(): px[a & np.all(px[..., :3] == c, -1), :3] = d
    Image.fromarray(px, 'RGBA').save(p)
print('ok', round(man['st_sower4_f6']['w'], 2), round(man['st_sower4_f6']['h'], 2))
