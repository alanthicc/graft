# Stage 4's Gemini art (Dec 5, Pat's pictures from the Stage 4 prompts page) made ready for the vessel.
# (The cliff wall and wreckage pictures fed the angled flesh cliffs, cut in the Dec 5 rethink; they stay in art/gen.)
#   art/gen/s4_vessel-wall_gemini.png -> s4vwall.png   the artery wall for the vessel, seamless
#   art/gen/s4_valve_gemini.png       -> s4flap.png    the closed valve flap (the game lifts it on the beat)
# Writes to the folder given (default art/pixel) and prints the sizes.
#   python3 tools/art/steel/s4_gemini.py [outdir]
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
GEN = os.path.join(ROOT, 'art', 'gen')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'art', 'pixel')
os.makedirs(OUT, exist_ok=True)

def calm(a, k=0.86, sat=0.85):
    # a touch darker and less saturated than Gemini paints, so bullets stay the brightest thing on screen
    g = a.mean(2, keepdims=True)
    return np.clip((g + (a - g) * sat) * k, 0, 255)

def seamless(a, blend):
    # cross-fade the last `blend` columns into the first, so the strip tiles
    w = a.shape[1] - blend
    out = a[:, :w].copy()
    wt = (np.arange(blend) / blend)[None, :, None]
    out[:, :blend] = a[:, :blend] * wt + a[:, w:w + blend] * (1 - wt)
    return out


# ---------- the artery wall ----------
v = np.asarray(Image.open(os.path.join(GEN, 's4_vessel-wall_gemini.png')).convert('RGB')).astype(np.float32)
v = seamless(calm(v, 0.8, 0.8), 160)
vh = 96; vw = int(round(v.shape[1] * vh / v.shape[0]))
vw_im = Image.fromarray(v.astype(np.uint8)).resize((vw, vh), Image.LANCZOS)
vw_im.save(os.path.join(OUT, 's4vwall.png'))
print('s4vwall', vw_im.size)

# ---------- pieces on magenta ----------
def cutouts(name, k, minarea=4000):
    im = np.asarray(Image.open(os.path.join(GEN, name)).convert('RGB')).astype(np.float32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    mag = (r > 170) & (b > 170) & (g < 120) & (np.abs(r - b) < 90)
    body = ndimage.binary_opening(~mag, iterations=2)
    lab, n = ndimage.label(body)
    out = []
    for i, sl in enumerate(ndimage.find_objects(lab)):
        m = lab[sl] == i + 1
        if m.sum() < minarea: continue
        rgb = im[sl].copy()
        # magenta fringe on the edge: pull it toward the piece's dark red
        edge = m & ~ndimage.binary_erosion(m, iterations=2)
        rgb[edge] = np.minimum(rgb[edge], [90, 30, 40])
        rgba = np.dstack([calm(rgb), m * 255]).astype(np.uint8)
        pim = Image.fromarray(rgba, 'RGBA')
        w, h = pim.size
        pim = pim.resize((max(4, round(w * k)), max(4, round(h * k))), Image.LANCZOS)
        al = np.asarray(pim)[..., 3]
        px = np.asarray(pim).copy(); px[..., 3] = np.where(al > 110, 255, 0)
        out.append((sl[0].start, sl[1].start, Image.fromarray(px, 'RGBA')))
    out.sort(key=lambda o: (o[0] // 200, o[1]))
    return [o[2] for o in out]

flaps = cutouts('s4_valve_gemini.png', 0.2)
if flaps:
    # the closed flap is the one on the right
    flaps[-1].save(os.path.join(OUT, 's4flap.png')); print('s4flap', flaps[-1].size)

# list the game's two in the manifest
import json
mp = os.path.join(OUT, 'manifest.json')
if os.path.exists(mp):
    man = json.load(open(mp))
    for k in ('s4vwall', 's4flap'):
        man.pop('s4face', None)
        if os.path.exists(os.path.join(OUT, k + '.png')):
            w, h = Image.open(os.path.join(OUT, k + '.png')).size; man[k] = {'w': w, 'h': h}
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
