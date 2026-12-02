# Dec 2 (Pat): the player's jet redrawn by Gemini over the old outline ("Nice!"). Sampled on Gemini's own pixel
# grid, area-sampled onto the old sprite's box (82x112, the same silhouette and centre), then the glow, the five
# infection stages and the roll frames are rebuilt from it.
#   python3 tools/art/fx/gemini_ship.py      (then python3 tools/art/steel/roll.py and tools/art/fx/rival.py)
import os, sys, json, numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import gemini_heliostat as GHS
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..')); PIX = os.path.join(ROOT, 'art', 'pixel')
SRC = 'ship_gemini_v1.png'
# the ship's box in Gemini's picture (source pixels) and in the old sprite (sprite pixels, inclusive-exclusive)
GBOX = (69, 827, 42, 1116)
OBOX = (7, 75, 4, 104)

def hull():
    G, M, (fx, fy, p) = GHS.native(SRC, 4)
    P = 20; G = np.pad(G, ((P, P), (P, P), (0, 0))); M = np.pad(M, P)
    gx0, gx1, gy0, gy1 = GBOX; ox0, ox1, oy0, oy1 = OBOX
    sx = (gx1 - gx0) / (ox1 - ox0); sy = (gy1 - gy0) / (oy1 - oy0)
    box = ((gx0 - ox0 * sx - fx) / p + P, (gy0 - oy0 * sy - fy) / p + P,
           (gx0 + (82 - ox0) * sx - fx) / p + P, (gy0 + (112 - oy0) * sy - fy) / p + P)
    px, = GHS.area(G, [M], box, (82, 112), 32, 70)
    a = px[..., 3] > 0; c = px[..., :3].astype(int)
    # the magenta fringe on the rim becomes outline ink
    pink = a & (c[..., 0] - c[..., 1] > 30) & (c[..., 2] - c[..., 1] > 30)
    px[pink, :3] = GHS.OL
    # a one-pixel ink rim all round, so the silhouette holds on any background
    p1 = np.pad(a, 1); inner = p1[:-2, 1:-1] & p1[2:, 1:-1] & p1[1:-1, :-2] & p1[1:-1, 2:]
    rim = a & ~inner
    dark = c.sum(-1) < 150
    px[rim & ~dark, :3] = (px[rim & ~dark, :3] * 0.35 + np.array(GHS.OL) * 0.65).astype(np.uint8)
    return px

def glow(px):
    """the wing stripes and nose spine in red and amber, the engines in cyan, blurred"""
    c = px[..., :3].astype(int); a = px[..., 3] > 0
    red = a & (c[..., 0] > 170) & (c[..., 1] < 120) & (c[..., 2] < 130)
    amber = a & (c[..., 0] > 200) & (c[..., 1] > 140) & (c[..., 2] < 170) & (c[..., 0] - c[..., 2] > 50)
    g = np.zeros(px.shape, np.uint8)
    g[red] = (230, 40, 60, 255); g[amber] = (255, 150, 70, 255)
    # engine glow: two cyan blobs at the nozzles, where the old art had them
    old = np.array(Image.open(os.path.join(PIX, 'st_ship_glow.png')).convert('RGBA'))
    cyan = (old[..., 2].astype(int) > old[..., 0] + 20) & (np.arange(112)[:, None] > 95)
    im = Image.fromarray(g).filter(ImageFilter.GaussianBlur(2.0))
    a2 = np.array(im).astype(np.float32); a2[..., 3] = np.minimum(255, a2[..., 3] * 2.2)
    out = Image.fromarray(a2.astype(np.uint8)); oc = old.copy(); oc[~cyan] = 0
    out.alpha_composite(Image.fromarray(oc))
    return out

def main():
    px = hull()
    Image.fromarray(px, 'RGBA').save(os.path.join(PIX, 'st_ship.png'))
    glow(px).save(os.path.join(PIX, 'st_ship_glow.png'))
    import possessed
    st = possessed.jet_stages(os.path.join(PIX, 'st_ship.png'))
    man = json.load(open(os.path.join(PIX, 'manifest.json')))
    for k, im in enumerate(st[1:], 2):
        im.save(os.path.join(PIX, 'st_ship_s%d.png' % k)); man['st_ship_s%d' % k] = dict(man['st_ship'])
    json.dump(man, open(os.path.join(PIX, 'manifest.json'), 'w'), indent=1, sort_keys=True)

if __name__ == '__main__': main()
