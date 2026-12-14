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
def shrink(arr, w, gain, h=None):
    im = Image.fromarray(arr.astype(np.uint8), 'RGBA')
    h = h or round(im.height * w / im.width)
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
# Dec 13 2:39 PM (Pat: "get the spire to scroll at a bit of an angle"): the same loop leaned TETH_LEAN degrees, made at
# full size and then shrunk (no rotation in the game). Three loops stacked, only the middle one kept, so copies laid
# end to end along the lean join without a seam. The game steps copies by TETH_V and centres each at TETH_C
# (written to src/game/16b3-teth-data.js).
TETH_LEAN = 13
def premul(a): p = a.copy(); p[..., :3] *= p[..., 3:] / 255; return p
L = loop.shape[0]; st = np.concatenate([loop, loop, loop]); st[:L - 2, :, 3] = 0; st[2 * L + 2:, :, 3] = 0
st = premul(st)
rot = np.asarray(Image.fromarray(st.astype(np.uint8), 'RGBA').rotate(-TETH_LEAN, Image.BICUBIC, expand=True)).astype(np.float32)
cy, cx = rot.shape[0] / 2, rot.shape[1] / 2
ys, xs = np.nonzero(rot[..., 3] > 0); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
rot = rot[y0:y1, x0:x1]; cy -= y0; cx -= x0
f = TETH_W / loop.shape[1]
w = round(rot.shape[1] * f); h = round(rot.shape[0] * f)
sm = np.asarray(Image.fromarray(rot.astype(np.uint8), 'RGBA').resize((w, h), Image.LANCZOS)).astype(np.float32)
A = sm[..., 3:] / 255; c = np.where(A > 0.01, sm[..., :3] / np.maximum(A, 0.01), 0) * GAIN_T
A = np.where(A < 0.12, 0, np.clip((A - 0.12) / 0.6, 0, 1))
put('bio_tethA', quant(np.dstack([np.clip(c, 0, 255), A * 255]).astype(np.uint8), 64))
th = np.radians(TETH_LEAN); Lp = L * f
open(os.path.join(ROOT, 'src/game/16b3-teth-data.js'), 'w').write(
  '// written by tools/art/fx/s2_layers_cut.py: the leaned tether copy steps by TETH_V and is centred at TETH_C (art px)\n'
  f'const TETH_V = [{-Lp * np.sin(th):.3f}, {Lp * np.cos(th):.3f}], TETH_C = [{cx * w / rot.shape[1]:.2f}, {cy * h / rot.shape[0]:.2f}];\n')
print('lean', TETH_V if False else (round(-Lp*np.sin(th),2), round(Lp*np.cos(th),2)))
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
DEB_F, DEB_SPIN_MAX = 24, 40000          # turn frames per tumbling piece; pieces bigger than this (source px) don't tumble
D = key(DEB); m = ndimage.binary_dilation(D[..., 3] > 40, iterations=4)
lab, n = ndimage.label(m); objs = [o for o in ndimage.find_objects(lab) if (o[0].stop - o[0].start) * (o[1].stop - o[1].start) > 1500]
objs.sort(key=lambda o: (o[0].start // 200, o[1].start))
for i, o in enumerate(objs):
    k = lab[o][lab[o] > 0]; lid = np.bincount(k).argmax()
    cut = D[o].copy(); cut[..., 3] *= (lab[o] == lid)
    put(f'bio_deb{i:02d}', quant(shrink(cut, max(6, 2 * round(cut.shape[1] * 0.16)), GAIN_D, max(6, 2 * round(cut.shape[0] * 0.16))), 40))
    # Dec 13 2:39 PM (Pat: "more dynamic floating directions for the debris"): turn frames, made at full size then shrunk
    # the same way, so pieces tumble with no rotation in the game. Frame 0 is the piece above.
    # Dec 13 6:50 PM (Pat: "the pieces that are turning need more turning frames, they look a little odd when they
    # rotate"): only the smaller pieces tumble now, with a frame every 15 degrees (was 45), and every frame is cut
    # square around the same turning centre at an even size, so the piece no longer hops as it turns. The big pieces
    # drift without turning (heavy, and their frames would not fit in the page).
    for f in os.listdir(OUT):
        if f.startswith(f'bio_deb{i:02d}r'): os.remove(os.path.join(OUT, f)); man.pop(f[:-4], None)
    if cut.shape[0] * cut.shape[1] > DEB_SPIN_MAX: continue
    pad = np.pad(cut, ((60, 60), (60, 60), (0, 0)))
    for r in range(1, DEB_F):
        rr = np.asarray(Image.fromarray(premul(pad).astype(np.uint8), 'RGBA').rotate(r * 360 / DEB_F, Image.BICUBIC, expand=True)).astype(np.float32)
        a_ = rr[..., 3:] / 255; rr[..., :3] = np.where(a_ > 0.01, rr[..., :3] / np.maximum(a_, 0.01), 0)
        ys, xs = np.nonzero(rr[..., 3] > 8); cy, cx = rr.shape[0] / 2, rr.shape[1] / 2
        hy = int(np.ceil(max(cy - ys.min(), ys.max() + 1 - cy))); hx = int(np.ceil(max(cx - xs.min(), xs.max() + 1 - cx)))
        rr = rr[int(cy) - hy:int(cy) + hy, int(cx) - hx:int(cx) + hx]
        w = max(6, 2 * round(rr.shape[1] * 0.16)); h = max(6, 2 * round(rr.shape[0] * 0.16))
        put(f'bio_deb{i:02d}r{r}', quant(shrink(rr, w, GAIN_D, h), 40))
json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
