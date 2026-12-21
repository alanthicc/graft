#!/usr/bin/env python3
# Pat note92 (Dec 21, "under the rim i guess?"): the Gunship's turrets sat on top of their ring housings. This cuts
# each armour frame's ring band (bio_mg2_armor, 8 peel columns) round both housings into bio_mg2_rim, plus a soft
# shadow just inside the ring, so the game can draw it over the turrets: the turret sits down in the housing and
# its barrel passes under the rim. Ring centres and radius were fitted to the armour art.
import json, os
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ART = os.path.join(ROOT, 'godot', 'art')
CW, CH = 216, 300
RINGS = [(55.0, 125.0), (159.0, 124.0)]
RI, RO = 16.0, 24.0                      # hole edge and outer rim, art px
A = np.asarray(Image.open(f'{ART}/bio_mg2_armor.png').convert('RGBA')).astype(np.float32)
cols = A.shape[1] // CW
out = np.zeros_like(A)
yy, xx = np.mgrid[0:CH, 0:CW].astype(np.float32)
for c in range(cols):
    cell = A[:, c * CW:(c + 1) * CW]
    o = np.zeros_like(cell)
    for cx, cy in RINGS:
        d = np.hypot(xx - cx, yy - cy)
        band = (d >= RI - 1.0) & (d <= RO) & (cell[..., 3] > 0)
        o[band] = cell[band]
        sh = (d < RI) & (cell[..., 3] == 0) & (o[..., 3] == 0)
        k = np.clip((d - (RI - 10.0)) / 10.0, 0.0, 1.0) * 0.7
        o[sh, 0], o[sh, 1], o[sh, 2] = 10.0, 8.0, 12.0
        o[sh, 3] = np.maximum(o[sh, 3], k[sh] * 255.0)
    out[:, c * CW:(c + 1) * CW] = o
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(f'{ART}/bio_mg2_rim.png')
man = json.load(open(f'{ART}/manifest.json'))
man['bio_mg2_rim'] = {'w': float(A.shape[1]), 'h': float(CH), 'px': 0.0, 'py': 0.0}
json.dump(man, open(f'{ART}/manifest.json', 'w'), sort_keys=True, separators=(',', ':'))
print('rim cols', cols)
