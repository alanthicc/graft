# Dec 3 (Pat): Stage 1's launch carrier and its lift-fan rotor, redrawn by Gemini from an outline-locked reference
# (the old st_carrier with its four fan wells emptied, on magenta, at 2x). The carrier is scaled straight back onto
# the old sprite's canvas, so the anchor (your ship on the catapult) and the sprite's size stay the same; the glow is
# its own cyan and amber lights, blurred; the shadow is its silhouette. The rotor (seven curved blades in a ring) is
# keyed, then turned through one blade gap in ROT_N steps and shrunk to the wells' size: st_rotor_<n>, which the game
# cycles to spin the fans. Run after tools/art/steel/stage1bg.py, which bakes the older carrier and rotor.
#   python3 tools/art/fx/gemini_carrier.py
import json, os, sys, numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from gemini_heliostat import keyed
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
GEN, OUT = os.path.join(ROOT, 'art', 'gen'), os.path.join(ROOT, 'art', 'pixel')
W, H = 448, 1208            # the carrier's canvas (2 px per game unit), as before
K = W / 624                 # Gemini's picture -> canvas pixels (it kept the reference's framing)
WELL_R = 47 * K / 2         # the dark wells' radius in game units (47 source pixels)
ROT_N = 12

def rgba(name):
    a = np.array(Image.open(os.path.join(GEN, name)).convert('RGB')).astype(np.int16)
    m = keyed(a)
    out = np.zeros(a.shape[:2] + (4,), np.uint8); out[..., :3] = a; out[..., 3] = m * 255
    # pull the magenta fringe on the edge toward the outline colour
    edge = m & ~np.array(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5))).astype(bool)
    out[edge, :3] = np.minimum(out[edge, :3], np.array([40, 40, 48]))
    return Image.fromarray(out)

def shrink(im, size):
    """area-sample with the colour weighted by coverage, so the edge doesn't pick up the dark keyed background"""
    a = np.array(im).astype(np.float32); al = a[..., 3:] / 255
    pm = Image.fromarray(np.clip(a[..., :3] * al, 0, 255).astype(np.uint8)).resize(size, Image.LANCZOS)
    cov = np.array(Image.fromarray((al[..., 0] * 255).astype(np.uint8)).resize(size, Image.LANCZOS)).astype(np.float32) / 255
    rgb = np.array(pm).astype(np.float32) / np.maximum(cov[..., None], 1e-3)
    o = np.zeros(size[::-1] + (4,), np.uint8); o[..., :3] = np.clip(rgb, 0, 255)
    o[..., 3] = np.where(cov > 0.5, 255, 0)
    return Image.fromarray(o).filter(ImageFilter.UnsharpMask(1.2, 60, 2))

def main():
    man_p = os.path.join(OUT, 'manifest.json'); man = json.load(open(man_p))
    src = rgba('carrier_gemini.jpg')
    sw, sh = round(src.size[0] * K), round(src.size[1] * K)
    car = Image.new('RGBA', (W, H), (0, 0, 0, 0)); car.alpha_composite(shrink(src, (sw, sh)), (0, 0))
    a = np.array(car); a[a[..., 3] == 0] = 0; car = Image.fromarray(a)
    car.save(os.path.join(OUT, 'st_carrier.png'))
    d = man['st_carrier']
    # the glow: its saturated, bright lights (the cyan engines and screens, the amber hazard marks), blurred
    f = a[..., :3].astype(np.int16); mx, mn = f.max(2), f.min(2)
    lit = (a[..., 3] > 0) & (mx - mn > 70) & (mx > 140)
    g = np.zeros_like(a); g[lit] = a[lit]; g[lit, 3] = 255
    g = np.array(Image.fromarray(g).filter(ImageFilter.GaussianBlur(2.4))).astype(np.float32)
    g[..., 3] = np.minimum(255, g[..., 3] * 2.2)
    Image.fromarray(g.astype(np.uint8)).save(os.path.join(OUT, 'st_carrier_glow.png')); man['st_carrier_glow'] = dict(d)
    shd = np.zeros_like(a); shd[a[..., 3] > 0] = [4, 8, 16, 255]
    Image.fromarray(shd).save(os.path.join(OUT, 'st_carrier_shadow.png')); man['st_carrier_shadow'] = dict(d)
    # the rotor: its ring fills the well
    rot = rgba('rotor_gemini.jpg'); c = (511.5, 511.5)
    D = int(round(WELL_R * 2 * 2)) | 1  # odd, so the centre falls on a pixel
    for n in range(ROT_N):
        r = rot.rotate(-(360 / 7) * n / ROT_N, resample=Image.BICUBIC, center=c).crop((53, 53, 971, 971))
        im = shrink(r, (D, D))
        p = Image.new('RGBA', (D + 4, D + 4), (0, 0, 0, 0)); p.alpha_composite(im, (2, 2))
        p.save(os.path.join(OUT, 'st_rotor_%d.png' % n))
        man['st_rotor_%d' % n] = {'w': (D + 4) / 2, 'h': (D + 4) / 2, 'px': 0, 'py': 0}
    json.dump(man, open(man_p, 'w'), indent=1)
    # the wells' centres in game units, for the game's fan list
    for gx, gy in ((62, 487), (562, 487), (62, 1291), (562, 1291)):
        print('well', round((gx * K - 4) / 2 - 110, 1), round((gy * K - 4) / 2 - 266, 1), 'r', round(WELL_R, 1))

if __name__ == '__main__':
    main()
