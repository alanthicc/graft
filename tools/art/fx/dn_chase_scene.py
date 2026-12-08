# GRAFT, Dec 8: writes the chase Dreadnought's sprites (10b2-chase.js) from the clean and damaged hull cuts and the
# part map (dn_parts.py). Saved at 2 png px per art px with scale 2, so 1 art px = 1 game unit = 2 device px.
#   st_dnc_base   the hull with every part already broken (each live part draws its clean crop over it)
#   st_dnc_clean  the whole ship unbroken (the flyover, its shadow, and the acts you haven't reached)
#   st_dnc_dmg    the damaged hull (Pat's prompts 5-7) with the same wrecks: a finished act's section swaps to it
#   st_dnc_p_<k>  each part's clean crop, placed by its box (DNC_PARTS in the game, written to dn_chase_parts.js)
#   python3 tools/art/fx/dn_chase_scene.py
import os, sys, json
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import export as EX, dn_parts as DP, import_gen as IG

c, d = DP.load()
base = DP.wrecked_hull(c, d)
dmg = d.copy()
for k, (kind, (x0, y0, x1, y1)) in DP.PARTS.items(): dmg[y0:y1, x0:x1] = base[y0:y1, x0:x1]
dmg = IG._reoutline(IG._cv(dmg)).px
mp = os.path.join(EX.OUT, 'manifest.json'); man = json.load(open(mp))
EX.write('st_dnc_base', base, 2.0, man=man, glow=False)
EX.write('st_dnc_dmg', dmg, 2.0, man=man, glow=False)
EX.write('st_dnc_clean', c, 2.0, man=man, glow=False)   # the whole ship unbroken: the flyover and acts not reached yet
rows = []
for k, (kind, (x0, y0, x1, y1)) in DP.PARTS.items():
    EX.write('st_dnc_p_' + k, c[y0:y1, x0:x1].copy(), 2.0, man=man, glow=False)
    rows.append(f"  {k}: ['{kind}', {DP.ACT(k)}, {x0}, {y0}, {x1}, {y1}],")
json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
H, W = c.shape[:2]
js = ['// written by tools/art/fx/dn_chase_scene.py: each part\'s kind, act and box in hull art px (hull ' + f'{W} x {H})',
      f'const DNC_W = {W}, DNC_H = {H};', 'const DNC_PARTS = {'] + rows + ['};', '']
open(os.path.join(EX.ROOT, 'src', 'game', '10b1-chase-parts.js'), 'w').write('\n'.join(js))
print('ok', W, H, len(rows))
