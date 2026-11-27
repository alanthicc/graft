"""Import Pat's AI-made art (art/source/*.jpg, flat green background) into game sprites.

Each sprite is keyed, cropped, scaled to PPU pixels per game unit and written to art/sprites/NAME.png,
with an entry in art/sprites/manifest.json: w, h (game units) and px, py, the offset in game units from
the image centre to the point that lands on the draw position (the sprite's pivot).
NAME_glow.png sprites hold only the glowing pixels, drawn additively so they can pulse.
Run: python3 tools/art/import.py
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from key import key, save

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SRC, OUT = os.path.join(ROOT, 'art', 'source'), os.path.join(ROOT, 'art', 'sprites')
PPU = 8

def glow_mask(rgba):
    """Soft mask of the glowing bits: bright, saturated cyan, magenta and red (veins, eyes, engines)."""
    rgb, a = rgba[..., :3], rgba[..., 3]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(-1)
    ramp = lambda v, lo, hi: np.clip((v - lo) / (hi - lo), 0, 1)
    magenta = ramp(r - g, 0.08, 0.25) * ramp(b - g, 0.1, 0.25) * ramp(mx, 0.5, 0.75)
    cyan = ramp(b - r, 0.1, 0.3) * ramp(g - r, 0.05, 0.2) * ramp(mx, 0.4, 0.65)
    red = ramp(r, 0.55, 0.75) * ramp(0.35 - g, 0, 0.15) * ramp(0.4 - b, 0, 0.15)
    return np.clip(magenta + cyan + red, 0, 1) * a

def blur(m, rad):
    im = Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8), 'L').filter(ImageFilter.GaussianBlur(rad))
    return np.asarray(im).astype(np.float32) / 255

def emit(name, rgba, box, s, origin, man, glow=False):
    """box = crop in source pixels; s = game units per source pixel; origin = source pixel of the pivot."""
    x0, y0, x1, y1 = box
    crop = rgba[y0:y1, x0:x1].copy()
    w, h = (x1 - x0) * s, (y1 - y0) * s
    W, H = max(1, round(w * PPU)), max(1, round(h * PPU))
    # premultiply, resize, unpremultiply so edges stay clean
    pm = np.dstack([crop[..., :3] * crop[..., 3:4], crop[..., 3]])
    pm = np.asarray(Image.fromarray((pm * 255).astype(np.uint8), 'RGBA').resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
    a = pm[..., 3:4]; rgb = np.where(a > 1e-3, pm[..., :3] / np.maximum(a, 1e-3), 0)
    out = np.dstack([np.clip(rgb, 0, 1), a[..., 0]])
    save(out, os.path.join(OUT, name + '.png'))
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    man[name] = dict(w=round(w, 3), h=round(h, 3), px=round((origin[0] - cx) * s, 3), py=round((origin[1] - cy) * s, 3))
    print(f'{name}: {W}x{H}px, {w:.1f}x{h:.1f} units')
    if glow:
        gm = glow_mask(rgba)[y0:y1, x0:x1]
        gm = np.maximum(gm, blur(gm, 3) * 0.8)
        full = np.zeros_like(rgba); full[y0:y1, x0:x1] = np.dstack([np.clip(crop[..., :3] + 0.15, 0, 1), gm])
        emit(name + '_glow', full, box, s, origin, man)

def main():
    mpath = os.path.join(OUT, 'manifest.json')
    man = json.load(open(mpath)) if os.path.exists(mpath) else {}
    man.pop('ship', None)
    old = os.path.join(OUT, 'ship.png')
    if os.path.exists(old): os.remove(old)

    # ---- the player ship (ship_whole.jpg): hull + glowing veins, and the organ as its own layer so it can beat
    ship = key(os.path.join(SRC, 'ship_whole.jpg'))
    s = 0.042                                   # game units per source pixel: about 36 units wingtip to wingtip
    origin = (508, 600 - 1.6 / s)               # the red heart of the organ sits at (0, 1.6), just under the core
    emit('ship_hull', ship, (70, 34, 954, 944), s, origin, man, glow=True)
    yy, xx = np.mgrid[0:1024, 0:1024]
    oc, orad = (505, 555), (100, 150)
    ell = ((xx - oc[0]) / orad[0]) ** 2 + ((yy - oc[1]) / orad[1]) ** 2
    r, g, b, a = (ship[..., i] for i in range(4))
    flesh = np.clip((r - g - 0.08) * 6, 0, 1) * np.clip((r - 0.22) * 6, 0, 1)
    m = blur(flesh * np.clip((1 - ell) * 3, 0, 1) * a, 1.2)
    organ = np.dstack([ship[..., :3], m])
    emit('ship_organ', organ, (oc[0] - orad[0], oc[1] - orad[1], oc[0] + orad[0], oc[1] + orad[1]), s, oc, man)
    man['ship_organ']['ax'] = round((oc[0] - origin[0]) * s, 3); man['ship_organ']['ay'] = round((oc[1] - origin[1]) * s, 3)

    # ---- the needler (needler_parts.jpg): body and one wing, used four times
    parts = key(os.path.join(SRC, 'needler_parts.jpg'))
    s = 0.038
    emit('needler_body', parts, (392, 8, 618, 1016), s, (505, 512), man, glow=True)
    emit('needler_wing', parts, (16, 283, 369, 423), s, (345, 340), man)

    json.dump(man, open(mpath, 'w'), indent=1, sort_keys=True)

if __name__ == '__main__':
    main()
