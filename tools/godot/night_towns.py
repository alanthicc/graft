# Extra cities for the end of High Orbit (Pat, Dec 27). Cut from the planet's own painted city lights (picture 0, before they turn out of
# sight), turned over so the coast isn't recognised, black made clear. Writes bio_pl_town0..2; bg.gd (_cities) sets them on the globe.
# Run from the repository's top folder: python3 tools/godot/night_towns.py
import json
import numpy as np
from PIL import Image

T = Image.Transpose
CUTS = [((335, 514, 407, 580), [T.FLIP_LEFT_RIGHT]), ((354, 584, 410, 640), [T.TRANSPOSE]), ((400, 508, 449, 588), [T.ROTATE_90])]
src = Image.open('godot/art/bio_pl_00.png').convert('RGB').resize((450, 640), Image.NEAREST)
sizes = {}
for i, (box, turns) in enumerate(CUTS):
    im = src.crop(box)
    for t in turns: im = im.transpose(t)
    a = np.asarray(im).astype(float)
    lv = a.max(2)
    al = np.where(lv > 24, np.clip(lv / 226.0, 0, 1), 0)
    out = np.dstack([np.clip(a / np.maximum(al, 0.01)[..., None], 0, 255) * (al > 0)[..., None], al * 255]).round().astype(np.uint8)
    im = Image.fromarray(out, 'RGBA')
    sizes[f'bio_pl_town{i}'] = im.size
    for d in ('godot/art', 'art/pixel'): im.resize((im.width * 2, im.height * 2), Image.NEAREST).save(f'{d}/bio_pl_town{i}.png')
for p, pivot, kw in (('godot/art/manifest.json', True, dict(separators=(',', ':'), sort_keys=True)), ('art/pixel/manifest.json', False, dict(indent=1, sort_keys=True))):
    m = json.load(open(p))
    for k, (w, h) in sizes.items(): m[k] = {'w': float(w), 'h': float(h), 'px': 0.0, 'py': 0.0} if pivot else {'w': w, 'h': h}
    json.dump(m, open(p, 'w'), **kw)
print(sizes)
