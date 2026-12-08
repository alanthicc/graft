# GRAFT, Dec 7 (Halberd scene, Pat 8:13 PM "Start the halberd scene"): rewrites only the Halberd fleet's three ships
# (st_hf_0..2 and their glows) at 1.5x the old size, the hull sampled afresh from Pat's Gemini picture
# (gemini_halberd.hull(HF_Z)), then the usual finish: re-shade and copper trim. Same jobs as export.py's.
#   python3 tools/art/fx/halberd_scene.py
import os, sys, json, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import export as EX, fleet as FL, gemini_halberd as GHB
HF_Z = 0.93
mp = os.path.join(EX.OUT, 'manifest.json'); man = json.load(open(mp))
for v in range(3):
    EX.write(f'st_hf_{v}', FL.fleet_ship(v, z=HF_Z, base=GHB.hull(HF_Z)), EX.BOSS, man=man)
json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
A = os.path.dirname(HERE)
subprocess.run([sys.executable, os.path.join(A, 'reshade.py'), 'st_hf_'], check=True)
sys.path.insert(0, A); import copper as CU
CU.KEYS = ['st_hf_*']   # only these: copper.py over everything also re-touches stage skins
CU.main()
print('ok', {k: (round(man[k]['w'], 2), round(man[k]['h'], 2)) for k in ('st_hf_0', 'st_hf_1', 'st_hf_2')})
