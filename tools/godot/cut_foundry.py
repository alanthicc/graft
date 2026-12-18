"""Cut Codex's Foundry packages (lab branch, laboratory/foundry/<pkg>/) into High Orbit's Godot art (Dec 18).

Each package carries modern.png (the art as approved). Its frames go to godot/art/<key>.png with manifest entries.
Then, as for every enemy (Pat's Dec 18 recolor pick), run tools/godot/enemy_recolor.py other on the new frames
(Lancer: --mask 47,82,9.5,13) and tools/godot/make_looks.py for the Classic and New Arcade looks.

  spear-v06   7 banks  98x168  -> bio_r4_k0..6
  lancer-v01  7 banks  94x209  -> bio_lc_k0..6, plus charge.png -> bio_lc_charge (white mask, tinted in game)
  pod-v04     33 shutter frames 90x78 (11 x 3 grid) -> bio_pv_0..32

usage: python3 tools/godot/cut_foundry.py <dir holding spear-v06/ lancer-v01/ pod-v04/>
  (git show origin/lab/reproducible-toolkit:laboratory/foundry/<pkg>/<file> > <dir>/<pkg>/<file>)
  Diver v1 (87854cac) went in earlier the same way.
"""
import json, os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
ART = os.path.join(ROOT, 'godot', 'art')
SRC = sys.argv[1]

PKGS = [  # package, key, cell w, cell h, columns, frames, name of frame i
    ('spear-v06', 98, 168, 7, 7, lambda i: 'bio_r4_k%d' % i),
    ('lancer-v01', 94, 209, 7, 7, lambda i: 'bio_lc_k%d' % i),
    ('pod-v04', 90, 78, 11, 33, lambda i: 'bio_pv_%d' % i),
]

man_p = os.path.join(ART, 'manifest.json')
man = json.load(open(man_p))

def put(im, rel):
    p = os.path.join(ART, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, optimize=True)

for pkg, w, h, cols, n, name in PKGS:
    sheet = Image.open(os.path.join(SRC, pkg, 'modern.png')).convert('RGBA')
    assert sheet.size == (cols * w, ((n + cols - 1) // cols) * h), (pkg, sheet.size)
    for i in range(n):
        x, y = (i % cols) * w, (i // cols) * h
        put(sheet.crop((x, y, x + w, y + h)), name(i) + '.png')
        man[name(i)] = {'h': float(h), 'px': 0.0, 'py': 0.0, 'w': float(w)}
    if pkg == 'lancer-v01':
        put(Image.open(os.path.join(SRC, pkg, 'charge.png')).convert('RGBA'), 'bio_lc_charge.png')
        man['bio_lc_charge'] = {'h': 209.0, 'px': 0.0, 'py': 0.0, 'w': 94.0}

json.dump(dict(sorted(man.items())), open(man_p, 'w'), indent=0)
print('cut', ', '.join(p[0] for p in PKGS))
