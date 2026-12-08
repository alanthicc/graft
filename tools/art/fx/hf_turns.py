# GRAFT, Dec 7 (Halberd scene): turn frames for the three Halberd ships (guide rule 1: anything that turns uses turn
# frames made at art size, never free canvas rotation). The ships keep their noses on you and twirl, and at 1.5x the
# old size free rotation showed as uneven pixels. Writes st_hf_{v}_r0..r31 (+ _glow), 1/32 of a turn apart, from
# st_hf_{v} with sat_turns.turn (nearest turn on the art grid, strays dropped, ink outline closed).
#   python3 tools/art/fx/hf_turns.py      (after halberd_scene.py)
import os, json
import numpy as np
from PIL import Image
from sat_turns import turn, PIX, N
def save_exact(im, path):
    """an exact palette PNG when the frame has 256 colours or fewer (about half the bytes), else plain RGBA"""
    a = np.array(im); cols, inv = np.unique(a.reshape(-1, 4), axis=0, return_inverse=True)
    if len(cols) > 256: im.save(path, optimize=True); return
    p = Image.fromarray(inv.reshape(a.shape[:2]).astype(np.uint8), 'P'); p.putpalette(cols[:, :3].flatten().tolist())
    p.save(path, optimize=True, transparency=bytes(cols[:, 3].tolist()))

man_p = os.path.join(PIX, 'manifest.json'); man = json.load(open(man_p))
for v in range(3):
    for base in (f'st_hf_{v}', f'st_hf_{v}_glow'):
        im = Image.open(os.path.join(PIX, base + '.png')).convert('RGBA')
        side = int(np.ceil(np.hypot(im.width, im.height) / 2)) + 2
        per = man[base]['w'] / im.width
        for f in range(N):
            k = f'st_hf_{v}_r{f}' + ('_glow' if base.endswith('_glow') else '')
            save_exact(turn(im, f * 360 / N, side, base.endswith('_glow')), os.path.join(PIX, k + '.png'))
            man[k] = {'w': side * 2 * per, 'h': side * 2 * per, 'px': 0, 'py': 0}
json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
print('wrote', 6 * N, 'frames')
