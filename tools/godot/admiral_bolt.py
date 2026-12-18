# The Pale Admiral's red shot: a barbed energy bolt (Pat's notes Dec 18: "A red spear or something bigger and more
# aggressive"; then "its a barbed energy shot"; 5:50 PM: "we'll try this and see how it looks in game"). Cut from
# Pat's Gemini picture tools/godot/src/admiral_bolt_gemini.png (red bolt on black): brightness becomes alpha, the
# colour is un-premultiplied and put on the bullet red ramp, the bolt is widened 2x so the barbs read at game size, and each of the 16 headings
# is turned on the full-size picture and then reduced to art size (no free rotation of a small sprite). Frame 1 is
# the same bolt with the core a step hotter, so it flickers. Writes godot/art/pb_lance<d>_<f>.png (look 11).
#   python3 tools/godot/admiral_bolt.py [--preview out.png]
import json, math, os, sys
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'godot', 'src', 'admiral_bolt_gemini.png')
OUT = os.path.join(ROOT, 'godot', 'art')
L = 46            # art pixels tip to tail
WIDEN = 2.0
# the colour comes from the bullet red ramp by brightness, so it reads red, never pink (pink means graftable)
RAMP = [(0.0, (0x5a, 0x04, 0x0c)), (0.35, (0xa8, 0x0c, 0x1c)), (0.6, (0xe0, 0x1a, 0x26)), (0.8, (0xff, 0x40, 0x3a)), (0.93, (0xff, 0x9a, 0x80)), (1.0, (0xff, 0xf0, 0xe4))]
N = 49            # square frame, art pixels

def source():
    im = np.array(Image.open(SRC).convert('RGB')).astype(float) / 255.0
    a = im.max(2)
    a = np.clip((a - 0.06) / 0.94, 0, 1)             # the black ground goes fully clear
    rgb = np.where(a[..., None] > 0, np.clip(im / np.maximum(a[..., None], 1e-3), 0, 1), 0)
    ys, xs = np.nonzero(a > 0.02)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgba = np.dstack([rgb, a])[y0:y1, x0:x1]
    h, w = rgba.shape[:2]
    S = 8                                              # work at 8 px per art pixel, then reduce
    th, tw = L * S, max(1, int(round(w * L / h * WIDEN * S)))
    pm = rgba.copy(); pm[..., :3] *= pm[..., 3:4]      # premultiplied, so the resize doesn't fringe dark
    img = Image.fromarray((pm * 255).astype(np.uint8), 'RGBA').resize((tw, th), Image.LANCZOS)
    big = Image.new('RGBA', (N * S, N * S), (0, 0, 0, 0))
    big.paste(img, ((N * S - tw) // 2, (N * S - th) // 2))
    return big, S

def frame(big, S, d, f):
    deg = d * 360.0 / 16 - 90.0                        # the picture points down (+y); heading 0 is +x
    r = big.rotate(-deg, resample=Image.BICUBIC)       # PIL turns counter-clockwise
    s = np.array(r.resize((N, N), Image.BOX)).astype(float) / 255.0
    a = s[..., 3]
    rgb = np.where(a[..., None] > 0, s[..., :3] / np.maximum(a[..., None], 1e-3), 0)
    lum = rgb.max(2) * 0.35 + rgb.min(2) * 0.65        # white core high, saturated red low
    if f == 1: lum = np.clip(lum * 1.08 + 0.03, 0, 1)
    xs = [k for k, _ in RAMP]
    rgb = np.dstack([np.interp(lum, xs, [c[i] / 255.0 for _, c in RAMP]) for i in range(3)])
    a = np.where(a < 0.08, 0, a)
    # a hard step for the body, the soft halo kept faint: the body reads as a shape, the glow as light
    a = np.where(a > 0.55, 1.0, a * 0.8)
    out = np.dstack([rgb, a])
    return (np.clip(out, 0, 1) * 255).round().astype(np.uint8)

def main():
    big, S = source()
    frames = {}
    for d in range(16):
        for f in range(2): frames['pb_lance%d_%d' % (d, f)] = frame(big, S, d, f)
    pv = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    if pv:
        z = 4; bg = (14, 12, 20, 255)
        sheet = Image.new('RGBA', (N * z * 8, N * z * 2), bg)
        for i, d in enumerate(range(0, 16, 2)):
            for f in range(2):
                sheet.alpha_composite(Image.fromarray(frames['pb_lance%d_%d' % (d, f)]).resize((N * z, N * z), Image.NEAREST), (i * N * z, f * N * z))
        sheet.save(pv); return
    man_p = os.path.join(OUT, 'manifest.json'); man = json.load(open(man_p))
    for k, a in frames.items():
        Image.fromarray(a, 'RGBA').resize((N * 2, N * 2), Image.NEAREST).save(os.path.join(OUT, k + '.png'))
        man[k] = {'h': float(N), 'w': float(N)}
    json.dump(man, open(man_p, 'w'), indent=0, sort_keys=True)
    print('wrote 32 bolt frames')

if __name__ == '__main__': main()
