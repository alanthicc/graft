# The Pale Admiral's red arrow (was a spear) (Pat's play note Dec 18: "A red spear or something bigger and more aggressive? It will
# still be red so the player knows its ungraftable"). Same recipe as the thorn in tools/art/fx/bullets.py (outline,
# hard red bands, a glint down the spine, 16 headings drawn at art size, no free rotation), about twice as long.
#   python3 tools/godot/lance.py   (writes godot/art/pb_lance<d>_<f>.png and merges them into godot/art/manifest.json)
import importlib.util, json, math, os
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
spec = importlib.util.spec_from_file_location('bullets', os.path.join(ROOT, 'tools', 'art', 'fx', 'bullets.py'))
B = importlib.util.module_from_spec(spec); spec.loader.exec_module(B)
OUT = os.path.join(ROOT, 'godot', 'art')
# pointing +x, an arrow from a bow (Pat's note Dec 18 5:32 PM: "look like arrows from a bow. Not an alien ship"):
# a narrow barbed head, a thin shaft, and two swept fletching vanes at the tail
SPEAR = [(16.5, 0), (8.0, -4.6), (10.0, -1.0), (-9.0, -1.0), (-12.0, -4.2), (-16.0, -4.2), (-13.5, -1.0), (-13.5, 1.0),
         (-16.0, 4.2), (-12.0, 4.2), (-9.0, 1.0), (10.0, 1.0), (8.0, 4.6)]
N = 35

def main():
    man_p = os.path.join(OUT, 'manifest.json'); man = json.load(open(man_p))
    for d in range(16):
        for f in range(2):
            img = B.rotated(N, SPEAR, d * 2 * math.pi / 16, B.THORN, f, [12, 7])
            name = 'pb_lance%d_%d' % (d, f)
            Image.fromarray(img, 'RGBA').resize((N * 2, N * 2), Image.NEAREST).save(os.path.join(OUT, name + '.png'))
            man[name] = {'w': float(N), 'h': float(N)}
    json.dump(man, open(man_p, 'w'), indent=0, sort_keys=True)
    print('wrote 32 lance frames')

if __name__ == '__main__': main()
