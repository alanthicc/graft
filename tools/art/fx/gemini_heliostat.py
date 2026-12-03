# Dec 2 (Pat): the Heliostat redrawn by Gemini with no reference ("I like it!"): the plated sun battleship with the
# lens dome amidships and the caged reactor below it, the bare reactor on its own, and a mirror satellite.
# Each is sampled on Gemini's own pixel grid, then area-sampled to game size, sharpened a touch and snapped to a
# palette from that grid, so the colours stay flat. The ship is cut at its centre seam into the two hull halves;
# both stay on the whole ship's canvas, centred on the ship's middle, so the game can slide them apart.
import os, numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
GEN = os.path.join(ROOT, 'art', 'gen')
OL = (8, 10, 16)
# the ship in source pixels: its middle (the seam, and halfway down) and the source pixels per game texel
SHIP_O = (512, 510)
SHIP_K = 4.285
_C = {}

def keyed(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = ((r - g > 90) & (b - g > 90) & (r > 150) & (b > 150)) | ((b > g + 45) & (r > 120) & (b > 0.6 * r) & (r - g > 70))
    return np.array(Image.fromarray((~bg * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127

def native(name, div):
    """the picture on Gemini's own grid: one sample from the middle of each of its pixels"""
    import import_gen as IG
    a = np.array(Image.open(os.path.join(GEN, name)).convert('RGB')).astype(np.int16)
    m = keyed(a)
    pitch, fx, fy = IG.grid(a.astype(np.float32)); pitch /= div
    fx %= pitch; fy %= pitch
    nx, ny = int((a.shape[1] - fx) // pitch), int((a.shape[0] - fy) // pitch)
    med = np.array(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.MedianFilter(3)))
    G = np.zeros((ny, nx, 3), np.uint8); M = np.zeros((ny, nx), bool)
    for j in range(ny):
        for i in range(nx):
            cx, cy = int(fx + (i + 0.5) * pitch), int(fy + (j + 0.5) * pitch)
            G[j, i] = med[cy, cx]; M[j, i] = m[cy, cx]
    return G, M, (fx, fy, pitch)

def redden(px):
    """Dec 2 (Pat): the sinew read as faded pink; bolder and redder. Every pink to purple texel turns to a saturated
    blood red, keeping its light and dark; the magenta fringe Gemini left on the rim goes to the outline colour."""
    import colorsys
    px = px.copy(); a = px[..., 3] > 0
    p = np.pad(a, 1); edge = a & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])
    rgb = px[..., :3].astype(float) / 255
    for y, x in zip(*np.nonzero(a)):
        h, sat, v = colorsys.rgb_to_hsv(*rgb[y, x]); h *= 360
        if sat < 0.2 or not (h >= 280 or h < 8): continue
        if h < 320 and edge[y, x]: px[y, x, :3] = OL; continue
        hd = (h - 345) if h >= 280 else h + 15
        nh = (358 + hd * 0.2) % 360
        r, g, b = colorsys.hsv_to_rgb(nh / 360, min(0.9, sat * 1.3 + 0.1), min(1, v * 1.12 + 0.02))
        px[y, x, :3] = (int(r * 255), int(g * 255), int(b * 255))
    return px

def outline(px):
    px = redden(px)
    c = np.zeros((px.shape[0] + 4, px.shape[1] + 4, 4), np.uint8); c[2:-2, 2:-2] = px
    al = c[..., 3] > 0; p = np.pad(al, 1)
    ring = (~al) & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:])
    c[ring, :3] = OL; c[ring, 3] = 255
    return c

def area(G, masks, box, size, ncol, sharp=90):
    """each mask's part of the grid area-sampled onto one box (so the parts stay registered), sharpened, snapped"""
    allm = np.any(masks, axis=0)
    q = Image.fromarray(G[allm].reshape(1, -1, 3)).quantize(ncol, method=Image.Quantize.MEDIANCUT, kmeans=4)
    pal = np.array(q.getpalette()[:ncol * 3]).reshape(-1, 3)
    out = []
    for m in masks:
        pm = Image.fromarray((G * m[..., None]).astype(np.uint8)).resize(size, Image.BOX, box=box)
        cov = np.array(Image.fromarray((m * 255).astype(np.uint8)).resize(size, Image.BOX, box=box)).astype(float) / 255
        col = (np.array(pm).astype(float) / np.maximum(cov[..., None], 1e-3)).clip(0, 255).astype(np.uint8)
        col = np.array(Image.fromarray(col).filter(ImageFilter.UnsharpMask(1, sharp, 1)))
        idx = np.minimum(np.array(Image.fromarray(col).quantize(palette=q, dither=Image.Dither.NONE)), ncol - 1)
        # the magenta fringe Gemini leaves round the edge never counts as the ship
        c16 = col.astype(np.int16); pink = (c16[..., 0] - c16[..., 1] > 55) & (c16[..., 2] - c16[..., 1] > 55) & (c16[..., 2] > 0.55 * c16[..., 0])
        px = np.zeros(cov.shape + (4,), np.uint8); a = (cov > 0.5) & ~pink
        px[..., :3] = pal[idx]; px[..., 3] = a * 255; px[~a] = 0
        out.append(px)
    return out

