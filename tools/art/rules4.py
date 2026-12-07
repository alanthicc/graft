# GRAFT art rule cleanup, Stage 4 (Dec 7, Pat picked it 3:07 PM). Guide rule 6: cyan is the player's, gold is pickups'.
# - The First Graft's teal and pale-blue lights (shared cyan and sky steps, hue 210-240) sat on player cyan: they go to
#   the stage's bile glow, the same lights the borrowed jets wear on Stage 4.
# - The olive trim's top two steps (#f4ea9c, #d6c458) sat 0.06 OKLab from pickup gold: the highlight goes to pale
#   foam #d0cda7 and the bright step to #bfaf46 (0.085 and 0.12 away). Choir, First Graft hull and the Stage 4 skins.
# In place, once.   python3 tools/art/rules4.py
import os, sys, glob, re
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import stage_skin as SK
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
TRIM = {hx('#f4ea9c'): hx('#d0cda7'), hx('#d6c458'): hx('#bfaf46')}

def fg(c, glow=False):
    if c in TRIM: return TRIM[c]
    L, C, h = SK._lch(c)
    if 205 <= h <= 245 and C > 0.06: return SK._by_L(SK.S4_BILE, L)
    return c

if __name__ == '__main__':
    files = glob.glob(os.path.join(SK.PIX, 'st_fg_*.png')) + glob.glob(os.path.join(SK.PIX, 'st_ch_*.png')) + \
            glob.glob(os.path.join(SK.PIX, '*_st4*.png'))
    n = 0
    for p in sorted(files):
        k = os.path.basename(p)[:-4]
        fn = fg if k.startswith('st_fg_') else (lambda c, g=False: TRIM.get(c, c))
        px = np.asarray(Image.open(p).convert('RGBA')).copy(); a = px[..., 3] > 0; ch = False
        for c in map(tuple, np.unique(px[a][:, :3], axis=0)):
            c = tuple(int(x) for x in c); d = fn(c, k.endswith('_glow'))
            if d != c: px[a & np.all(px[..., :3] == c, -1), :3] = d; ch = True
        if ch: Image.fromarray(px, 'RGBA').save(p); n += 1
    print('changed', n, 'sprites')
