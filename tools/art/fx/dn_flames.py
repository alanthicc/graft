# Dec 1 (Pat): the Dreadnought's afterburner flames were painted into its sprites and sat frozen. This cuts each
# flame out of the three body sprites (and their glow layers) into one sheet, st_dn_flame, and prints the flame
# boxes for WS_FLAMES in 10b-warship.js, so the game can flicker and stretch each flame on its own.
# Run after export.py (which bakes the flames back in): python3 tools/art/fx/dn_flames.py
import json, os, sys
from collections import deque
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
PIX = os.path.join(ROOT, 'art', 'pixel')
BODIES = ['st_dn_armour', 'st_dn_gristle', 'st_dn_eye']
TOP = 0.69   # flames hang below this fraction of the sprite's height

def flame_mask(px):
    r, g, b, a = [px[..., i].astype(int) for i in range(4)]
    sat = (b - np.minimum(r, g) > 70) & (b > 150) & (a > 0)       # the saturated blues and the white-blue cores
    core = (b > 225) & (g > 200) & (r > 150) & (a > 0)
    m = sat | core
    m[: int(px.shape[0] * TOP)] = False
    return m

def blobs(m):
    h, w = m.shape; seen = np.zeros_like(m); out = []
    for y in range(h):
        for x in range(w):
            if not m[y, x] or seen[y, x]: continue
            q = deque([(y, x)]); seen[y, x] = True; pts = []
            while q:
                cy, cx = q.popleft(); pts.append((cy, cx))
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < h and 0 <= nx < w and m[ny, nx] and not seen[ny, nx]: seen[ny, nx] = True; q.append((ny, nx))
            if len(pts) >= 30: out.append(pts)
    return out

def grow_outline(px, m):
    # take the dark outline round each flame too, but only below the nozzle (where the flame's own pixels start)
    dark = (px[..., :3].astype(int).sum(-1) < 200) & (px[..., 3] > 0)
    g = m.copy()
    for _ in range(2):
        n = g.copy(); n[1:] |= g[:-1]; n[:-1] |= g[1:]; n[:, 1:] |= g[:, :-1]; n[:, :-1] |= g[:, 1:]
        g = g | (n & dark)
    cols = np.where(m.any(0))[0]
    top = np.full(m.shape[1], m.shape[0])
    for x in cols: top[x] = np.argmax(m[:, x])
    for x in range(m.shape[1]):
        lo = min(top[max(0, x - 2): x + 3].min(), m.shape[0])
        g[:lo, x] &= m[:lo, x]
    return g

base = np.array(Image.open(os.path.join(PIX, 'st_dn_armour.png')).convert('RGBA'))
m = flame_mask(base)
if m.sum() < 200: sys.exit('no flames found in st_dn_armour (already cut?)')
cut = grow_outline(base, m)
sheet = np.zeros_like(base); sheet[cut] = base[cut]
Image.fromarray(sheet).save(os.path.join(PIX, 'st_dn_flame.png'))
for k in BODIES:
    for suf in ('', '_glow'):
        f = os.path.join(PIX, k + suf + '.png')
        im = np.array(Image.open(f).convert('RGBA'))
        c = cut if not suf else (cut | flame_mask(np.array(Image.open(os.path.join(PIX, k + '.png')).convert('RGBA'))))
        im[c] = 0
        Image.fromarray(im).save(f)
man = json.load(open(os.path.join(PIX, 'manifest.json')))
man['st_dn_flame'] = dict(man['st_dn_armour'])
json.dump(man, open(os.path.join(PIX, 'manifest.json'), 'w'), indent=1, sort_keys=True)
boxes = []
for pts in blobs(cut):
    ys = [p[0] for p in pts]; xs = [p[1] for p in pts]
    boxes.append([min(xs), min(ys), max(xs) - min(xs) + 1, max(ys) - min(ys) + 1])
boxes.sort()
print('size', base.shape[1], base.shape[0]); print(json.dumps(boxes))
