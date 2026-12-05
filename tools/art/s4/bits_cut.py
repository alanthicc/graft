# Cut the wreckage grown into the flesh out of Pat's Gemini sheet (Dec 5: "remove that random wreckage in the flesh and use these assets").
# Usage: python3 tools/art/s4/bits_cut.py art/gen/s4_fleshbits_gemini.png art/pixel
# Keys out the magenta, cleans the pink fringe, splits the sheet into its pieces (each horn on its own) and saves
# s4_bit0.. at 2x game size (game size = SC of the sheet), adding them to manifest.json.
import sys, json
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

src, out = sys.argv[1], sys.argv[2]
SC = 0.32                     # sheet pixels -> game units; Dec 5 Pat: bigger, "their flesh looks too tiny against the background"
A = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
r, g, b = A[..., 0], A[..., 1], A[..., 2]
mag = np.clip((np.minimum(r, b) - g - 60) / 80, 0, 1)            # how magenta a pixel is
alpha = 1 - mag
fg = nd.binary_opening(alpha > 0.5, iterations=2)
alpha = alpha * nd.binary_dilation(fg, iterations=2)
# take the magenta out of the edge pixels, and pull the sheet's pinkish flesh to the crimson of the ground tile
rgb = A.copy()
flesh = np.clip((r - g - 25) / 40, 0, 1)          # reddish, not steel
rgb[..., 2] = b * (1 - flesh) + np.minimum(b, g * 1.05 + 4) * flesh
rgb[..., 1] = g * (1 - 0.15 * flesh)
rgb[..., 0] = r * (1 - 0.1 * flesh)
lab, n = nd.label(nd.binary_dilation(fg, iterations=4))
pieces = []
for i, s in enumerate(nd.find_objects(lab)):
    m = (lab[s] == i + 1)
    if m.sum() < 3000: continue
    pieces.append((s[0].start, s[1].start, s, m))
pieces.sort(key=lambda p: (p[0] // 300, p[1]))
man = json.load(open(f'{out}/manifest.json'))
pieces_q = []
for k in [k for k in man if k.startswith('s4_bit')]: del man[k]
for j, (_, _, s, m) in enumerate(pieces):
    a = alpha[s] * m
    c = rgb[s]
    h, w = a.shape
    # the cable piece's flesh ends are cut square on the sheet: fray them off toward the left and right edges
    if w > 1.6 * h:
        u = np.minimum(np.arange(w), np.arange(w)[::-1])[None, :] / (0.12 * w)
        rng = np.random.default_rng(7)
        noise = np.asarray(Image.fromarray((rng.random((h // 6 + 1, w // 6 + 1)) * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR)) / 255
        a = a * (u + 0.6 * noise - 0.3 > 0.5)
    pm = np.dstack([c * a[..., None], a * 255])       # premultiplied, so the shrink doesn't drag the edge colours in
    W2, H2 = max(2, round(w * SC * 2)), max(2, round(h * SC * 2))
    im = Image.fromarray(np.clip(pm, 0, 255).astype(np.uint8), 'RGBA').resize((W2, H2), Image.LANCZOS)
    q = np.asarray(im).astype(np.float32); aa = q[..., 3:4] / 255
    q[..., :3] = np.where(aa > 0.01, q[..., :3] / np.maximum(aa, 0.01), 0)
    q[..., 3] = np.where(q[..., 3] > 110, 255, 0)  # hard pixel edges
    pieces_q.append(q)
# Dec 5 Pat: "color match the flesh wreckage to the flesh ground". Move the pieces' flesh onto the ground tile's own
# colour spread (mean and spread per channel, measured on the tissue panel of s4flesh.png, veins left out), and sink
# the steel into the same dim red light, so the pieces read as grown in, not stuck on.
tile = np.asarray(Image.open(f'{out}/s4flesh.png').convert('RGB')).astype(np.float32)
tile = tile[:, :tile.shape[1] // 3].reshape(-1, 3)
lum = tile @ [0.3, 0.6, 0.1]
tile = tile[(lum > 12) & (lum < np.percentile(lum, 97))]
mt, st = tile.mean(0), tile.std(0)
fw = lambda q: np.clip((q[..., 0] - q[..., 1] - 25) / 40, 0, 1) * (q[..., 3] > 0)
src_px = np.concatenate([q[..., :3][fw(q) > 0.6] for q in pieces_q])
ms, ss = src_px.mean(0), src_px.std(0) + 1e-3
print('tile', mt.round(1), st.round(1), 'bits', ms.round(1), ss.round(1))
SKIP = {6}   # Dec 5 Pat: "id remove the steel beams" (the girder)
for j, q in enumerate(pieces_q):
    if j in SKIP: continue
    f = fw(q)[..., None]
    moved = (q[..., :3] - ms) / ss * st + mt
    l = (q[..., :3] @ [0.3, 0.6, 0.1])[..., None]
    steel = 0.5 * q[..., :3] + 0.22 * l * (mt / max(1, mt @ [0.3, 0.6, 0.1])) + 0.08 * mt   # dulled, warmed toward the tissue
    q[..., :3] = f * moved + (1 - f) * steel
    # Dec 5 Pat: "more like stickers on a page than a natural part of the background". The flesh thins out into the
    # ground: near the outline its pixels drop away in a ragged dither, and what is left darkens toward the edge.
    inside = q[..., 3] > 0
    dist = nd.distance_transform_edt(inside)
    rng = np.random.default_rng(11 + j)
    fringe = (f[..., 0] > 0.4) & (dist < 6)
    keep = rng.random(dist.shape) < np.clip(dist / 6, 0, 1) ** 0.7 + 0.15
    q[..., 3] = np.where(fringe & ~keep, 0, q[..., 3])
    q[..., :3] *= np.where(f[..., :1] > 0.4, 0.75 + 0.25 * np.clip(dist[..., None] / 6, 0, 1), 1)
    Image.fromarray(np.clip(q, 0, 255).astype(np.uint8), 'RGBA').save(f'{out}/s4_bit{j}.png', optimize=True)
    h2, w2 = q.shape[:2]
    man[f's4_bit{j}'] = {'w': w2 / 2, 'h': h2 / 2}
    print(j, w2 // 2, h2 // 2)
json.dump(man, open(f'{out}/manifest.json', 'w'), indent=1)
