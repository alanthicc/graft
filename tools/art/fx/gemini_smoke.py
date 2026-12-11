# GRAFT, Dec 8: the Dreadnought's black smoke from Pat's Gemini sheet (art/gen/smoke_gemini.jpg, my prompt: one puff in
# six stages on flat magenta). Each stage is keyed off the magenta (alpha from how far a pixel is from it, colour
# unmixed), shrunk to art size with one scale for all six so they keep their sizes, alpha dithered to whole pixels
# (art rule 1, no soft edges), and every colour snapped to the shared smoke and grey families, the ember to the fire
# ramp (rule 5/7). No ink outline: smoke is an effect, like the blasts. Writes st_bsmk_0..5 for 10b2-chase.js.
#   python3 tools/art/fx/gemini_smoke.py
import os, sys, json
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import export as EX, onramps as O

SRC = os.path.join(HERE, '..', '..', '..', 'art', 'gen', 'smoke_gemini.jpg')
ART_W = 38            # the biggest stage (3) comes out about this many art px across
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32

def key_out(im):
    a = im.astype(float)
    M = np.array([255, 0, 255], float)
    k = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / 255.0          # 1 on the magenta, ~0 on grey smoke
    al = np.clip(1 - (k - 0.08) / 0.84, 0, 1)
    s = (a - (1 - al)[..., None] * M) / np.maximum(al, 1e-3)[..., None]
    s = np.clip(s, 0, 255)
    g = s[..., 1]                                                        # magenta spill off the thin edges
    warm = (s[..., 0] > s[..., 2] + 25) & (s[..., 0] > 90)               # but not the ember
    s[..., 0] = np.where(warm, s[..., 0], np.minimum(s[..., 0], g + 10))
    s[..., 2] = np.minimum(s[..., 2], g + 16)
    return s, al

def cells(al):
    """the six stages: runs of columns with any smoke in them"""
    on = (al > 0.12).sum(0) > 2
    runs, x = [], 0
    while x < len(on):
        if on[x]:
            x0 = x
            while x < len(on) and on[x]: x += 1
            if x - x0 > 30: runs.append((x0, x))
        x += 1
    return runs

def snap(rgb, ember=None, erg=None):
    """smoke colours onto the shared smoke + grey families; where the ember covered enough of a cell (found on the
    full-size sheet, since the box shrink averages it into the smoke) that cell takes the fire ramp step nearest the
    ember's own colour"""
    pal = [np.array(c, float) for c in O.FAM['smoke'] + O.FAM['grey'][:10]]
    fire = [np.array(c, float) for c in O.FAM['fire'][3:9]]
    out = np.zeros_like(rgb)
    for idx in np.ndindex(rgb.shape[:2]):
        if ember is not None and ember[idx] > 0.22:
            c, P = erg[idx], fire
        else:
            c, P = rgb[idx], pal
        out[idx] = min(P, key=lambda p: ((p - c) ** 2).sum())
    return out

def main():
    im = np.array(Image.open(SRC).convert('RGB'))
    s, al = key_out(im)
    runs = cells(al)
    assert len(runs) == 6, runs
    rows = np.where((al > 0.12).sum(1) > 2)[0]; y0, y1 = rows.min(), rows.max() + 1
    big = max(r[1] - r[0] for r in runs)
    f = ART_W / big
    man = json.load(open(os.path.join(EX.OUT, 'manifest.json')))
    side = int(np.ceil(max(y1 - y0, big) * f)) + 2
    out = []
    for i, (x0, x1) in enumerate(runs):
        cx = (x0 + x1) / 2; half = max(y1 - y0, big) / 2
        sx0, sx1 = int(cx - half), int(cx + half)
        cy = (y0 + y1) / 2; sy0, sy1 = int(cy - half), int(cy + half)
        pa = np.zeros((sy1 - sy0, sx1 - sx0)); ps = np.zeros((sy1 - sy0, sx1 - sx0, 3))
        ya, yb = max(0, sy0), min(im.shape[0], sy1); xa, xb = max(0, sx0), min(im.shape[1], sx1)
        pa[ya - sy0:yb - sy0, xa - sx0:xb - sx0] = al[ya:yb, xa:xb]
        ps[ya - sy0:yb - sy0, xa - sx0:xb - sx0] = s[ya:yb, xa:xb]
        n = side
        A = np.array(Image.fromarray((pa * 255).astype(np.uint8)).resize((n, n), Image.BOX)) / 255.0
        pre = np.array(Image.fromarray((ps * pa[..., None]).clip(0, 255).astype(np.uint8)).resize((n, n), Image.BOX)).astype(float)
        rgb = pre / np.maximum(A, 1e-3)[..., None]
        th = np.tile(BAYER, (n // 4 + 1, n // 4 + 1))[:n, :n]
        keep = A > th
        if i < 4:   # lone specks off the body of the dense stages go (the thin last stages are all specks, on purpose)
            from scipy import ndimage
            nb = ndimage.convolve(keep.astype(int), np.ones((3, 3), int), mode='constant') - keep
            keep &= nb >= 2
        E = erg = None
        if i < 2:
            em = ((ps[..., 0] > ps[..., 2] + 25) & (ps[..., 0] > 90) & (pa > 0.3)).astype(float)
            E = np.array(Image.fromarray((em * 255).astype(np.uint8)).resize((n, n), Image.BOX)) / 255.0
            ep = np.array(Image.fromarray((ps * em[..., None]).clip(0, 255).astype(np.uint8)).resize((n, n), Image.BOX)).astype(float)
            erg = ep / np.maximum(E, 1e-3)[..., None]
            keep |= E > 0.22
        rgb = snap(rgb, E, erg)
        px = np.zeros((n, n, 4), np.uint8); px[..., :3] = rgb; px[..., 3] = keep * 255
        EX.write(f'st_bsmk_{i}', px, 2.0, man=man, glow=False)
        out.append(px)
    json.dump(man, open(os.path.join(EX.OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    strip = np.concatenate(out, 1)
    Image.fromarray(strip, 'RGBA').resize((strip.shape[1] * 8, strip.shape[0] * 8), Image.NEAREST).save('/tmp/smk/strip.png')
    print('frames', len(out), 'size', side, 'colours', [len(np.unique(p[p[..., 3] > 0][:, :3], axis=0)) for p in out])

if __name__ == '__main__': main()
