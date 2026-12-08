# GRAFT, Dec 8: rewrites the destructibles' art (st_pod0/1, st_vault0/1 and their glow) from Pat's Gemini tech pod and
# vault (techpod.py), the one skin every stage uses. The graft core (st_core*) stays caches.py's.
#   python3 tools/art/fx/techpod_scene.py [white|amber]
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import export as EX, techpod as TP
strip = TP.STRIP_AMBER if len(sys.argv) > 1 and sys.argv[1] == 'amber' else TP.STRIP_WHITE
mp = os.path.join(EX.OUT, 'manifest.json'); man = json.load(open(mp))
for n in ('pod0', 'pod1', 'vault0', 'vault1'):
    EX.write('st_' + n, TP.cut(n, strip), EX.ENEMY, man=man, glowfn=lambda px: TP.glow(px, strip))
json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
print('ok', {k: (round(man[k]['w'], 1), round(man[k]['h'], 1)) for k in ('st_pod0', 'st_vault0')})
