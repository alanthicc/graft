# Art step 5 follow-up (Dec 6 6:19 PM): the Diver from Pat's Gemini image (art/gen/diver_gemini.png, from the Stage 4
# prompt page), put on the art rules. Pat: "expand the color range in the color family spectrum if you need to".
# Gemini drew two frames (sucker shut, sucker open and lit) as chunky pixels 13.55 px a block, each about 27 x 61 blocks,
# so each block becomes one art pixel (no resampling), on a 30 x 64 canvas, head up:
#   1. Gemini's grid found by edge alignment (its own phase per frame); each block's median colour from its middle
#   2. each block onto a shared ramp by hue, then its nearest step in oklab: bile green (Dec 6) for the body, steel_blue
#      for the clamp, olive-gold for the sucker light; ink #0c0e12
#   3. the 1 px ink outline all round; the olive-gold glow layer as family.py makes it
#   python3 tools/art/s4/gemini_diver.py OUTDIR      (art/pixel: writes st_diver0, st_diver1 (+ _glow) and manifest entries)
import json, os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..'))
from onramps import R, oklab
import family as F
SRC = os.path.join(ROOT, 'art', 'gen', 'diver_gemini.png')
PITCH, PY, W, H = 13.55, 12.5, 30, 64
FRAMES = [(104, 4.0), (645, 4.5)]          # each frame's left edge in the source and its grid phase across
OUTLINE = (12, 14, 18)
BILE, STEEL, OLIVE = R['bile'], R['steel_blue'], R['olive']

def frame(x0, phx):
    a = np.array(Image.open(SRC).convert('RGB')).astype(int)
    ny = int((a.shape[0] - PY) // PITCH); B = np.zeros((ny, 32, 3), int); O = np.zeros((ny, 32), bool)
    for j in range(ny):
        for i in range(32):
            y0, xs = PY + j * PITCH, x0 + phx + i * PITCH
            blk = a[int(y0 + PITCH * .3):int(y0 + PITCH * .7), int(xs + PITCH * .3):int(xs + PITCH * .7)].reshape(-1, 3)
            if not len(blk): continue
            r, g, b = B[j, i] = np.median(blk, 0); O[j, i] = not (r > 150 and b > 150 and g < 110)
    ys, xs = np.nonzero(O); return B[ys.min():ys.max() + 1, xs.min():xs.max() + 1], O[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def nearest(ramp, lab):
    pl = oklab(np.array(ramp, float)); return np.array(ramp)[(((lab[:, None] - pl[None]) * [2, 1, 1]) ** 2).sum(-1).argmin(1)]

def to_rules(rgb):
    lab = oklab(rgb.reshape(-1, 3).astype(float)); L, A, B = lab.T; out = np.zeros((len(L), 3), int)
    ink = (L < 0.2) & (np.hypot(A, B) < 0.035)
    steel = ~ink & (B < -0.015)
    c = rgb.reshape(-1, 3).astype(int)
    olive = ~ink & ~steel & (c[:, 0] - c[:, 1] > -6) & (L > 0.38)   # the sucker light: red at least level with green, unlike the body
    green = ~ink & ~steel & ~olive
    out[ink] = OUTLINE; out[steel] = nearest(STEEL, lab[steel]); out[olive] = nearest(OLIVE[2:], lab[olive]); out[green] = nearest(BILE, lab[green])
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

def divers():
    out = []
    for x0, phx in FRAMES:
        rgb, op = frame(x0, phx); h, w = op.shape
        a = np.zeros((H, W, 4), np.uint8); oy, ox = (H - h) // 2, (W - w) // 2
        a[oy:oy + h, ox:ox + w, :3] = to_rules(rgb); a[oy:oy + h, ox:ox + w, 3] = op * 255
        # olive-gold is the sucker's light only: a warm glint anywhere else on the body goes back to the green
        far = np.ones((H, W), bool); far[:20, 8:24] = False
        for c in OLIVE:
            m = far & np.all(a[..., :3] == c, -1)
            if m.any(): a[m, :3] = nearest(BILE, oklab(np.array([c], float)))[0]
        out.append(outline(a))
    return out

if __name__ == '__main__':
    out = sys.argv[1]; mp = os.path.join(out, 'manifest.json'); man = json.load(open(mp)) if os.path.exists(mp) else {}
    class C: pass
    for i, px in enumerate(divers()):
        cv = C(); cv.px, cv.w, cv.h = px, W, H
        F.save(out, f'st_diver{i}', cv, 2.6, man)
        print(f'st_diver{i}', len({tuple(c) for c in px[px[..., 3] > 0][:, :3]}), 'colours')
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
