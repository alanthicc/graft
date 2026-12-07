# Art step 5 follow-up (Dec 6 6:17 PM): Pat's second Gemini Pustule (art/gen/pustule_gemini2.png, from the Stage 4
# prompt page), put on the art rules. Gemini drew it as chunky pixels about 7.2 px a block, each frame about 60 blocks across,
# so each block becomes one art pixel (no resampling; shrinking it to the old 36 px turned the bubbles to speckle):
#   1. Gemini's grid found by edge alignment; each block's median colour from its middle
#   2. each block onto a shared ramp by hue, then its nearest step in oklab: graft flesh (flesh_deep + flesh_hi) for the
#      rim, steel_blue for the staples, bone (Dec 6) and olive-gold for the bubbles and the burst light; ink #0c0e12
#   3. each frame cut as a square round its body's centre on a 64 x 64 canvas, the 1 px ink outline all round
#   python3 tools/art/s4/gemini_pustule.py OUTDIR      (art/pixel: writes s4_pus0-3 and their manifest entries)
import json, os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(HERE, '..'))
from onramps import R, oklab
SRC = os.path.join(ROOT, 'art', 'gen', 'pustule_gemini2.png')
PY_PITCH, PY, W = 7.14, 2.5, 64
# source x range of each frame, and its own grid across (Gemini's frames don't share one horizontal phase; the image is
# also a touch wider than tall, 7.22 px a block across against 7.14 down)
# (x0, x1, pitch, phase): found by edge alignment, each checked by eye (a wrong phase turns the bubbles to noise)
FRAMES = [(7, 440, 7.22, 6.0), (454, 889, 7.17, 6.38), (903, 1351, 7.20, 6.0), (1352, 1784, 7.24, 4.25)]
OUTLINE = (12, 14, 18)
FLESH, STEEL, CREAM = R['flesh_deep'] + R['flesh_hi'], R['steel_blue'], R['bone'] + R['olive'][3:6]

def grid(x0, x1, px, phx):
    a = np.array(Image.open(SRC).convert('RGB')).astype(int)[:, x0:x1]
    nx, ny = int((a.shape[1] - phx) // px), int((a.shape[0] - PY) // PY_PITCH)
    B = np.zeros((ny, nx, 3), int); O = np.zeros((ny, nx), bool)
    for j in range(ny):
        for i in range(nx):
            y0, xs = PY + j * PY_PITCH, phx + i * px
            blk = a[int(y0 + PY_PITCH * .3):int(y0 + PY_PITCH * .7) + 1, int(xs + px * .3):int(xs + px * .7) + 1].reshape(-1, 3)
            r, g, b = B[j, i] = np.median(blk, 0); O[j, i] = not (r > 150 and b > 150 and g < 110)
    return B, O

def nearest(ramp, lab):
    pl = oklab(np.array(ramp, float)); return np.array(ramp)[(((lab[:, None] - pl[None]) * [2, 1, 1]) ** 2).sum(-1).argmin(1)]

def to_rules(rgb):
    lab = oklab(rgb.reshape(-1, 3).astype(float)); L, A, B = lab.T; out = np.zeros((len(L), 3), int)
    ink = (L < 0.17) & (np.hypot(A, B) < 0.04)
    steel = ~ink & (B < -0.02) & (A < 0.03)
    red = ~ink & ~steel & (A > 0.06)
    cream = ~ink & ~steel & ~red
    out[ink] = OUTLINE; out[steel] = nearest(STEEL, lab[steel]); out[red] = nearest(FLESH, lab[red]); out[cream] = nearest(CREAM, lab[cream])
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

def frames():
    out = []; body = None
    for k, (x0, x1, px, phx) in enumerate(FRAMES):
        sub, op = grid(x0, x1, px, phx)
        if body is None:                               # the rest frame sets the body's centre row for all four
            ys = np.nonzero(op.any(1))[0]; body = (ys.min() + ys.max()) / 2
        cx = op.shape[1] / 2
        a = np.zeros((W, W, 4), np.uint8)
        for y in range(W):
            for x in range(W):
                sy, sx = int(round(body - W / 2 + y + 0.5)), int(round(cx - W / 2 + x + 0.5))
                if 0 <= sy < op.shape[0] and 0 <= sx < op.shape[1] and op[sy, sx]: a[y, x, :3] = sub[sy, sx]; a[y, x, 3] = 255
        m = a[..., 3] > 0; a[m, :3] = to_rules(a[m, :3][None])[0]
        a[[0, -1]] = 0; a[:, [0, -1]] = 0
        out.append(outline(a))
    return out

if __name__ == '__main__':
    out = sys.argv[1]; mp = os.path.join(out, 'manifest.json'); man = json.load(open(mp)) if os.path.exists(mp) else {}
    for i, a in enumerate(frames()):
        Image.fromarray(np.ascontiguousarray(a.repeat(2, 0).repeat(2, 1)), 'RGBA').save(os.path.join(out, f's4_pus{i}.png'))
        man[f's4_pus{i}'] = {'w': W, 'h': W}
        print(f's4_pus{i}', len({tuple(c) for c in a[a[..., 3] > 0][:, :3]}), 'colours')
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
