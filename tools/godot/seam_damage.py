"""Bake the Ossuary's seam-damage overlay steps (Pat note 24, Dec 19: "Just try the Ossuary only").

The Ossuary's own plate seams (the dark wine lines between its bone plates on bio_b4) turn to ember cracks
that spread along the seam network from three hit points as it loses health. Writes N overlay steps
art/bio_os_seam_00..NN.png (same 242x331 canvas as bio_b4, transparent elsewhere) and their manifest
entries; the game draws the step for the damage done in phases 1-2 over the hull. Phase 3 keeps its own
burnt hull and glow cracks. Run from the repo root: python3 tools/godot/seam_damage.py
Ossuary restart v01 (Dec 21): the hull is bone plates over dark machinery, so a seam must lie against bone
(not a whole dark gun housing), the faces and their hair are left out, and the three hit points sit on the
upper crests and the keel. The pre-v01 steps are kept as oo_bio_os_seam_* for --oldoss.
"""
import heapq, json
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ART = 'godot/art'
N = 12
src = Image.open(f'{ART}/bio_b4.png').convert('RGBA')
A = np.asarray(src).astype(float)
rgb, al = A[..., :3], A[..., 3]
L = rgb @ [0.299, 0.587, 0.114]
H, W = L.shape
blur = np.asarray(Image.fromarray(L.astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(float)
seam = (al > 200) & (L < blur - 30) & (L < 95)
bone = (al > 200) & (L > 140) & (rgb.max(-1) - rgb.min(-1) < 60)
near_bone = ndimage.binary_dilation(bone, iterations=3)
seam &= near_bone                          # cracks run between bone plates, not through the gun housings
seam[95:180, 82:170] = False               # not the faces or their hair
lab, n = ndimage.label(seam, structure=np.ones((3, 3)))
sz = ndimage.sum(seam, lab, range(1, n + 1))
seam = np.isin(lab, 1 + np.nonzero(sz >= 40)[0])
inner_all = ndimage.binary_erosion(seam, structure=np.ones((3, 3)))
# geodesic spread from three hit points: along seams cheaply, across bone dearly
seeds = [(50, 60), (50, 190), (250, 126)]   # (row, col): both upper crests and the keel
dist = np.full(L.shape, np.inf)
pq = []
ys, xs = np.nonzero(seam)
for y, x in seeds:
    i = np.argmin((ys - y) ** 2 + (xs - x) ** 2)
    dist[ys[i], xs[i]] = 0.0
    heapq.heappush(pq, (0.0, ys[i], xs[i]))
while pq:
    d, y, x = heapq.heappop(pq)
    if d > dist[y, x]: continue
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            ny, nx = y + dy, x + dx
            if (dy or dx) and 0 <= ny < H and 0 <= nx < W and al[ny, nx] > 200:
                step = 1.0 if seam[ny, nx] else 6.0
                if d + step < dist[ny, nx] and d < 400:
                    dist[ny, nx] = d + step
                    heapq.heappush(pq, (d + step, ny, nx))
lit_all = seam & np.isfinite(dist)
order = np.sort(dist[lit_all])
EDGE = np.array([110, 26, 14.0]); HOT = np.array([220, 70, 25.0]); CORE = np.array([255, 170, 90.0])
man = json.load(open(f'{ART}/manifest.json'))
for k in range(N):
    f = (k + 1) / N
    cut = order[min(len(order) - 1, int(f * len(order)))]
    on = lit_all & (dist <= cut)
    front = on & (dist > cut - 25)
    inner = on & inner_all
    out = np.zeros((H, W, 4))
    # soot: a soft darkening round the lit cracks (alpha-blended black), then the ember halo, then the cracks
    soot = np.asarray(Image.fromarray((on * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(float) / 255
    halo = np.asarray(Image.fromarray((on * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(float) / 255
    a_soot = 0.35 * soot; a_halo = 0.38 * halo
    a = a_soot + a_halo * (1 - a_soot)
    col = (HOT * a_halo[..., None]) / np.maximum(a[..., None], 1e-6)
    out[..., :3] = col; out[..., 3] = a
    out[on, :3] = EDGE; out[on, 3] = 1.0
    out[inner, :3] = HOT
    out[inner & front, :3] = CORE
    out[..., 3] *= (al > 0)
    key = 'bio_os_seam_%02d' % k
    Image.fromarray(np.clip(np.dstack([out[..., :3], out[..., 3:] * 255]), 0, 255).astype(np.uint8), 'RGBA').save(f'{ART}/{key}.png')
    man[key] = {'h': float(H), 'px': 0.0, 'py': 0.0, 'w': float(W)}
json.dump(man, open(f'{ART}/manifest.json', 'w'), sort_keys=True, separators=(',', ':'))
print('seam px', int(lit_all.sum()), 'steps', N)
