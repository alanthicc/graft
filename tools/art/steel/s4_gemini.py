# Stage 4's Gemini art (Dec 5, Pat's pictures from the Stage 4 prompts page) made ready for the angled view.
#   art/gen/s4_cliff-wall_gemini.png  -> s4face.png   the cliff wall, seamless left to right, the rim at the top row,
#                                                        rows = height below the rim (FACE_ROWS rows for the full drop)
#   art/gen/s4_wreckage_gemini.png    -> art/gen/s4parts/s4junk_0..n   pieces of the swallowed fleet, cut off magenta
#                                        (s4_wreck.py stamps them into the angled land tops)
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
FACE_ROWS = 128            # texture rows for the full drop from the high mesa to the sea (104 height units)
JUNK_K = 0.26              # wreckage pieces at game size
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

# ---------- the cliff wall ----------
a = np.asarray(Image.open(os.path.join(GEN, 's4_cliff-wall_gemini.png')).convert('RGB')).astype(np.float32)
hh, ww, _ = a.shape
white = a.min(2) > 225
# the rim: per column, the first row that isn't the white sky; fill the sky with the lip's own colour, then cut
# the strip at the lowest of those rows' typical depth so the rim is the top row
rim = np.argmax(~white, axis=0)
top = int(np.percentile(rim, 90))
for x in range(ww):
    r = rim[x]
    if r > top: a[top:r, x] = a[min(hh - 1, r + 2), x]
a = a[top:]
hh = a.shape[0]
# the foot: Gemini drew grey cobbles; sink the last fifth into wet shadow
foot0 = int(hh * 0.8)
fall = np.clip((np.arange(hh) - foot0) / (hh - foot0), 0, 1)[:, None, None]
shadow = np.array([22, 6, 12], np.float32)
blur = np.asarray(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32)
a = a * (1 - fall) + (blur * 0.35 + shadow * 0.65) * fall
a = seamless(calm(a), 160)
h2 = FACE_ROWS; w2 = int(round(a.shape[1] * h2 / a.shape[0]))
face = Image.fromarray(a.astype(np.uint8)).resize((w2, h2), Image.LANCZOS)
face.save(os.path.join(OUT, 's4face.png'))
print('s4face', face.size)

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

PARTS = os.path.join(GEN, 's4parts'); os.makedirs(PARTS, exist_ok=True)
junk = cutouts('s4_wreckage_gemini.png', JUNK_K)
for i, p in enumerate(junk):
    p.save(os.path.join(PARTS, 's4junk_%d.png' % i))
print('s4junk', len(junk), [p.size for p in junk])

flaps = cutouts('s4_valve_gemini.png', 0.2)
if flaps:
    # the closed flap is the one on the right
    flaps[-1].save(os.path.join(OUT, 's4flap.png')); print('s4flap', flaps[-1].size)

# list the game's three in the manifest
import json
mp = os.path.join(OUT, 'manifest.json')
if os.path.exists(mp):
    man = json.load(open(mp))
    for k in ('s4face', 's4vwall', 's4flap'):
        if os.path.exists(os.path.join(OUT, k + '.png')):
            w, h = Image.open(os.path.join(OUT, k + '.png')).size; man[k] = {'w': w, 'h': h}
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
