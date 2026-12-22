"""The showpiece's spine walls (Pat, Dec 21): the painted tether bio_tz04 stood upright so it tiles straight down, drawn at
the ships' own pixel size, plus a light layer of the small eyes between its vertebrae for the beat.
usage: python3 tools/godot/show_spine.py"""
import json, os
import numpy as np, cv2
from PIL import Image
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'godot', 'art')
src = Image.open(os.path.join(A, 'bio_tz04.png')).convert('RGBA'); DX, DY = -143.352, 620.928; P = 621; WD = 400
cv = Image.new('RGBA', (900, P * 3), (0, 0, 0, 0))
for c in range(-1, 4): cv.alpha_composite(src, (int(round(400 + (c - 1) * DX)), int(round(c * P - 60)))) if c * P - 60 >= 0 else cv.alpha_composite(src.crop((0, 60 - c * P, src.width, src.height)) if 60 - c * P < src.height else Image.new('RGBA', (1, 1)), (int(round(400 + (c - 1) * DX)), 0))
a = np.asarray(cv); out = np.zeros((P, WD, 4), np.uint8)
for y in range(P):                                    # each row slides back by the lean, whole pixels
    x0 = int(round(400 + ((y + P + 60) / P - 1) * DX - DX * 0.0)) - 0
    out[y] = a[y + P, x0 - int(round(DX * 0.0)) - 60 + 40:x0 - 60 + 40 + WD] if x0 - 20 + WD <= 900 else 0
Image.fromarray(out).save(os.path.join(A, 'bio_show_spine.png'))
gray = cv2.cvtColor(np.vstack([out, out])[..., :3], cv2.COLOR_RGB2GRAY)          # the sockets, matched on one of them
m = cv2.matchTemplate(gray[:P + 24, 255:300], gray[126:150, 262:290], cv2.TM_CCOEFF_NORMED); eyes = []
while len(eyes) < 10:
    _, v, _, (mx, my) = cv2.minMaxLoc(m)
    if v < .35: break
    eyes.append((my % P, mx + 255)); m[max(0, my - 40):my + 40] = -1
print('const EYES := ' + str(sorted([[x + 9, y + 9] for y, x in eyes] + [[x + 16, y + 14] for y, x in eyes], key=lambda q: q[1])))
man = json.load(open(os.path.join(A, 'manifest.json'))); man['bio_show_spine'] = {'h': float(P), 'px': 0.0, 'py': 0.0, 'w': float(WD)}
json.dump(man, open(os.path.join(A, 'manifest.json'), 'w'), sort_keys=True, separators=(',', ':'))
