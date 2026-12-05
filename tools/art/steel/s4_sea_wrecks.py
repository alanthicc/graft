# Stage 4's sea wrecks (Dec 2; split out of the retired flesh_cliffs.py in the Dec 5 rethink, when the land went):
# wrecks of the swallowed fleet half sunk in the bile, for the game to bob in the swell (16f-bile-sea.js).
#   s4_wreck0..3   saved to art/pixel and listed in its manifest
#   python3 tools/art/steel/s4_sea_wrecks.py
import json, math, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import graveyard as GY

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel')
def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)
FOAM2 = hexc('#88a85a')
METAL_DIM = 0.75

# ---------- wrecks half sunk in the sea, drawn live so they can bob ----------
SEA_W = [('st_ship', 1.1, 35, (0.62, 1), 0.08, False), ('st_hb_hull', 0.42, -50, (0.55, 1, 0.3), 0.1, False),
         ('st_bg_cruiser', 0.5, 140, (0.5, -1), 0.1, True), ('st_carrier', 0.3, -25, (0.4, 1, -0.2), 0.1, True)]
SEA_TINT = hexc('#1c3418')
sea_wrecks = []
for k, (spr, sc, ang, cut, holes, flip) in enumerate(SEA_W):
    try:
        rgb, body, lamp = GY.ship_wreck(spr, sc, math.radians(ang), 700 + k, cut, holes, flip)
    except FileNotFoundError:
        continue
    hh, ww = body.shape
    gy, gx = np.mgrid[0:hh, 0:ww].astype(np.float32)
    # the waterline: a wavy cut across the hull; below it the metal fades into the murk
    wl = hh * 0.55 + (gx - ww / 2) * math.sin(k * 1.3) * 0.4 + 2 * np.sin(gx * 0.4 + k)
    under = gy > wl
    depth = np.clip((gy - wl) / (hh * 0.35), 0, 1)
    col = rgb * METAL_DIM
    col[under] = col[under] * (1 - 0.75 * depth[under][:, None]) + SEA_TINT * 0.75 * depth[under][:, None]
    a = np.where(body, np.where(under, 255 * (1 - depth) ** 1.5, 255), 0)
    line = body & (np.abs(gy - wl) < 1.0)
    col[line] = FOAM2
    im = np.dstack([np.clip(col, 0, 255), a]).astype(np.uint8)
    Image.fromarray(im, 'RGBA').save(os.path.join(OUT, 's4_wreck%d.png' % k))
    lamps = [(round(float(x - ww / 2), 1), round(float(y - hh / 2), 1)) for y, x in zip(*np.nonzero(lamp & ~under))][:3]
    sea_wrecks.append({'k': 's4_wreck%d' % k, 'w': int(ww), 'h': int(hh), 'lamps': lamps})

mp = os.path.join(OUT, 'manifest.json')
man = json.load(open(mp))
for s in sea_wrecks: man[s['k']] = {'w': s['w'], 'h': s['h']}
json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
print('sea wrecks:', [(s['k'], s['w'], s['h'], s['lamps']) for s in sea_wrecks])
