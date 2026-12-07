# Art step 5 follow-up (Dec 6 6:14 PM): the Clot from Pat's Gemini image (art/gen/clot_gemini.png, made from the
# Stage 4 prompt page), put on the art rules. Pat: "expand the color families to capture the detail and pixel placement".
# Gemini drew it as chunky pixels 18.3 px a block, 44 x 44 blocks, so each block becomes one art pixel (no resampling),
# centred on the Clot's old 52 x 52 canvas (same manifest size and hit box):
#   1. Gemini's grid (pitch 18.3, phase 17) found by edge alignment; each block's median colour from its middle
#   2. each block onto a shared ramp by hue, then its nearest step in oklab: graft flesh (flesh_deep, plus the wet
#      highlight step flesh_hi, Dec 6), steel_blue (the staples, the Drone's own steel), olive-gold (the eyes); near-black is the ink #0c0e12
#   3. the 1 px ink outline all round; the olive-gold glow layer as family.py makes it
#   python3 tools/art/s4/gemini_clot.py OUTDIR      (art/pixel: writes st_clot, st_clot_glow and their manifest entries)
import json, os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..'))
from onramps import R, oklab
import family as F
SRC = os.path.join(ROOT, 'art', 'gen', 'clot_gemini.png')
PITCH, PHASE, W = 18.3, 17.0, 52
OUTLINE = (12, 14, 18)
FLESH = R['flesh_deep'] + R['flesh_hi']
STEEL, OLIVE = R['steel_blue'], R['olive']   # the staples: the Drone's blue steel, as Gemini drew them

def blocks():
    a = np.array(Image.open(SRC).convert('RGB')).astype(int)
    n = int((a.shape[0] - PHASE) // PITCH)
    out = np.zeros((n, n, 3), int); op = np.zeros((n, n), bool)
    for j in range(n):
        for i in range(n):
            y0, x0 = PHASE + j * PITCH, PHASE + i * PITCH
            b = a[int(y0 + PITCH * .3):int(y0 + PITCH * .7), int(x0 + PITCH * .3):int(x0 + PITCH * .7)].reshape(-1, 3)
            r, g, bb = out[j, i] = np.median(b, 0)
            op[j, i] = not (r > 150 and bb > 150 and g < 110)
    ys, xs = np.nonzero(op)
    return out[ys.min():ys.max() + 1, xs.min():xs.max() + 1], op[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def nearest(ramp, lab):
    pl = oklab(np.array(ramp, float)); d = ((lab[:, None] - pl[None]) * np.array([2.0, 1, 1])) ** 2
    return np.array(ramp)[d.sum(-1).argmin(1)]

def to_rules(rgb):
    lab = oklab(rgb.reshape(-1, 3).astype(float)); L, A, B = lab.T
    out = np.zeros((len(L), 3), int)
    ink = (L < 0.165) & (np.hypot(A, B) < 0.035)
    olive = ~ink & (B > 0.035) & (A < 0.02)
    steel = ~ink & ~olive & (B < -0.02) & (A < 0.03)
    red = ~ink & ~olive & ~steel
    out[ink] = OUTLINE
    out[olive] = nearest(OLIVE, lab[olive]); out[steel] = nearest(STEEL, lab[steel]); out[red] = nearest(FLESH, lab[red])
    return out.reshape(rgb.shape)

def outline(a):
    op = a[..., 3] > 0; o = a.copy(); h, w = op.shape
    for y in range(h):
        for x in range(w):
            if not op[y, x] or tuple(a[y, x, :3]) == OUTLINE: continue
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < h and 0 <= xx < w and not op[yy, xx]: o[yy, xx] = (*OUTLINE, 255)
    return o

def clot():
    rgb, op = blocks(); h, w = op.shape
    a = np.zeros((W, W, 4), np.uint8); oy, ox = (W - h) // 2, (W - w) // 2
    a[oy:oy + h, ox:ox + w, :3] = to_rules(rgb); a[oy:oy + h, ox:ox + w, 3] = op * 255
    return outline(a)

if __name__ == '__main__':
    out = sys.argv[1]; px = clot()
    mp = os.path.join(out, 'manifest.json'); man = json.load(open(mp)) if os.path.exists(mp) else {}
    class C: pass
    cv = C(); cv.px, cv.w, cv.h = px, W, W
    F.save(out, 'st_clot', cv, 2.6, man)
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print('st_clot', len({tuple(c) for c in px[px[..., 3] > 0][:, :3]}), 'colours')
