"""Pat's Dec 18 enemy recolor for High Orbit (task "Mock up a cooler recolor for High Orbit enemies").

  hull   bone/gunmetal toned to the bone spire (bio_tz06): OKLab chroma x0.36, hue to 64 ("B spire match")
  masks  face masks lifted toward white, near-neutral with a faint cool cast
  reds   Kagura: red flesh, cables and its mask mark to deep wine (L x0.72, C x0.55, hue 24)
         others: their duller red-brown kept out of the hull pass and lifted to Kagura's wine
         (C x1.4 capped 0.115, L x1.08 capped 0.5, hue 24), mask marks included
Glow (amber engines, lenses) and the bullets are untouched. NOT idempotent: run once on fresh art.

usage:
  python3 tools/godot/enemy_recolor.py kagura godot/art/rig/kagura_atlas.png       (7x3 atlas, mask tracked per frame)
  python3 tools/godot/enemy_recolor.py other  godot/art/bio_dv_k0.png ... --mask cx,cy,rx,ry [--ref file --box x0,y0,x1,y1]
  python3 tools/godot/enemy_recolor.py wine   godot/art/rig/kagura_left.png godot/art/rig/kagura_right.png   (Kagura's sash, Pat Dec 18)
Then rerun tools/godot/make_looks.py so the Classic and New Arcade looks pick the colours up.
Mockups: /mnt/project-files/game/previews/recolor/ (project folder).
"""
import sys, argparse
import numpy as np
from PIL import Image

def _s2l(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def _l2s(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - 0.055)
_M1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]])
_M2 = np.array([[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]])
_M2i = np.array([[1, 0.3963377774, 0.2158037573], [1, -0.1055613458, -0.0638541728], [1, -0.0894841775, -1.2914855480]])
_M1i = np.array([[4.0767416621, -3.3077115913, 0.2309699292], [-1.2684380046, 2.6097574011, -0.3413193965], [-0.0041960863, -0.7034186147, 1.7076127010]])
def to_lch(rgb):
    lab = np.cbrt(_s2l(rgb) @ _M1.T) @ _M2.T
    return lab[..., 0], np.hypot(lab[..., 1], lab[..., 2]), np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) % 360
def from_lch(L, C, h):
    r = np.radians(h); lab = np.stack([L, C * np.cos(r), C * np.sin(r)], -1)
    return _l2s(((lab @ _M2i.T) ** 3) @ _M1i.T)
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def hue_lerp(h, ht, k): return h + (((ht - h + 180) % 360) - 180) * k
def ellipses(shape, masks):
    H, W = shape; yy, xx = np.mgrid[0:H, 0:W]; f = np.zeros(shape)
    for cx, cy, rx, ry in masks:
        d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2); f = np.maximum(f, 1 - smooth(d, 0.85, 1.15))
    return f

KC, HT, KM = 0.36, 64, 0.45          # B spire match: chroma kept, hue, mask lift
WINE = (0.72, 0.55)

def hull_and_mask(L, C, h, op, masks, protect=None):
    warm = smooth(h, 15, 30) * (1 - smooth(h, 105, 125))
    w = np.maximum(warm, 1 - smooth(C, 0.025, 0.04)) * (1 - smooth(C, 0.075, 0.115)) * op
    if protect is not None: w = w * (1 - protect)
    skin = ellipses(L.shape, masks) * (1 - smooth(C, 0.10, 0.14)) * op
    hn = hue_lerp(h, HT, w); Cn = C * (1 - (1 - KC) * w)
    Ln = L + (1 - L) * KM * skin * smooth(L, 0.42, 0.55)
    Cn = Cn * (1 - skin) + skin * np.minimum(Cn, 0.006)
    hn = np.where(skin > 0.01, hue_lerp(hn, 250, skin), hn)
    return Ln, Cn, hn

