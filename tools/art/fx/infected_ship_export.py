"""Dec 11 (Pat, "Wire it in"): exports the infected player ship for the test-only INFECTED SHIP pick.
Sources: the four stage cuts of Pat's Gemini v9 prong ship (art/gen/player_v9_*.png, made by player_v9_cut.py; the
light stage by player_v9_light.py): clean, light, medium, heavy. Saved 1:1 at art pixels as iv_ship0..3, with the
pivot on the core (the hit area), so spr('iv_shipN', p.x, p.y, 1) puts the core on the player. Two engine flame
frames iv_fl0/1 (stepped, on the player cyan family) share the ship's canvas and pivot, three bells at the back.
Usage: python3 tools/art/fx/infected_ship_export.py
"""
import json, os
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel'); GEN = os.path.join(ROOT, 'art', 'gen')
CORE = (37.0, 70.0)   # the core's centre in the 74x106 cut (cyan pixels 36-37, 69-70)
CY = ['#0c2a2c', '#237a76', '#3fc8cc', '#85fcfb', '#dcfffe']   # cyan_glow steps: rim to white-hot core

def hx(c): return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))

def flame(L, w):
    # stepped flame pointing down: dark rim, lighter inside, white at the nozzle
    im = np.zeros((L, w, 4), np.uint8)
    for y in range(L):
        t = 1 - y / max(L - 1, 1)                      # 1 at the nozzle .. 0 at the tip
        half = max(1, round(w / 2 * (0.3 + 0.7 * t)))
        for x in range(w // 2 - half, w // 2 + half):
            e = min(x - (w // 2 - half), w // 2 + half - 1 - x)
            k = 1 if e == 0 else (2 if e == 1 or t < 0.35 else (3 if e == 2 or t < 0.7 else 4))
            im[y, x] = hx(CY[k]) + (255,)
    return Image.fromarray(im, 'RGBA')

def main():
    mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp))
    for k in [k for k in man if k.startswith('iv_')]: del man[k]
    def put(name, im, pivot):
        im = im.convert('RGBA'); im.save(os.path.join(OUT, name + '.png'), optimize=True)
        man[name] = {'w': float(im.width), 'h': float(im.height), 'px': pivot[0] - im.width / 2, 'py': pivot[1] - im.height / 2}
    ships = [Image.open(os.path.join(GEN, 'player_v9_%s.png' % n)).convert('RGBA') for n in ('s0', 's0_light_veins', 's1', 's2')]
    for i, s in enumerate(ships): put('iv_ship%d' % i, s, CORE)
    # the three engine bells: solid runs on the ship's last full row before the tips
    a = np.asarray(ships[0])[..., 3] > 0; rows = [y for y in range(a.shape[0]) if a[y].any()]; y0 = rows[-2]
    runs, x = [], 0
    while x < a.shape[1]:
        if a[y0, x]:
            x1 = x
            while x < a.shape[1] and a[y0, x]: x += 1
            runs.append((x1, x))
        x += 1
    W, H = ships[0].size
    for i, L in enumerate((11, 8)):
        f = Image.new('RGBA', (W, H + 12))
        for x1, x2 in runs:
            w = max(4, (x2 - x1) - 2); fl = flame(L, w); f.alpha_composite(fl, ((x1 + x2) // 2 - w // 2, y0 + 1))
        put('iv_fl%d' % i, f, CORE)
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print('engines', runs, 'row', y0)
if __name__ == '__main__': main()
