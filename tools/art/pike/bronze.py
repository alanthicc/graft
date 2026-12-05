# The Pike's bare jet in bronze: Pat's dart (art/gen/ship_pike_jet_sharp.png, his Gemini jet with the nose sharpened)
# repainted as warm bronze with its gold panels a step darker than the hull. Dec 4 8:38 PM, Pat: the first paint read as
# "mud", so the hull is lifted and warmed and the gold is no longer near black (it showed as black splotches).
# Writes art/gen/ship_pike_jet_painted.png, which pike.py shrinks into pk_ship. Run from the repo root.
import os, colorsys, numpy as np
from PIL import Image
GEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'art', 'gen')
def bronze(a, L0=0.04, LK=1.2, SH=0.4, GL=0.62, GS=0.6):
    out = a.copy()
    for y, x in zip(*np.nonzero(a[..., 3])):
        r, g, b = a[y, x, :3] / 255; h, l, s = colorsys.rgb_to_hls(r, g, b); hd = h * 360
        if l < 0.085: continue                                         # ink
        if (hd > 300 or hd < 15) and s > 0.4 and r > 0.5: continue      # the pink core
        if 20 < hd < 60 and s > 0.35 and l > 0.3: l2 = (L0 + l * LK) * GL; h2, s2 = 38, GS   # gold panels
        else: l2 = L0 + l * LK; h2, s2 = 27, SH                        # the bronze hull
        out[y, x, :3] = np.array(colorsys.hls_to_rgb(h2 / 360, min(0.8, l2), s2)) * 255
    return out
if __name__ == '__main__':
    a = np.array(Image.open(os.path.join(GEN, 'ship_pike_jet_sharp.png')).convert('RGBA'))
    Image.fromarray(bronze(a)).save(os.path.join(GEN, 'ship_pike_jet_painted.png'))
