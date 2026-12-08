# GRAFT, Dec 8: rewrites the destructibles' art (st_pod0/1, st_vault0/1 and their glow) from Pat's Gemini tech pod and
# vault (techpod.py), the one skin every stage uses. The graft core (st_core*) stays caches.py's.
#   python3 tools/art/fx/techpod_scene.py [blue|white|amber]   (blue: Pat's pick, Dec 8 2:00 PM)
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import export as EX, techpod as TP
strip = {'amber': TP.STRIP_AMBER, 'white': TP.STRIP_WHITE}.get(sys.argv[1] if len(sys.argv) > 1 else 'blue', TP.STRIP_BLUE)
mp = os.path.join(EX.OUT, 'manifest.json'); man = json.load(open(mp))
for n in ('pod0', 'pod1', 'vault0', 'vault1'):
    px = TP.cut(n, strip)
    EX.write('st_' + n, px, EX.ENEMY, man=man, glowfn=lambda px: TP.glow(px, strip))
    # the blue strips' halo, past the outline (Pat 2:06 PM "a glow effect in game"): drawn additively by 09c-caches.js
    if strip is TP.STRIP_BLUE: EX.write('st_' + n + '_halo', TP.halo(px), EX.ENEMY, man=man, glow=False)
    else: man.pop('st_' + n + '_halo', None)
json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
print('ok', {k: (round(man[k]['w'], 1), round(man[k]['h'], 1)) for k in ('st_pod0', 'st_vault0')})
