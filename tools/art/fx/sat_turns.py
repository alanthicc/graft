# GRAFT: turn frames for the Heliostat's mirror dishes (Dec 7 art rule cleanup; guide rule 1: anything that turns
# uses turn frames made at art size, never free canvas rotation). Writes st_hs_sat_r0..r31 (+ _glow), 1/32 of a turn
# apart, from st_hs_sat: the dish is turned on the art grid (1 art px = 2 png px) by an 8x nearest upscale, a nearest
# turn and a centre sample back down, so every frame keeps the dish's own colours. drawHeliostat picks the nearest
# frame and draws it upright.
#   python3 tools/art/fx/sat_turns.py
import os, json
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
PIX = os.path.join(ROOT, 'art', 'pixel'); N = 32; U = 8

INK = np.array([12, 14, 18, 255], np.uint8)

def tidy(arr, glow=False):
    """after a turn: drop stray single art px, then close the 1 px ink outline (guide rule 3)"""
    op = arr[..., 3] > 0
    n4 = lambda m: (np.roll(m, 1, 0).astype(int) + np.roll(m, -1, 0) + np.roll(m, 1, 1) + np.roll(m, -1, 1))
    arr[op & (n4(op) <= 1)] = 0; op = arr[..., 3] > 0
    if glow: return arr
    ink = op & np.all(arr[..., :3] == INK[:3], -1)
    edge = op & ~ink & (n4(op) < 4)                                             # coloured px touching the outside
    out = ~op & (n4(edge) > 0)
    arr[out] = INK
    return arr

def turn(im, deg, side, glow=False):
    a = im.resize((im.width // 2, im.height // 2), Image.NEAREST)            # art grid (png is 2x)
    big = a.resize((a.width * U, a.height * U), Image.NEAREST).rotate(-deg, Image.NEAREST, expand=True)
    S = side * U; c = Image.new('RGBA', (S, S)); c.paste(big, ((S - big.width) // 2, (S - big.height) // 2))
    arr = np.asarray(c)[U // 2::U, U // 2::U].copy()                           # centre sample of each art px
    arr = tidy(arr, glow)
    out = Image.fromarray(np.ascontiguousarray(arr), 'RGBA')
    return out.resize((side * 2, side * 2), Image.NEAREST)

if __name__ == '__main__':
    man_p = os.path.join(PIX, 'manifest.json'); man = json.load(open(man_p))
    for base in ('st_hs_sat', 'st_hs_sat_glow'):
        im = Image.open(os.path.join(PIX, base + '.png')).convert('RGBA')
        side = int(np.ceil(np.hypot(im.width, im.height) / 2)) + 2           # art px, room for any turn
        per = man[base]['w'] / im.width                                         # game units per png px
        for f in range(N):
            k = base.replace('st_hs_sat', 'st_hs_sat_r%d' % f)
            turn(im, f * 360 / N, side, base.endswith('_glow')).save(os.path.join(PIX, k + '.png'))
            man[k] = {'w': side * 2 * per, 'h': side * 2 * per, 'px': 0, 'py': 0}
    json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
    print('wrote', 2 * N, 'frames')
