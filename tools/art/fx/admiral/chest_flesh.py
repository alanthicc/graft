"""Admiral chest flesh (Pat Dec 15): gen registered identity to reference crop v2
(560x660, hull source box (184,500)-(680,1096) at (32,32)). Two chevron plates
only: plate sprites cut from reference, flesh sprites from Pat generation, both
clipped to the diff mask. Hull sprite mapping: source bbox (88,73), scale
722/681=1.0602; ref (x,y) -> hull ((64+x)*1.0602,(395+y)*1.0602)."""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
REF = os.path.expanduser('~/workspace/goals/graft-game-development/files/graft-admiral-chest-flesh-reference-v2-2026-12-15.png')
GEN = os.path.expanduser('~/workspace/user/files/1797391838555_5_ws9u.png')
OUT = os.path.join(ROOT, 'art/pixel')
SC = 722 / 681

def nonmag(a): return ~((a[:, :, 0] > 180) & (a[:, :, 1] < 110) & (a[:, :, 2] > 180))

ref = Image.open(REF).convert('RGB')
gen = Image.open(GEN).convert('RGB').resize(ref.size, Image.LANCZOS)  # identity registration (gate: IoU .9977)
R, G = np.asarray(ref).astype(np.int16), np.asarray(gen).astype(np.int16)
diff = np.abs(R - G).mean(axis=2)
both = nonmag(R) & nonmag(G)

def plate_mask(x0, x1, y0=160, y1=335):
    m = np.zeros(diff.shape, bool)
    m[y0:y1, x0:x1] = both[y0:y1, x0:x1] & (diff[y0:y1, x0:x1] > 35)
    m = ndimage.binary_closing(m, iterations=3)
    m = ndimage.binary_dilation(m, iterations=2)
    lab, n = ndimage.label(m)
    sizes = ndimage.sum(m, lab, range(1, n + 1))
    keep = np.zeros_like(m)
    for i, s in enumerate(sizes, 1):
        if s > 250: keep |= lab == i
    keep = ndimage.binary_fill_holes(keep)
    keep &= both
    return keep

masks = {'L': plate_mask(150, 272), 'R': plate_mask(288, 412)}
man = json.load(open(os.path.join(OUT, 'manifest.json')))
info = {}
for side, m in masks.items():
    ys, xs = np.where(m)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    # feathered alpha from mask
    a = ndimage.gaussian_filter(m.astype(np.float32), 1.2)
    alpha = np.clip(a * 255, 0, 255).astype(np.uint8)
    for kind, src in (('p', ref), ('F', gen)):
        name = f'bio_adm2_chest_{kind}{side}'
        im = np.dstack([np.asarray(src), alpha]).astype(np.uint8)[y0:y1, x0:x1]
        img = Image.fromarray(im, 'RGBA')
        tw, th = round(img.width * SC), round(img.height * SC)
        img = img.resize((tw, th), Image.LANCZOS)
        arr = np.asarray(img).copy(); arr[:, :, 3] = np.where(arr[:, :, 3] > 110, 255, 0)
        img = Image.fromarray(arr, 'RGBA').quantize(colors=64, method=Image.FASTOCTREE)
        img.save(os.path.join(OUT, name + '.png'), optimize=True)
        man[name] = {'w': float(tw), 'h': float(th), 'px': 0.0, 'py': 0.0}
        print(name, tw, th, os.path.getsize(os.path.join(OUT, name + '.png')))
    # centre offset from hull centre (361, 524.5) in hull-sprite px
    cx = (64 + (x0 + x1) / 2) * SC - 361
    cy = (395 + (y0 + y1) / 2) * SC - 524.5
    info[side] = dict(bbox=[int(x0), int(y0), int(x1), int(y1)], px=int(m.sum()),
                      off=[round(float(cx), 1), round(float(cy), 1)])
    print(side, info[side], 'pct crop', round(100 * m.sum() / (560 * 660), 2),
          'pct hull', round(100 * m.sum() / nonmag(R).sum(), 2))
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)

# proof: ref / gen / diff heat / plates-off composite, centre 360-wide window at game scale
def window(im):
    # ref x 100..460 (360 wide) -> hull px 382 wide, near true game size
    return im.crop((100, 60, 460, 560)).resize((382, 530), Image.LANCZOS)
heat = np.zeros((*diff.shape, 3), np.uint8)
heat[:, :, 0] = np.clip(diff * 4, 0, 255)
heat[~both] = (40, 0, 40)
comp = np.asarray(ref).copy()
for m in masks.values(): comp[m] = np.asarray(gen)[m]
panels = [('reference (plates on)', window(ref)), ('Pat gen (registered)', window(gen)),
          ('diff heat', window(Image.fromarray(heat))), ('plates off composite', window(Image.fromarray(comp)))]
W = sum(p.width for _, p in panels) + 30
sheet = Image.new('RGB', (W, 570), (18, 16, 24))
d = ImageDraw.Draw(sheet); x = 0
for label, p in panels:
    sheet.paste(p, (x, 30)); d.text((x + 6, 8), label, fill=(240, 235, 220)); x += p.width + 10
out = os.path.expanduser('~/workspace/goals/graft-game-development/files/graft-admiral-chest-flesh-proof-2026-12-15.png')
sheet.save(out); print('proof', out, sheet.size)
print(json.dumps(info))
