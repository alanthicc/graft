"""The cloth on this stage's enemies is smoke black (Pat, Dec 22 1:05 PM). Reads the red cloth from a git ref, so it can be run again.
Kagura's sashes, the Gunship's cloth, the Ossuary's cloth and the slivers on its charms. The Ossuary's bare hulls also carried a
one-pixel red edge of the old cloth (columns 69, 83 and 168): it takes its neighbours' colour. The whole hulls, which the death
uses, are rebuilt from the bare hull and its parts. Then the Classic and Neo copies of just these files.
usage: python3 tools/godot/cloth_smoke.py [ref]"""
import io, os, subprocess, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); ART = os.path.join(ROOT, 'godot', 'art')
sys.path.insert(0, HERE)
import enemy_recolor as er, make_looks as ml
REF = sys.argv[1] if len(sys.argv) > 1 else '2e4cdb47'
HUE, CHROMA, LIGHT, LIFT = 265, .16, .80, .02
def old(k):
    b = subprocess.check_output(['git', 'show', f'{REF}:godot/art/{k}.png'], cwd=ROOT)
    return np.asarray(Image.open(io.BytesIO(b)).convert('RGBA')).copy()
def smoke(px):
    a = px.astype(float) / 255; L, C, h = er.to_lch(a[..., :3]); hm = np.abs(((h - 24 + 180) % 360) - 180)
    w = er.smooth(C, .022, .045) * (1 - er.smooth(hm, 24, 40)) * (a[..., 3] > 0)
    L2 = np.clip(L * LIGHT + LIFT * (L > .12), 0, .86)
    a[..., :3] = er.from_lch(L + (L2 - L) * w, C + (C * CHROMA - C) * w, np.where(w > .5, HUE, h))
    return (np.clip(a, 0, 1) * 255).round().astype(np.uint8)
out = {}
for k in ('bio_mg2_cloth_left', 'bio_mg2_cloth_right', 'rig/kagura_left', 'rig/kagura_right', 'bio_sw_cloth_left', 'bio_sw_cloth_right', 'bio_sw_trinket_left', 'bio_sw_trinket_right'): out[k] = smoke(old(k))
PARTS = ['cloth_left', 'cloth_right', 'trinket_left', 'trinket_right', 'hair_left', 'hair_right']
for bare, whole in (('bio_sw_b4', 'bio_b4'), ('bio_sw_os_B', 'bio_os_B'), ('bio_sw_osd_B', 'bio_osd_B'), ('bio_sw_dmg', 'bio_os_dmg')):
    a = old(bare); was = a.copy(); src = a.astype(int)
    for x, side in ((69, -1), (83, 1), (168, -1)):
        for y in range(144, 199):
            r = lambda c: src[y, c, 0] - src[y, c, 1]
            if src[y, x, 3] and r(x) > 24 and r(x + side) < r(x) - 14: a[y, x, :3] = (src[y, x + side, :3] * .65 + src[y, x - side, :3] * .35).astype(np.uint8)
    out[bare] = a; full, chk = a.copy(), was.copy()
    for p in PARTS:
        n = out.get('bio_sw_' + p); o = old('bio_sw_' + p); n = o if n is None else n; m = o[..., 3] > 0; full[m] = n[m]; chk[m] = o[m]
    ref = old(whole); vis = (chk[..., 3] > 0) | (ref[..., 3] > 0)
    d = int(((np.abs(chk.astype(int) - ref).max(2) > 0) & vis).sum()); print(whole, 'edge px', int((a != was).any(2).sum()), 'rest pose off by', d)
    if d: sys.exit('not written')
    out[whole] = full
for k, a in out.items():
    im = Image.fromarray(a); im.save(os.path.join(ART, k + '.png')); d, b = os.path.split(k)
    for n, fn in (('neo', ml.neo), ('classic', ml.classic)): fn(im).save(os.path.join(ART, d, 'look', n, b + '.png'), optimize=True)
print('wrote', len(out), 'and their looks')
