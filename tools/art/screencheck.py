# Screen colour check (Dec 6, Pat: "make sure the pipeline process is in place so we dont overlook stuff like this").
# Sprites are checked one by one by palcheck.py; this checks what the player actually sees. Give it game frames
# (rendered at 720x1280); it marks in magenta every art pixel whose colour is off all the shared ramps, so a background or
# piece left out of an art step shows up as a magenta patch next to the pieces that were done.
# usage: python3 tools/art/screencheck.py frame.png [frame.png ...]   -> frame_check.png beside each, and the share off-ramp
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from onramps import R, FAM, oklab
from steel.steellib import OUTLINE

TOL = 0.04
pal = oklab(np.array([c for cs in list(R.values()) + list(FAM.values()) for c in cs] + [OUTLINE, (0, 0, 0), (255, 255, 255)], float))

def check(path):
    im = Image.open(path).convert('RGB')
    a = np.asarray(im.resize((im.width // 2, im.height // 2), Image.NEAREST))      # one sample per art pixel
    u, inv = np.unique(a.reshape(-1, 3), axis=0, return_inverse=True)
    d = np.sqrt(((oklab(u.astype(float))[:, None] - pal[None]) ** 2).sum(-1)).min(1)
    off = (d > TOL)[inv.ravel()].reshape(a.shape[:2])
    out = (a * 0.45).astype(np.uint8); out[off] = (255, 0, 200)
    Image.fromarray(out).resize((a.shape[1] * 2, a.shape[0] * 2), Image.NEAREST).save(path[:-4] + '_check.png')
    return off.mean()

if __name__ == '__main__':
    for p in sys.argv[1:]: print(f'{os.path.basename(p)}: {check(p):.0%} of the screen off the shared colours')
