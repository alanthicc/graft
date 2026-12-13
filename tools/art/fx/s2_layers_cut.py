# Dec 13 (Pat's Gemini prompts 3 and 4: bone tether spine + four overgrown satellites, and a sheet of close debris, all on
# magenta) -> bio Stage 2 middle and near layers.
# Keys the magenta out (alpha from the distance to magenta, colour unmixed so no pink fringe), loops the spine top to
# bottom at the row that best matches its top, shrinks with a filter to art size and darkens so it sits under the bullets.
# Writes bio_teth (spine loop), bio_sat0..3 and bio_deb00.., doubled like every art/pixel sprite.
import os, sys, json, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SRC = os.path.join(ROOT, 'art/gen/bioarmour/s2_tether_sats_gemini_v1.png')
OUT = os.path.join(ROOT, 'art/pixel'); PREV = sys.argv[1] if len(sys.argv) > 1 else None
TETH_W, SAT_W, GAIN_T, GAIN_S = 150, (78, 96, 84, 90), 0.62, 0.66
def key(path):
  a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
  MAG = np.array([250, 1, 250], np.float32)
  d = np.sqrt(((a - MAG) ** 2).sum(-1))
  al = np.clip((d - 40) / 90, 0, 1)
  # unmix: c = (obs - (1 - a) * magenta) / a
  rgb = np.where(al[..., None] > 0.02, (a - (1 - al[..., None]) * MAG) / np.maximum(al[..., None], 0.02), 0)
  rgb = np.clip(rgb, 0, 255)
  # what is left of the magenta (thin strands are mostly fringe): pull red/blue down toward green where blue and red both beat green
  ex = np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1]
  fix = ex > 6                                   # anywhere: no real material here has both red and blue over green
  rgb[fix, 0] -= ex[fix] * 0.95; rgb[fix, 2] -= ex[fix] * 0.95
  return np.dstack([np.clip(rgb, 0, 255), al * 255])
rgba = key(SRC)
def shrink(arr, w, gain):
    im = Image.fromarray(arr.astype(np.uint8), 'RGBA')
    h = round(im.height * w / im.width)
    # premultiply for a clean filtered shrink
    p = arr.copy(); p[..., :3] *= p[..., 3:] / 255
    s = np.asarray(Image.fromarray(p.astype(np.uint8), 'RGBA').resize((w, h), Image.LANCZOS)).astype(np.float32)
    A = s[..., 3:] / 255
    c = np.where(A > 0.01, s[..., :3] / np.maximum(A, 0.01), 0) * gain
    A = np.where(A < 0.12, 0, np.clip((A - 0.12) / 0.6, 0, 1))      # hard-ish edge on the art grid
    return np.dstack([np.clip(c, 0, 255), A * 255]).astype(np.uint8)
def quant(arr, n):
    rgb = Image.fromarray(arr[..., :3], 'RGB').quantize(n, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
    return np.dstack([np.asarray(rgb), arr[..., 3]])
man_p = os.path.join(OUT, 'manifest.json'); man = json.load(open(man_p))
def put(k, arr):
    im = Image.fromarray(arr, 'RGBA'); im.resize((im.width * 2, im.height * 2), Image.NEAREST).save(os.path.join(OUT, k + '.png'), optimize=True)
    man[k] = {'w': im.width, 'h': im.height}
    if PREV: im.save(os.path.join(PREV, k + '.png'))
    print(k, im.size)
# spine: columns 40..354, loop at the row that best repeats its top band
S = rgba[:, 40:354]; B = 48
best = min(range(500, S.shape[0] - B), key=lambda r: np.abs(S[r:r + B, :, :3] - S[:B, :, :3]).mean())
loop = S[:best + B].copy()
w = np.linspace(0, 1, B)[:, None, None]
loop[best:best + B] = loop[best:best + B] * (1 - w) + S[:B] * w      # last band fades into the top band
loop = loop[B:]                                                        # now rows wrap: the end leads into row B
print('spine loop rows', best, '->', loop.shape[0])
put('bio_teth', quant(shrink(loop, TETH_W, GAIN_T), 64))
# satellites: right half, grouped by a generous dilation so the strands stay with their craft
R = rgba[:, 370:]; m = ndimage.binary_dilation(R[..., 3] > 20, iterations=14)
lab, n = ndimage.label(m); objs = sorted(ndimage.find_objects(lab), key=lambda s: s[0].start)
objs = [o for o in objs if (o[0].stop - o[0].start) > 80][:4]
for i, o in enumerate(objs):
    cut = R[o].copy(); cut[..., 3] *= (lab[o] == lab[o][lab[o] > 0][0])
    put(f'bio_sat{i}', quant(shrink(cut, SAT_W[i], GAIN_S), 48))
# close debris: every piece on the sheet, shrunk to about a third (near the camera, so big), much darker so the near
# layer never competes with the bullets
DEB = os.path.join(ROOT, 'art/gen/bioarmour/s2_debris_gemini_v1.png'); GAIN_D = 0.48
D = key(DEB); m = ndimage.binary_dilation(D[..., 3] > 40, iterations=4)
lab, n = ndimage.label(m); objs = [o for o in ndimage.find_objects(lab) if (o[0].stop - o[0].start) * (o[1].stop - o[1].start) > 1500]
objs.sort(key=lambda o: (o[0].start // 200, o[1].start))
for i, o in enumerate(objs):
    k = lab[o][lab[o] > 0]; lid = np.bincount(k).argmax()
    cut = D[o].copy(); cut[..., 3] *= (lab[o] == lid)
    put(f'bio_deb{i:02d}', quant(shrink(cut, max(12, round(cut.shape[1] * 0.32)), GAIN_D), 40))
json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
