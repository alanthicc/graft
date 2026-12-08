# GRAFT, Dec 7 (Stage 1 regulars at ~1.25x, Pat 8:50 PM "lets try the drone first"): rewrites only st_drone (and its
# glow) from Pat's new Gemini drone (gemini_drone2.cut), on the grid at 1.25x today's on-screen size, then its stage
# skins (Stages 3-5 borrow it). Same job as export.py's.
#   python3 tools/art/fx/drone_scene.py
import os, sys, json, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import export as EX, gemini_drone2 as GD2
mp = os.path.join(EX.OUT, 'manifest.json'); man = json.load(open(mp))
EX.write('st_drone', GD2.cut(), EX.ENEMY, man=man, glowfn=GD2.glow)
for f in (0, 1): EX.write(f'st_drone_fl{f}', GD2.flames(f), EX.ENEMY, man=man, glow=False)
json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
A = os.path.dirname(HERE)
for st in (3, 4, 5): subprocess.run([sys.executable, os.path.join(A, 'stage_skin.py'), str(st)], check=True)
print('ok', round(man['st_drone']['w'], 2), round(man['st_drone']['h'], 2))
# Stage 4's skins also take rules4.py's olive trim fix (top steps off pickup gold)
sys.path.insert(0, A); import rules4 as R4, numpy as np
from PIL import Image
import glob   # stage_skin.py 4 rewrites every Stage 4 skin; the trim fix puts the others back exactly as they were
for p in glob.glob(os.path.join(R4.SK.PIX, '*_st4*.png')):
    px = np.asarray(Image.open(p).convert('RGBA')).copy(); a = px[..., 3] > 0
    for c, d in R4.TRIM.items(): px[a & np.all(px[..., :3] == c, -1), :3] = d
    Image.fromarray(px, 'RGBA').save(p)
