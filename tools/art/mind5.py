# GRAFT Stage 5, the mind crystals (Dec 7, colour only; Pat 2:52 PM "just do the color tinting and jets for now").
# The prism, shard, seer and Tesseract were Stage 1 steel blue with pickup-gold trim. Their crystal bodies (the shared
# indigo steps) turn to violet crystal, their steel frames to the same blue-violet plate the borrowed jets wear on
# Stage 5 (stage_skin.S5_PLATE), and the gold trim to the Root's violet glow, so no pickup gold is left on them.
# Red eyes, ink, the Tesseract's own violet and white glints stay. In place, once.
#   python3 tools/art/mind5.py
import os, sys, glob, json, re
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import stage_skin as SK
from onramps import FAM
PIX = SK.PIX
CRYSTAL = [tuple(c) for c in FAM['violet'][2:12]]

def m5(c, glow=False):
    if c == SK.INK: return c
    L, C, h = SK._lch(c)
    if C > 0.07 and (h < 40 or h > 330): return c                    # red eyes and flesh
    if 280 <= h <= 310 and C > 0.06: return c                         # the Tesseract's violet already
    if glow: return SK._by_L(SK.S5_GLOW, L) if C > 0.03 else c
    if L < 0.2 and C < 0.06: return c                                 # ink and near-ink
    if L > 0.95 and C < 0.03: return c
    if 40 <= h <= 115 and C > 0.05: return SK._by_L(SK.S5_GLOW, L)   # gold trim: violet glow
    cool = 180 <= h <= 300
    if cool and C >= 0.08: return SK._by_L(CRYSTAL, L)               # crystal body: violet
    if C < 0.12: return SK._by_L(SK.S5_PLATE, L * 0.9)               # steel frame: blue-violet plate
    return c

# The Root keeps its violet nerve flesh, red eyes and cream teeth; only its fleet-steel clamps (the shared steel blue)
# and its gold bands and veins (pickup gold and the copper beside it) change, the same way.
ROOT_GOLD = {(0x8a, 0x42, 0x0c), (0xf2, 0x9a, 0x2a), (0x9c, 0x66, 0x14), (0xff, 0xcc, 0x6e), (0x57, 0x43, 0x0f),
             (0xff, 0xe0, 0x70), (0xff, 0xf0, 0xc8)}
STEEL = {tuple(c) for c in FAM['steel_blue']}

def mroot(c, glow=False):
    if c in ROOT_GOLD: return SK._by_L(SK.S5_GLOW, SK._lch(c)[0])
    if c in STEEL and not glow: return SK._by_L(SK.S5_PLATE, SK._lch(c)[0] * 0.9)
    return c

if __name__ == '__main__':
    n = 0
    for pre in ('st_prism', 'st_shard', 'st_seer', 'st_tess_', 'st_rt_'):
        for p in sorted(glob.glob(os.path.join(PIX, pre + '*.png'))):
            k = os.path.basename(p)[:-4]
            if re.search(r'_st\d', k): continue
            g = k.endswith('_glow'); px = np.asarray(Image.open(p).convert('RGBA')).copy(); a = px[..., 3] > 0
            ch = False
            for c in map(tuple, np.unique(px[a][:, :3], axis=0)):
                d = (mroot if pre == 'st_rt_' else m5)(tuple(int(x) for x in c), g)
                if d != tuple(int(x) for x in c): px[a & np.all(px[..., :3] == c, -1), :3] = d; ch = True
            if ch: Image.fromarray(px, 'RGBA').save(p); n += 1
    print('recoloured', n, 'sprites')
