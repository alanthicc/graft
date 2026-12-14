"""v2 (Dec 13, Pat: "clean up the battle damage and replace it with real glow"): no charred blotches and no painted
amber. The hull keeps dark split seams with a light scorch either side; all the heat is in the glow layer (core, hot
rim and a soft halo that spills over the bone), drawn additive by sprGlow, so it is real light.

Phase 3 hull for the Ossuary (Dec 13, bio Stage 2 test): the same hull, burnt and cracked open.

Reads art/pixel/bio_b4.png (art size) and writes bio_os_dmg (hull) and bio_os_dmg_glow (the hot crack cores,
drawn additive by sprGlow). Bone plates get charred patches, and stretches of the plate seams split open to a molten amber glow with
scorched bone either side. Only inner pixels change, so the ink outline stays whole. One art pixel per pixel, no rescale.
"""
import json, numpy as np
from PIL import Image
rng = np.random.default_rng(13)
src = np.array(Image.open('art/pixel/bio_b4.png').convert('RGBA')).astype(float)
H, W = src.shape[:2]; a = src[..., 3] > 0
inner = a.copy()
for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)): inner &= np.roll(a, (dy, dx), (0, 1))
rgb = src[..., :3]; L = rgb.mean(-1); mx, mn = rgb.max(-1), rgb.min(-1); sat = (mx - mn) / np.maximum(mx, 1)
bone = inner & (L > 105) & (sat < 0.35)
# charred patches: a smooth noise field over the bone
g = rng.random((14, 11)); field = np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)) / 255
char = bone & (field > 9)   # v2: no charred blotches
k = np.clip((field - 0.6) / 0.25, 0, 1)[..., None]
out = rgb.copy()
out[char] = (out * (1 - 0.5 * k) + np.array([40, 22, 18]) * 0.5 * k)[char]
glow = np.zeros((H, W, 4))
# the hull splits along its own plate seams: dark seam pixels next to bone, chosen by a second noise field, open to
# molten amber; the bone either side of an open seam is scorched (within 3 px, stronger at the seam)
dark = inner & (L < 80)
def grow_dist(seed, mask, n):   # steps from seed through mask, up to n
    d = np.full((H, W), 99); cur = seed.copy(); d[cur] = 0
    for k in range(1, n + 1):
        g = cur.copy()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)): g |= np.roll(cur, (dy, dx), (0, 1))
        g &= mask; d[g & ~cur] = k; cur = g
    return d
db = grow_dist(bone, dark | bone, 4)          # how deep a dark pixel sits inside its seam
g2 = rng.random((8, 6)); f2 = np.array(Image.fromarray((g2 * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)) / 255
band = dark & (db >= 1) & (db <= 4) & (f2 > 0.56)
band[140:200, 92:152] = False
from scipy import ndimage as _nd
_l, _n = _nd.label(band, np.ones((3, 3))); _sz = _nd.sum(band, _l, range(1, _n + 1))
band = np.isin(_l, [i + 1 for i, z in enumerate(_sz) if z >= 10])   # v2: no stray specks, only real splits
band[:95] &= False   # v2: nothing on the smoke plumes up top                 # keep the three faces and their hair clean (they are the target)
hotpx = band & (db >= 2)
ds = grow_dist(band, bone | band, 4)          # bone near an open seam is scorched
scorch = bone & (ds >= 1) & (ds <= 4)
kk = ((5 - ds) / 4).clip(0, 1)[..., None] * 0.38
out[scorch] = (out * (1 - kk) + np.array([70, 36, 20]) * kk)[scorch]
out[band & (db == 1)] = [52, 22, 14]
out[band & (db == 2)] = [96, 34, 16]
core = band & (db >= 3)
out[core] = [140, 52, 18]
from scipy.ndimage import gaussian_filter
glow[band & (db == 2)] = [236, 118, 38, 210]; glow[core] = [255, 206, 120, 255]
halo = gaussian_filter((band & (db >= 2)).astype(float), 3.0) * 3.2   # Dec 13 6:57 PM (Pat: "crank it up on the Ossuary"): wider, brighter spill
halo = np.clip(halo, 0, 1) * a; hm = (halo > 0.04) & (glow[..., 3] == 0)
glow[hm] = np.dstack([np.full(hm.shape, 236.), np.full(hm.shape, 120.), np.full(hm.shape, 40.), halo * 210])[hm]
res = np.dstack([np.clip(out, 0, 255), src[..., 3]]).astype(np.uint8)
import os
OD = os.environ.get('OUT', 'art/pixel')
Image.fromarray(res).save(OD + '/bio_os_dmg.png')
Image.fromarray(glow.astype(np.uint8)).save(OD + '/bio_os_dmg_glow.png')
if OD != 'art/pixel': raise SystemExit
m = json.load(open('art/pixel/manifest.json'))
for kk in ('bio_os_dmg', 'bio_os_dmg_glow'): m[kk] = {'h': float(H), 'px': 0.0, 'py': 0.0, 'w': float(W)}
json.dump(m, open('art/pixel/manifest.json', 'w'), indent=1, sort_keys=True)
print('hot seam px', int(hotpx.sum()), 'char px', int(char.sum()), 'bone px', int(bone.sum()))
