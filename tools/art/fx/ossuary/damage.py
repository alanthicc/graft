"""Phase 3 hull for the Ossuary (Dec 13, bio Stage 2 test): the same hull, burnt and cracked open.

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
char = bone & (field > 0.6)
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
band[140:200, 92:152] = False                 # keep the three faces and their hair clean (they are the target)
hotpx = band & (db >= 2)
ds = grow_dist(band, bone | band, 4)          # bone near an open seam is scorched
scorch = bone & (ds >= 1) & (ds <= 4)
kk = ((5 - ds) / 4).clip(0, 1)[..., None] * 0.7
out[scorch] = (out * (1 - kk) + np.array([58, 26, 14]) * kk)[scorch]
out[band & (db == 1)] = [120, 40, 20]
out[band & (db == 2)] = [222, 108, 34]
core = band & (db >= 3)
out[core] = [255, 196, 100]
glow[band & (db == 2)] = [214, 110, 36, 190]; glow[core] = [255, 184, 72, 255]
res = np.dstack([np.clip(out, 0, 255), src[..., 3]]).astype(np.uint8)
Image.fromarray(res).save('art/pixel/bio_os_dmg.png')
Image.fromarray(glow.astype(np.uint8)).save('art/pixel/bio_os_dmg_glow.png')
m = json.load(open('art/pixel/manifest.json'))
for kk in ('bio_os_dmg', 'bio_os_dmg_glow'): m[kk] = {'h': float(H), 'px': 0.0, 'py': 0.0, 'w': float(W)}
json.dump(m, open('art/pixel/manifest.json', 'w'), indent=1, sort_keys=True)
print('hot seam px', int(hotpx.sum()), 'char px', int(char.sum()), 'bone px', int(bone.sum()))
