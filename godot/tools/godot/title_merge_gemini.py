# Title painting (ink_column.webp): set Gemini's repainted claw joints (Pat, Dec 27) into the full-size painting.
# usage: python3 title_merge_gemini.py ink_column.webp gemini.png out.webp
# Set Gemini's two repainted joints into the full-size title painting, in its three flat tones, and leave every other pixel as it was.
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
orig_p, gem_p, out_p = sys.argv[1], sys.argv[2], sys.argv[3]
o = Image.open(orig_p).convert('RGBA')
W, H = o.size
g = Image.open(gem_p).convert('RGB')
red_bg = Image.new('RGB', o.size, (200, 22, 29)); red_bg.paste(o, (0, 0), o)
O = np.asarray(red_bg).astype(float)
Gb = np.asarray(g.resize((W, H), Image.LANCZOS)).astype(float)
d = np.abs(nd.gaussian_filter(Gb, (3, 3, 0)) - nd.gaussian_filter(O, (3, 3, 0))).max(2)
k = W / g.size[0]
zone = np.zeros((H, W), bool)
for x0, y0, x1, y1 in [(225, 500, 405, 605), (400, 545, 545, 690)]:
    zone[int(y0 * k):int(y1 * k), int(x0 * k):int(x1 * k)] = True
ch = (d > 40) & zone
ch = nd.binary_dilation(nd.binary_closing(ch, iterations=4), iterations=10) & zone
pal = np.array([[233, 227, 213], [10, 7, 8], [199, 19, 25]], float)
dist = ((Gb[..., None, :] - pal[None, None]) ** 2).sum(-1)
cls = dist.argmin(-1)
A = np.asarray(o).copy()
A[ch & (cls == 0)] = (233, 227, 213, 255)
A[ch & (cls == 1)] = (10, 7, 8, 255)
A[ch & (cls == 2)] = (10, 7, 8, 0)
# lone specks from the hard split
for c in (0, 1):
    m = ch & (cls == c)
    lab, n = nd.label(m)
    sz = nd.sum(m, lab, range(1, n + 1))
    small = np.isin(lab, [i + 1 for i in range(n) if sz[i] < 6])
    if small.any():
        idx = nd.distance_transform_edt(small, return_distances=False, return_indices=True)
        A[small] = A[idx[0][small], idx[1][small]]
Image.fromarray(A, 'RGBA').save(out_p, lossless=True)
print('pixels replaced', int(ch.sum()), 'of', W * H)
