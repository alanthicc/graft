# Stage 4, angled view (Dec 5, Pat: "tech as bones"): stamp pieces of the swallowed fleet into the land tops, so hull
# ribs, plates, a hatch and a snapped girder break through the mesas. Run after flesh_cliffs.py --angled and
# s4_gemini.py; it rewrites art/pixel/s4t_*.png in place.
# A piece goes only where it lies wholly on one flat mesa (low or high) with a margin round it, clear of anything that
# glows, and well apart from the others; a soft shadow falls down and to the right.
#   python3 tools/art/steel/s4_wreck.py
import glob, os
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
PIX = os.path.join(ROOT, 'art', 'pixel')
PARTS = os.path.join(ROOT, 'art', 'gen', 's4parts')
N = len(glob.glob(os.path.join(PIX, 's4t_*.png')))
ld = lambda pre, mode: [np.asarray(Image.open(os.path.join(PIX, '%s%d.png' % (pre, c))).convert(mode)) for c in range(N)]
# stack the chunks with the far end of the map on top, as the game sees it
top = np.concatenate(ld('s4t_', 'RGBA')[::-1]).copy()
h = np.concatenate(ld('s4h_', 'L')[::-1])
glow = np.concatenate(ld('s4g_', 'RGBA')[::-1])
L = top.shape[0]
# the cable bundle (piece 4) is left out: its blobs read as litter from above
pieces = [np.asarray(Image.open(os.path.join(PARTS, 's4junk_%d.png' % i)).convert('RGBA')) for i in (0, 1, 2, 3, 5, 6, 7)]
rng = np.random.default_rng(7)
placed = []
for tries in range(8000):
    s = pieces[rng.integers(len(pieces))]
    if rng.random() < 0.5: s = s[:, ::-1]
    hh, ww = s.shape[:2]
    y = int(rng.integers(0, L - hh)); x = int(rng.integers(4, top.shape[1] - ww - 4))
    a = s[..., 3] > 127
    hs = h[y:y + hh, x:x + ww]; tp = top[y:y + hh, x:x + ww, 3] > 127
    if not (tp[a].all() and hs[a].min() >= 80 and hs[a].min() == hs[a].max()): continue
    y0, y1, x0, x1 = max(0, y - 8), min(L, y + hh + 8), max(0, x - 8), min(top.shape[1], x + ww + 8)
    if h[y0:y1, x0:x1].min() != hs[a].min() or glow[y:y + hh, x:x + ww, 3][a].max() > 0: continue
    cy, cx = y + hh / 2, x + ww / 2
    if any(abs(cy - py) < 150 and abs(cx - px) < 120 for py, px in placed): continue
    sh = np.zeros_like(a); sh[3:, 3:] = a[:-3, :-3]; sh &= ~a
    reg = top[y:y + hh, x:x + ww]
    reg[sh, :3] = (reg[sh, :3] * 0.5).astype(np.uint8)
    reg[a, :3] = s[a][:, :3]
    placed.append((cy, cx))
# saved with a palette (the tops hold few colours, so this is all but lossless) and a clear index for the channels,
# which keeps the 13 chunks to well under half their size
def save_pal(a, path):
    q = Image.fromarray(a[..., :3].copy()).quantize(255, method=Image.MEDIANCUT, dither=Image.Dither.NONE)
    idx = np.asarray(q).copy(); idx[a[..., 3] < 128] = 255
    p = Image.fromarray(idx, 'P'); p.putpalette(q.getpalette()[:765] + [0, 0, 0])
    p.save(path, optimize=True, transparency=255)
for c in range(N):
    y1 = L - c * 640
    save_pal(top[y1 - 640:y1], os.path.join(PIX, 's4t_%d.png' % c))
print('s4 wreckage: placed', len(placed), 'pieces in', N, 'chunks')
