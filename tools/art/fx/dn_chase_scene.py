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
import export as EX, dn_parts as DP, import_gen as IG, dn_interior as DI, dn_turrets as DT, dn_eye as EY
from scipy import ndimage

c, d = DP.load()
base = DP.wrecked_hull(c, d)
# Dec 8 4:11 PM Pat on v172: "a finer outline on some turret that still have the box around them". The big turrets'
# part was the whole gun shape at rest (dome, breech, barrels), so a hit lit up, and a kill wrecked, the plate where the
# barrels used to point, a box around a head that had turned away. Now the deck under the barrels is plain plate in
# every state (dn_turrets.seat), and the part is only the dome, which is round, so it never shows a box.
def _disc(k):
    x0, y0, x1, y1 = DP.PARTS[k][1]; cx, cy = DT.pivot(k)
    yy, xx = np.ogrid[y0:y1, x0:x1]
    return (xx - cx) ** 2 + (yy - cy) ** 2 <= (DT.R + 1) ** 2
for k, (kind, (x0, y0, x1, y1)) in DP.PARTS.items():
    if kind != 'turret': continue
    m = DP.mask(k) & ~_disc(k); base[y0:y1, x0:x1][m] = DT.seat(c, k)[m]
dmg = d.copy()
for k, (kind, (x0, y0, x1, y1)) in DP.PARTS.items():
    m = DP.mask(k); dmg[y0:y1, x0:x1][m] = base[y0:y1, x0:x1][m]
dmg = IG._reoutline(IG._cv(dmg)).px
dmg = DI.fill(dmg, seed=11, mask=DI.holes(dmg) & ~(c[..., 3] == 0))   # holes the damage opened, not the ship's own gaps
mp = os.path.join(EX.OUT, 'manifest.json'); man = json.load(open(mp))
# Dec 8 Pat: the eye tracks you: an empty socket in the hull, the iris, glint and lids as their own layers (dn_eye.py)
base, eye_iris, eye_glint, eye_lids = EY.apply(base); dmg = EY.apply(dmg)[0]
for nm, a in (('iris', eye_iris), ('glint', eye_glint), ('lids', eye_lids)): EX.write('st_dnc_eye_' + nm, a, 2.0, man=man, glow=False)
EX.write('st_dnc_base', base, 2.0, man=man, glow=False)
EX.write('st_dnc_dmg', dmg, 2.0, man=man, glow=False)
EX.write('st_dnc_clean', c, 2.0, man=man, glow=False)   # the whole ship unbroken: the flyover and acts not reached yet
rows = []; piv = []
for k, (kind, (x0, y0, x1, y1)) in DP.PARTS.items():
    # Dec 8 Pat ("precision cut around the destructable elements"): a part is only its own shape (dn_parts.mask),
    # so a hit lift or shake moves the gun and not a box of hull plate
    cp = c[y0:y1, x0:x1].copy()
    keep = DP.mask(k) & (cp[..., 3] > 0)
    if kind == 'turret':
        # Dec 8 Pat: the big turrets swing toward you: the crop is the seat, the head turns on top (dn_turrets.py)
        cp = DT.seat(c, k); keep = _disc(k) & (cp[..., 3] > 0)
        for i, (deg, fr) in enumerate(DT.frames(c, k).items()): EX.write(f'st_dnc_h_{k}_{i}', fr, 2.0, man=man, glow=False)
        px, py = DT.pivot(k); piv.append(f"  {k}: [{px + 0.5 - (x0 + x1) / 2}, {py + 0.5 - (y0 + y1) / 2}],")
    cp[~keep] = 0
    EX.write('st_dnc_p_' + k, cp, 2.0, man=man, glow=False)
    rows.append(f"  {k}: ['{kind}', {DP.ACT(k)}, {x0}, {y0}, {x1}, {y1}],")
json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
H, W = c.shape[:2]
js = ['// written by tools/art/fx/dn_chase_scene.py: each part\'s kind, act and box in hull art px (hull ' + f'{W} x {H})',
      f'const DNC_W = {W}, DNC_H = {H};', 'const DNC_PARTS = {'] + rows + ['};',
      f'// big turret heads: {len(DT.FRAMES)} turn frames st_dnc_h_<k>_<i>, {DT.STEP} degrees apart from lo (left heads {DT.LO["l"]}, right {DT.LO["r"]}), centred on the dome; its offset from the box centre',
      f'const DNC_TURN = {{ step: {DT.STEP}, lo: {{ l: {DT.LO["l"]}, r: {DT.LO["r"]} }}, n: {len(DT.FRAMES)} }};', 'const DNC_PIVOT = {'] + piv + ['};',
      f'const DNC_EYE_LAYERS = [{(EY.BOX[0] + EY.BOX[2]) / 2}, {(EY.BOX[1] + EY.BOX[3]) / 2}];   // the eye layers\' centre, hull art px', '']
open(os.path.join(EX.ROOT, 'src', 'game', '10b1-chase-parts.js'), 'w').write('\n'.join(js))
print('ok', W, H, len(rows))
