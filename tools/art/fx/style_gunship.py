"""Style test A gunship (Dec 11, Pat: "Clean it up").

Pat's Gemini chunky pixel-art gunship (art/gen/style_test_a_ship_gemini_v1.png) is drawn in 8 px blocks:
one block = one art pixel (104x99). Steel snaps to the shared grey/steel_blue families, the flesh patch to
the darker flesh steps (none near bullet pink), the lights to amber (none near pickup gold or red darts).
Lights also go to a glow mask; two stepped blue flames per frame use the drone's Halberd-fleet blues.
Usage: python3 tools/art/fx/style_gunship.py OUTDIR
"""
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import onramps as o

SRC = 'art/gen/style_test_a_ship_gemini_v1.png'
BLUE = [(47, 98, 232), (106, 168, 255), (170, 205, 255), (235, 244, 255)]

def lab(c):
    c = np.asarray(c, float) / 255
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    l = np.cbrt(c @ np.array([[0.4122, 0.2119, 0.0883], [0.5363, 0.6807, 0.2817], [0.0514, 0.1074, 0.6300]]))
    return l @ np.array([[0.2105, 1.9780, 0.0259], [0.7936, -2.4286, 0.7828], [-0.0041, 0.4506, -0.8087]])

def snap(px, pal):
    pal = np.array(pal, float); d = ((lab(px)[:, None] - lab(pal)[None]) ** 2).sum(-1)
    return pal[d.argmin(1)].astype(np.uint8)

def cut():
    a = np.asarray(Image.open(SRC).convert('RGB')).astype(float); n = a.shape[0] // 8
    b = np.median(a.reshape(n, 8, n, 8, 3)[:, 2:6, :, 2:6].transpose(0, 2, 1, 3, 4).reshape(n, n, 16, 3), axis=2)
    bg = (np.minimum(b[..., 0], b[..., 2]) - b[..., 1]) > 120
    ys, xs = np.nonzero(~bg); b = b[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; bg = bg[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    R, G, B = b[..., 0], b[..., 1], b[..., 2]
    warm = (R - B > 25) & ~bg
    light = warm & (G > 0.42 * R) & (R > 120)
    flesh = warm & ~light
    steel = ~bg & ~warm
    out = np.zeros(b.shape[:2] + (4,), np.uint8); out[~bg, 3] = 255
    out[steel, :3] = snap(b[steel], o.FAM['grey'] + o.FAM['steel_blue'])
    out[flesh, :3] = snap(b[flesh], o.FAM['flesh'][:10])
    out[light, :3] = snap(b[light] * np.array([1.0, 1.08, 0.9]), o.FAM['amber'][5:11])
    glow = np.zeros_like(out); glow[light] = out[light]
    return Image.fromarray(out, 'RGBA'), Image.fromarray(glow, 'RGBA')

def flame(length, w=8):
    # stepped flame pointing up: dark blue rim, lighter inside, white core at the base
    h = length; im = np.zeros((h, w, 4), np.uint8)
    for y in range(h):
        t = y / max(h - 1, 1)                      # 0 tip .. 1 base
        half = max(1, round(w / 2 * (0.35 + 0.65 * t)))
        for x in range(w // 2 - half, w // 2 + half):
            e = min(x - (w // 2 - half), w // 2 + half - 1 - x)
            k = 0 if e == 0 else (1 if e == 1 or t < 0.3 else (2 if e == 2 or t < 0.55 else 3))
            im[y, x] = BLUE[k] + (255,)
    return Image.fromarray(im, 'RGBA')

def flames(ship):
    # the engine pods are the outermost solid runs a few rows down from the top
    m = np.asarray(ship)[..., 3] > 0; row = m[6]
    runs, x = [], 0
    while x < len(row):
        if row[x]:
            x1 = x
            while x < len(row) and row[x]: x += 1
            runs.append((x1, x))
        x += 1
    cx = [(runs[0][0] + runs[0][1]) // 2, (runs[-1][0] + runs[-1][1]) // 2]
    frames = []
    for L in (13, 10):
        f = Image.new('RGBA', (ship.width, L)); fl = flame(L, 12)
        for x in cx: f.alpha_composite(fl, (x - 6, 0))
        frames.append(f)
    return frames

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/gship'; os.makedirs(out, exist_ok=True)
    ship, glow = cut(); ship.save(out + '/gship.png'); glow.save(out + '/gship_glow.png')
    for i, f in enumerate(flames(ship)): f.save(out + '/gship_fl%d.png' % i)
    cs = {tuple(p[:3]) for p in np.asarray(ship).reshape(-1, 4) if p[3]}
    print('size', ship.size, 'colours', len(cs))
