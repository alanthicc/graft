# GRAFT: the new Hollow Dreadnought hull for the Stage 1 chase (Dec 8, Pat's plan B "Lets go big!"), cut from Pat's
# three Gemini sections (art/gen/dreadnought_gemini_{bow,mid,tail}_v1.png, drawn from his whole-ship picture with the
# Sower as style reference). The sections share one hull width to the pixel and their ribbed joint bands overlap by
# 166 rows, so they stack into one ship (art/gen/dreadnought_gemini_stacked_v1.png, made here).
# Cut like techpod.py / gemini_drone2.py: area mean per art pixel, sharpened; steel on Gemini's own blue-grey in a few
# median-cut steps, flesh on FLESH, engine glow on fire, one ink outline. The exhaust plumes are left out (the game
# draws them, so they can pulse); the nozzles' lit rims stay.
#   python3 tools/art/fx/dn_chase.py [hull_px] [out.png]
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import import_gen as IG
import gemini_drone2 as GD2
from onramps import FAM

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
GEN = os.path.join(ROOT, 'art', 'gen')
INK, FLESH = GD2.INK, GD2.FLESH
FIRE = FAM['fire'][3:11]
STEEL = FAM['grey'] + FAM['slate_dusk'] + FAM['smoke'] + FAM['rust']
CAP, STEPS = 64, 44
HULL = (175, 689)   # the hull's columns in every section picture
K = 166             # joint overlap rows

def stacked(v=''):
    # v='' the clean hull, v='_dmg' the damaged one (Pat's prompts 5-7, drawn pixel for pixel over the clean sections)
    p = os.path.join(GEN, f'dreadnought_gemini_stacked{v}_v1.png')
    if not os.path.exists(p):
        L = lambda n: Image.open(os.path.join(GEN, f'dreadnought_gemini_{n}{v}_v1.png')).convert('RGB')
        bow, mid, tail = L('bow'), L('mid'), L('tail')
        parts = [bow.crop((0, 0, 864, 1083 - K)), mid.crop((0, 69, 864, 1083 - K)), tail.crop((0, 69, 864, 1152))]
        s = Image.new('RGB', (864, sum(q.height for q in parts))); y = 0
        for q in parts: s.paste(q, (0, y)); y += q.height
        s.save(p)
    return np.asarray(Image.open(p).convert('RGB')).astype(np.int16)

def _body(a):
    lab = GD2._lab(a.reshape(-1, 3)).reshape(a.shape)
    L, C = lab[..., 0], np.hypot(lab[..., 1], lab[..., 2])
    hue = np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) % 360
    dark = a.max(2) <= 34
    lb, n = ndimage.label(dark); sz = ndimage.sum(dark, lb, range(1, n + 1))
    # space is the dark that reaches the picture's edge; dark holes torn into the hull (the damaged sections) stay hull
    edge = np.unique(np.concatenate([lb[0], lb[-1], lb[:, 0], lb[:, -1]])); edge = edge[edge > 0]
    bg = np.isin(lb, edge[sz[edge - 1] > 2000])
    # the exhaust plumes hang below the nozzles: in every column, everything more than a few rows below the last steel
    # pixel is background (the nozzle mouths' glow sits just inside that margin)
    blue = (lab[..., 2] < -0.006) & (C < 0.08) & (a.max(2) > 45)      # the hull steel is blue-grey; no plume pixel is
    rows = np.arange(a.shape[0])[:, None]
    last = np.where(blue.any(0), a.shape[0] - 1 - np.argmax(blue[::-1], 0), 0)
    # each nozzle's mouth: the first warm row below the steel, plus the glow's own height; the plume is below that.
    # Columns with no nozzle (the centre block, between the bells) end at their last neutral steel row.
    warm = (C > 0.07) & (hue > 30) & (hue < 100) & (L > 0.6) & (rows > 2600)
    top = np.where(warm.any(0), np.argmax(warm, 0), 0)
    noz = ndimage.maximum_filter1d(np.where(top > 0, top + 15, 0), 45)
    neutral = (a.max(2) > 45) & (L < 0.72) & (blue | (C < 0.03))
    lastn = np.where(neutral.any(0), a.shape[0] - 1 - np.argmax(neutral[::-1], 0), 0)
    cut = np.where(noz > 0, noz, np.maximum(last, lastn) + 4)
    bg |= (rows > cut[None]) & (rows > 2600)
    bg = ndimage.binary_opening(np.pad(bg, 4, constant_values=True), iterations=2)[4:-4, 4:-4]
    body = ~bg
    lb3, n3 = ndimage.label(body); sz3 = ndimage.sum(body, lb3, range(1, n3 + 1))
    body = np.isin(lb3, 1 + np.where(sz3 > 400)[0])
    # thin slits of space between the hull's columns (the damaged sections open some up) close across, above the engines
    rows = np.arange(a.shape[0])[:, None]
    body |= ndimage.binary_closing(body, np.ones((1, 13), bool)) & (rows < 2600)
    return body

