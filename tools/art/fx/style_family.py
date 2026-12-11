"""Gunship family cleanup (Dec 11, Pat: "Clean up then show me the stage 1 family").

Cuts Pat's Gemini cruisers (art/gen/family_cruisers_gemini_v1.png, four in a 2x2 grid) and the drone
(art/gen/family_fighter_gemini_v1.png) the same way as style_gunship.py: one Gemini block = one art pixel
(the block size is measured, Gemini resizes its pictures), steel on the shared grey/steel_blue families,
flesh on the darker flesh steps, lights on amber with a glow mask, isolated speckles removed.
Usage: python3 tools/art/fx/style_family.py OUTDIR
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(__file__))
from style_gunship import snap, flame
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import onramps as o

def period(a, lo, hi):
    dx = np.abs(np.diff(a, axis=1)).sum(2).sum(0); dy = np.abs(np.diff(a, axis=0)).sum(2).sum(1)
    def per(d):
        d = d - d.mean(); t = np.arange(len(d))
        return max((abs((d * np.exp(2j * np.pi * t / p)).sum()), p) for p in np.arange(lo, hi, 0.01))[1]
    P = (per(dx) + per(dy)) / 2
    def ph(d):
        t = np.arange(len(d)); return (np.angle((d * np.exp(2j * np.pi * t / P)).sum()) / (2 * np.pi) * P) % P
    return P, ph(dx) + 0.5, ph(dy) + 0.5

def grid(src, lo, hi):
    a = np.asarray(Image.open(src).convert('RGB')).astype(float); H, W, _ = a.shape
    P, ox, oy = period(a, lo, hi); nx, ny = int((W - ox) // P), int((H - oy) // P)
    g = np.zeros((ny, nx, 3))
    for j in range(ny):
        y0 = oy + j * P
        for i in range(nx):
            x0 = ox + i * P
            g[j, i] = np.median(a[int(y0 + P * .3):int(np.ceil(y0 + P * .7)), int(x0 + P * .3):int(np.ceil(x0 + P * .7))].reshape(-1, 3), 0)
    return g, P

def despeckle(a):
    b = a.copy(); H, W = a.shape[:2]
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            if a[y, x, 3] == 0: continue
            nb = [tuple(a[y + dy, x + dx]) for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0))]
            if tuple(a[y, x]) in nb: continue
            cnt = {}
            for n in nb: cnt[n] = cnt.get(n, 0) + 1
            n, c = max(cnt.items(), key=lambda t: t[1])
            if c >= 3 and n[3] == 255: b[y, x] = n
    return b

def clean(b, bg, strict=False):
    R, G, B = b[..., 0], b[..., 1], b[..., 2]
    warm = (R - B > 25) & ~bg
    # strict: Gemini's orange flesh splats keep only their bright centre as the amber core light
    light = warm & ((G > 0.62 * R) & (R > 200) if strict else (G > 0.42 * R) & (R > 120))
    flesh = warm & ~light
    steel = ~bg & ~warm
    out = np.zeros(b.shape[:2] + (4,), np.uint8); out[~bg, 3] = 255
    out[steel, :3] = snap(b[steel], o.FAM['grey'] + o.FAM['steel_blue'])
    out[flesh, :3] = snap(b[flesh] * (0.7 if strict else 1.0), o.FAM['flesh'][:10])
    if light.any(): out[light, :3] = snap(b[light] * np.array([1.0, 1.08, 0.9]), o.FAM['amber'][5:11])
    out = despeckle(out)
    glow = np.zeros_like(out); glow[light] = out[light]
    return out, glow

def pieces(src, n, lo, hi, strict=False):
    g, P = grid(src, lo, hi)
    bg = (np.minimum(g[..., 0], g[..., 2]) - g[..., 1]) > 100
    lab, k = ndimage.label(~bg); sizes = ndimage.sum(np.ones_like(lab), lab, range(1, k + 1))
    keep = [i + 1 for i in np.argsort(-sizes)[:n]]
    objs = [(ndimage.find_objects((lab == i).astype(int))[0], i) for i in keep]
    rows = 2 if n == 4 else 1
    objs.sort(key=lambda t: (round((t[0][0].start + t[0][0].stop) / 2 / (g.shape[0] / rows) - .5), t[0][1].start))
    res = []
    for (sy, sx), i in objs:
        sub = g[sy, sx]; m = lab[sy, sx] == i
        res.append(clean(sub, ~m, strict))
    return res, P

if __name__ == '__main__':
    pass
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/fam'; os.makedirs(out, exist_ok=True)
    cr, P = pieces('art/gen/family_cruisers_gemini_v1.png', 4, 3.9, 4.1, strict=True); print('cruisers block', round(P, 2))
    for j, (a, gl) in enumerate(cr):
        Image.fromarray(a).save(f'{out}/cruiser{j}.png'); Image.fromarray(gl).save(f'{out}/cruiser{j}_glow.png')
        print('cruiser', j, a.shape[1], a.shape[0], len({tuple(p[:3]) for p in a.reshape(-1, 4) if p[3]}))
    dr, P = pieces('art/gen/family_fighter_gemini_v1.png', 1, 3.5, 9.0); print('drone block', round(P, 2))
    a, gl = dr[0]; Image.fromarray(a).save(f'{out}/drone.png'); Image.fromarray(gl).save(f'{out}/drone_glow.png')
    print('drone', a.shape[1], a.shape[0], len({tuple(p[:3]) for p in a.reshape(-1, 4) if p[3]}))

def half(a):
    # half size for the small drone: each 2x2 block takes its most common opaque colour
    H, W = a.shape[0] // 2, a.shape[1] // 2; out = np.zeros((H, W, 4), np.uint8)
    for y in range(H):
        for x in range(W):
            blk = a[2 * y:2 * y + 2, 2 * x:2 * x + 2].reshape(-1, 4); op = [tuple(p) for p in blk if p[3]]
            if len(op) >= 2:
                cnt = {}
                for p in op: cnt[p] = cnt.get(p, 0) + 1
                out[y, x] = max(cnt.items(), key=lambda t: (t[1], -int(sum(int(v) for v in t[0][:3]))))[0]
    return out

if __name__ == '__main__':
    a = np.asarray(Image.open(f'{out}/drone.png')); h = half(a); Image.fromarray(h).save(f'{out}/drone_half.png')
    gl = np.zeros_like(h); m = (h[..., 0] > 180) & (h[..., 1] > 90) & (h[..., 2] < 90); gl[m] = h[m]; Image.fromarray(gl).save(f'{out}/drone_half_glow.png')
    print('drone half', h.shape[1], h.shape[0])
