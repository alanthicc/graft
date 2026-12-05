# The Pike's bare jet: Pat's dart (art/gen/ship_pike_jet_sharp.png, his Gemini jet with the nose sharpened) repainted
# in gunmetal with deep gold panels. Dec 4 8:41 PM, Pat: the bronze still read as mud and showed black splotches.
# The splotches were the source's own black inner lines and shadows, broken up by the shrink; now only the outline
# (black pixels within 2 px of the edge) stays ink and inner black becomes a dark hull seam.
# Writes art/gen/ship_pike_jet_painted.png, which pike.py shrinks into pk_ship. Run from the repo root.
import os, colorsys, numpy as np
from PIL import Image
from scipy import ndimage as nd
GEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'art', 'gen')
def paint(a, hue=212, sat=0.14, L0=0.06, LK=1.2, GL=0.5, GH=36, GS=0.55):
    out = a.copy(); op = a[..., 3] > 0
    edge = nd.binary_dilation(~op, iterations=2)
    for y, x in zip(*np.nonzero(op)):
        r, g, b = a[y, x, :3] / 255; h, l, s = colorsys.rgb_to_hls(r, g, b); hd = h * 360
        if (hd > 300 or hd < 15) and s > 0.4 and r > 0.5 and l > 0.3: continue      # the pink core
        if l < 0.085:
            if edge[y, x]: continue                                                   # the outline stays ink
            l = 0.10                                                                  # inner black: a dark seam
        if 20 < hd < 60 and s > 0.35 and l > 0.3: l2 = (L0 + l * LK) * GL; h2, s2 = GH, GS   # deep gold panels
        else: l2 = L0 + l * LK; h2, s2 = hue, sat                                     # gunmetal hull
        out[y, x, :3] = np.array(colorsys.hls_to_rgb(h2 / 360, min(0.82, l2), s2)) * 255
    return out
if __name__ == '__main__':
    a = np.array(Image.open(os.path.join(GEN, 'ship_pike_jet_sharp.png')).convert('RGBA'))
    Image.fromarray(paint(a)).save(os.path.join(GEN, 'ship_pike_jet_painted.png'))