def sample(hull_px, v=''):
    src = stacked(v); body = _body(src)
    P = 40; src = np.pad(src, ((P, P), (P, P), (0, 0))); body = np.pad(body, P)
    k = (HULL[1] - HULL[0]) / hull_px
    ys, xs = np.where(body)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    w = int(np.ceil((x1 - x0) / k)) + 2; h = int(np.ceil((y1 - y0) / k)) + 2
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    box = (cx - w / 2 * k, cy - h / 2 * k, cx + w / 2 * k, cy + h / 2 * k)
    m = body.astype(np.float32)
    pre = Image.fromarray((src * m[..., None]).clip(0, 255).astype(np.uint8)).resize((w, h), Image.BOX, box=box)
    cov = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((w, h), Image.BOX, box=box)).astype(float) / 255
    col = (np.asarray(pre).astype(float) / np.maximum(cov[..., None], 1e-3)).clip(0, 255).astype(np.uint8)
    col = np.asarray(Image.fromarray(col).filter(ImageFilter.UnsharpMask(1, 60, 1)))
    return col, cov > 0.5

def cut(hull_px=320, v=''):
    col, op = sample(hull_px, v)
    h, w = op.shape
    lab = GD2._lab(col.reshape(-1, 3)).reshape(h, w, 3)
    L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(A, B); hue = np.degrees(np.arctan2(B, A)) % 360
    ink = op & (L < 0.26) & (C < 0.05)
    fire = op & (C > 0.09) & (hue > 40) & (hue < 100) & (L > 0.6)          # the nozzles' glow
    red = op & ~fire & (C > 0.07) & ((hue < 42) | (hue > 330)) & (L < 0.75)  # the graft flesh
    # below each nozzle's glow the picture cut still keeps bits of plume (smoky shoulders, ragged glow): the mouth ends
    # a few rows under the top of its glow, and the game draws the plume from there
    R = np.arange(h)[:, None]
    fr = np.where(fire.any(0) & (np.argmax(fire, 0) > h - 90), np.argmax(fire, 0), h)
    fr = ndimage.minimum_filter1d(fr, 31)
    op = op & ~(R > fr[None] + 4)
    op &= ~((R > h - 90) & ~ndimage.binary_opening(op, iterations=1))   # loose specks
    ink &= op; fire &= op; red &= op
    out = np.zeros((h, w, 4), np.uint8)
    st = op & ~ink & ~fire & ~red
    q = Image.fromarray(col[st].reshape(1, -1, 3)).quantize(STEPS, method=Image.Quantize.MEDIANCUT, kmeans=4)
    spal = np.array(q.getpalette()[:STEPS * 3]).reshape(-1, 3)
    # the median-cut steps land on the shared steel families (rule 5), so the hull sits with the rest of Stage 1
    spal = np.array([GD2._near(GD2._lab(np.array([c]))[0], STEEL) for c in spal])
    sidx = np.asarray(Image.fromarray(col).quantize(palette=q, dither=Image.Dither.NONE))
    for y, x in zip(*np.where(op)):
        if ink[y, x]: c = INK
        elif fire[y, x]: c = GD2._near(lab[y, x], FIRE)
        elif red[y, x]: c = GD2._near(lab[y, x], FLESH)
        else: c = tuple(int(v) for v in spal[min(sidx[y, x], STEPS - 1)])
        out[y, x, :3] = c; out[y, x, 3] = 255
    GD2._cap(out, CAP - 1)
    pad = 1; qq = np.zeros((h + 2 * pad, w + 2 * pad, 4), np.uint8); qq[pad:-pad, pad:-pad] = out
    return IG._reoutline(IG._cv(qq)).px

if __name__ == '__main__':
    hp = int(sys.argv[1]) if len(sys.argv) > 1 else 320
    px = cut(hp, sys.argv[3] if len(sys.argv) > 3 else '')
    a = px[..., 3] > 0
    print('hull', hp, 'sprite', px.shape[1], 'x', px.shape[0], 'colours', len(np.unique(px[a][:, :3], axis=0)))
    Image.fromarray(px, 'RGBA').save(sys.argv[2] if len(sys.argv) > 2 else '/tmp/dn_chase.png')
