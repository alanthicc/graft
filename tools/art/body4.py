# Stage 4, the body's defences (Dec 7): Stage 4's own pieces on the First Graft's colours.
# 1. The Choir: its blue steel goes to the First Graft's neutral grey and its glow from pickup-gold yellow to the
#    stage's bile (stage_skin.s4_map; its olive trim and flesh stay). The throat revamp waits for Gemini.
# 2. The First Graft's hull lights: pickup gold #ffd040 to the Choir's olive.
# Run once on the finished sprites; it is a no-op on sprites already done.
#   python3 tools/art/body4.py
import glob, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stage_skin as SK
PIX = SK.PIX
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))

def recolour(f, fn):
    im = Image.open(f).convert('RGBA'); px = np.asarray(im).copy(); a = px[..., 3] > 0; hit = False
    for c in map(tuple, np.unique(px[a][:, :3], axis=0)):
        t = fn(c)
        if t != c: px[a & np.all(px[..., :3] == c, -1), :3] = t; hit = True
    if hit: Image.fromarray(px, 'RGBA').save(f, optimize=True)
    return hit

def main():
    n = 0
    for f in sorted(glob.glob(os.path.join(PIX, 'st_ch_*.png'))):
        g = f.endswith('_glow.png')
        n += recolour(f, lambda c, g=g: SK.s4_map(c, g))
    OL = {hx('#ffd040'): hx('#d6c458')}
    for f in sorted(glob.glob(os.path.join(PIX, 'st_fg_hull*.png'))):
        n += recolour(f, lambda c: OL.get(c, c))
    print(n, 'sprites changed')

if __name__ == '__main__':
    main()
