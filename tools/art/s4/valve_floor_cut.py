# Turn Pat's Gemini Valve floor (Dec 5, art/gen/s4_valvefloor_gemini.png) into the vessel's floor tile.
# Usage: python3 tools/art/s4/valve_floor_cut.py art/gen/s4_valvefloor_gemini.png art/pixel
# Shrinks the whole picture to TW game units across (the widest the floor ever opens), dims the gold vein and the
# whole floor so bullets stay the brightest thing, and crossfades the bottom over the top so it repeats down the vessel.
import sys, json
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
TW, K = 288, 40
im = Image.open(src).convert('RGB')
th = round(im.height * TW / im.width)
a = np.asarray(im.resize((TW, th + K), Image.LANCZOS)).astype(np.float32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
lum = r * 0.3 + g * 0.59 + b * 0.11
gold = np.clip((g - b - 8) / 30, 0, 1) * np.clip((lum - 55) / 50, 0, 1)    # the vein's pale gold light
a *= (1 - 0.4 * gold)[..., None]
a *= 0.74                                                                   # darker overall: a quiet floor
s = (lambda u: u * u * (3 - 2 * u))(np.arange(K) / K)
o = a[:th].copy(); o[:K] = a[th:] * (1 - s[:, None, None]) + a[:K] * s[:, None, None]
q = Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).quantize(96, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
q.save(f'{out}/s4vfloor2.png', optimize=True)
man = json.load(open(f'{out}/manifest.json'))
man['s4vfloor2'] = {'w': TW, 'h': th}
json.dump(man, open(f'{out}/manifest.json', 'w'), indent=1)
print('ok', TW, th)