def ship():
    if 'ship' in _C: return _C['ship']
    G, M, (fx, fy, p) = native('heliostat_gemini_v1.png', 4)
    # the seam, in grid columns; each half takes its own side of it
    sx = (SHIP_O[0] - fx) / p
    cols = np.arange(G.shape[1])[None, :] + 0.5
    L, R = M & (cols < sx), M & (cols >= sx)
    # the box: the ship's middle, half-sizes in source pixels, turned into grid units
    hw, hh = 440, 466
    ox, oy = (SHIP_O[0] - fx) / p, (SHIP_O[1] - fy) / p
    box = (ox - hw / p, oy - hh / p, ox + hw / p, oy + hh / p)
    size = (int(round(2 * hw / SHIP_K)), int(round(2 * hh / SHIP_K)))
    hl, hr, wh = area(G, [L, R, M], box, size, 32)
    _C['ship'] = {'hullL': outline(hl), 'hullR': outline(hr), 'hull': outline(seamless(wh))}
    return _C['ship']

def seamless(px):
    """Dec 2 (Pat): shut, the hull reads as one piece. The seam down the middle (Gemini's dark line between the
    halves, about three texels wide) is filled from the plates either side of it."""
    px = px.copy(); W = px.shape[1]; c = W // 2
    lum = px[..., :3].astype(int) @ np.array([3, 6, 1]) // 10
    for y in range(px.shape[0]):
        l, r = c - 3, c + 3
        if lum[y, l - 1] - lum[y, l] > 40: l -= 1   # the seam runs a texel wider on this row
        if lum[y, r + 1] - lum[y, r] > 40: r += 1
        if not (px[y, l, 3] and px[y, r, 3]): continue
        mid = (l + r) / 2
        for x in range(l + 1, r): px[y, x] = px[y, l] if x < mid else px[y, r]
    return px

def piece(name, div, tw, ncol, sharp=90):
    key = (name, tw, sharp)
    if key in _C: return _C[key]
    G, M, _ = native(name, div)
    ys, xs = np.nonzero(M)
    cx = (xs.min() + xs.max() + 1) / 2; cy = (ys.min() + ys.max() + 1) / 2
    half = max(cx - xs.min(), xs.max() + 1 - cx, cy - ys.min(), ys.max() + 1 - cy) + 0.5
    box = (cx - half, cy - half, cx + half, cy + half)
    px, = area(G, [M], box, (tw, tw), ncol, sharp)
    # trim empty rows and columns evenly so the middle stays the middle
    a = px[..., 3] > 0
    r0 = min(np.argmax(a.any(1)), np.argmax(a.any(1)[::-1])); c0 = min(np.argmax(a.any(0)), np.argmax(a.any(0)[::-1]))
    px = px[r0:tw - r0, c0:tw - c0]
    _C[key] = outline(px)
    return _C[key]

# Dec 2 (Pat): the reactor much bigger, almost the hull's width, so the caged sun fills the gap when the halves part
def core(tw=150): return piece('heliostat_core_gemini_v1.png', 5, tw, 32, 60)
def sat(tw=42): return piece('heliostat_sat_gemini_v1.png', 4, tw, 20, 50)

def _halo(px, hit, k=0.7, blur=0.9):
    g = np.zeros_like(px); g[hit] = px[hit]
    im = Image.fromarray(g, 'RGBA')
    h = np.array(im.filter(ImageFilter.GaussianBlur(blur))); h[..., 3] = (h[..., 3] * k).astype(np.uint8)
    o = Image.fromarray(h, 'RGBA'); o.alpha_composite(im)
    return np.array(o), bool(hit.any())

def hot(px, lim=0):
    rgb = px[..., :3].astype(np.int16); a = px[..., 3] > 0
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # the lens and the sun (pale warm), and the amber lamps; the gold conduits stay unlit
    pale = (r > 225) & (g > 180) & (b > 120) & (r - b > 25)
    amber = (r > 215) & (g > 110) & (g < 200) & (b < 90)
    return a & (pale | amber)

def glow_ship(px): return _halo(px, hot(px))
def glow_core(px): return _halo(px, hot(px), 0.8, 1.2)
def glow_sat(px): return _halo(px, hot(px))

if __name__ == '__main__':
    import sys
    S = sys.argv[1]
    P = ship()
    comp = Image.new('RGBA', P['hullL'].shape[1::-1], (40, 26, 30, 255))
    for k in ('hullL', 'hullR'): comp.alpha_composite(Image.fromarray(P[k], 'RGBA'))
    comp.resize((comp.width * 3, comp.height * 3), Image.NEAREST).save(f'{S}/hs_ship.png'); print('ship', comp.size)
    for nm, f in (('core', core), ('sat', sat)):
        c = f(); im = Image.new('RGBA', c.shape[1::-1], (40, 26, 30, 255)); im.alpha_composite(Image.fromarray(c, 'RGBA'))
        im.resize((im.width * 6, im.height * 6), Image.NEAREST).save(f'{S}/hs_{nm}.png'); print(nm, im.size)