def kagura_frame(a, masks):
    L, C, h = to_lch(a[..., :3]); op = a[..., 3] > 0.02
    L, C, h = hull_and_mask(L, C, h, op, masks)
    hm = np.abs(((h - 22 + 180) % 360) - 180)
    w = smooth(C, 0.06, 0.09) * (1 - smooth(hm, 22, 32)) * op
    L = L * (1 - (1 - WINE[0]) * w); C = C * (1 - (1 - WINE[1]) * w); h = hue_lerp(h, 24, w)
    a[..., :3] = from_lch(L, C, h); return a

def other_frame(a, masks):
    L0, C0, h0 = to_lch(a[..., :3]); op = a[..., 3] > 0.02
    hm = np.abs(((h0 - 25 + 180) % 360) - 180)
    wr = smooth(C0, 0.035, 0.055) * (1 - smooth(hm, 10, 18)) * op
    L, C, h = hull_and_mask(L0, C0, h0, op, masks)
    Ct = np.minimum(C0 * 1.4, 0.115); Lt = np.minimum(L0 * 1.08, 0.5)
    L = L + (Lt - L) * wr; C = C + (Ct - C) * wr; h = hue_lerp(h, 24, wr)
    a[..., :3] = from_lch(L, C, h); return a

def track(a, tpl, box, rx, ry):
    best = None
    for dy in range(-ry, ry + 1):
        for dx in range(-rx, rx + 1):
            y1, x1 = box[1] + dy, box[0] + dx
            if x1 < 0 or y1 < 0 or x1 + tpl.shape[1] > a.shape[1] or y1 + tpl.shape[0] > a.shape[0]: continue
            s = ((a[y1:y1 + tpl.shape[0], x1:x1 + tpl.shape[1]] - tpl) ** 2).mean()
            if best is None or s < best[0]: best = (s, dx, dy)
    return best[1], best[2]

def load(p): return np.array(Image.open(p).convert('RGBA')).astype(float) / 255
def save(a, p): Image.fromarray((np.clip(a, 0, 1) * 255).round().astype('uint8'), 'RGBA').save(p)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('mode', choices=['kagura', 'other', 'wine']); ap.add_argument('files', nargs='+')
    ap.add_argument('--mask', action='append', default=[]); ap.add_argument('--ref'); ap.add_argument('--box')
    o = ap.parse_args()
    if o.mode == 'kagura':
        p = o.files[0]; A = load(p); FW, FH = A.shape[1] // 7, A.shape[0] // 3
        cell = lambda i: (slice((i // 7) * FH, (i // 7 + 1) * FH), slice((i % 7) * FW, (i % 7 + 1) * FW))
        box = (85, 62, 116, 106); tpl = A[cell(10)][box[1]:box[3], box[0]:box[2]].copy()
        for i in range(21):
            dx, dy = track(A[cell(i)], tpl, box, 34, 12)
            A[cell(i)] = kagura_frame(A[cell(i)].copy(), [(100 + dx, 83 + dy, 15, 22)])
        save(A, p)
    elif o.mode == 'wine':
        for p in o.files:
            a = load(p); L, C, h = to_lch(a[..., :3]); op = a[..., 3] > 0.02
            hm = np.abs(((h - 22 + 180) % 360) - 180); w = smooth(C, 0.06, 0.09) * (1 - smooth(hm, 22, 32)) * op
            a[..., :3] = from_lch(L * (1 - (1 - WINE[0]) * w), C * (1 - (1 - WINE[1]) * w), hue_lerp(h, 24, w)); save(a, p)
    else:
        masks = [tuple(float(v) for v in m.split(',')) for m in o.mask]
        tpl = box = None
        if o.ref and o.box:
            box = tuple(int(v) for v in o.box.split(',')); r = load(o.ref); tpl = r[box[1]:box[3], box[0]:box[2]].copy()
        for p in o.files:
            a = load(p); dx = dy = 0
            if tpl is not None: dx, dy = track(a, tpl, box, 12, 6)
            save(other_frame(a, [(m[0] + dx, m[1] + dy, m[2], m[3]) for m in masks]), p)
    print('recoloured', len(o.files), 'file(s)')

if __name__ == '__main__': main()
