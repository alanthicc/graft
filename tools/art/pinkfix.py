# Rule 6 (enemy bullets are the brightest thing and keep their colours to themselves), Dec 7 art pass: the graft
# highlight #ffc0c4 (possessed.py's top flesh step, on the Root, First Graft, drones, leeches and more) sat 0.033 OKLab
# from the pink orb bullets' highlight #ffc6dd. It becomes the flesh family's own wet highlight #ffb0b8 (0.061 away, a
# touch darker). An exact colour swap, so running it again changes nothing.
# usage: python3 tools/art/pinkfix.py
import glob, os
import numpy as np
from PIL import Image
SWAP = {(0xff, 0xc0, 0xc4): (0xff, 0xb0, 0xb8)}
root = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'pixel')
for p in sorted(glob.glob(os.path.join(root, '*.png'))):
    im = Image.open(p); a = np.asarray(im.convert('RGBA')).copy(); n = 0
    for f, t in SWAP.items():
        m = (a[..., 3] > 0) & np.all(a[..., :3] == f, -1); a[m, :3] = t; n += int(m.sum())
    if n: Image.fromarray(a, 'RGBA').save(p, optimize=True); print(os.path.basename(p), n)
