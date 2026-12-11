"""Dec 11 (Pat, Stage 1 new-look test): exports the gunship-family sprites into art/pixel for the test-only stage.
Sources: the drone (style_family.py OUTDIR), the gunship (style_gunship.py OUTDIR) and the battleship fight pieces
(the fight test page's site folder: bodies b0..b3, craters, chunks, flames, turret heads). Every PNG is saved 1:1 at art
pixels; the manifest width is the art width, so spr(k, x, y, 1) draws it at one art pixel = 2 screen pixels and the
battleship is drawn with spr(..., 2) like the fight page (two art pixels per hull pixel).
Usage: python3 tools/art/fx/s1new_export.py FAMDIR GSHIPDIR FIGHTDIR
"""
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from style_gunship import flames
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel')

def main():
    fam, gs, fg = sys.argv[1:4]
    mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp))
    for k in [k for k in man if k.startswith(('nl_', 'bs_'))]: del man[k]
    def put(name, im):
        im = im.convert('RGBA'); im.save(os.path.join(OUT, name + '.png'), optimize=True)
        man[name] = {'w': float(im.width), 'h': float(im.height), 'px': 0.0, 'py': 0.0}
    dr = Image.open(f'{fam}/drone.png'); put('nl_drone', dr); put('nl_drone_glow', Image.open(f'{fam}/drone_glow.png'))
    for i, f in enumerate(flames(dr)): put('nl_drone_fl%d' % i, f)
    put('nl_gship', Image.open(f'{gs}/gship.png')); put('nl_gship_glow', Image.open(f'{gs}/gship_glow.png'))
    for i in (0, 1): put('nl_gship_fl%d' % i, Image.open(f'{gs}/gship_fl{i}.png'))
    for b in ('b0', 'b1', 'b1L', 'b1R', 'b1LR', 'b3'):
        im = Image.open(f'{fg}/{b}.png').convert('RGBA'); put('bs_' + b, im)
        a = np.asarray(im).copy(); a[..., :3] = 0; a[..., 3] = np.where(a[..., 3] > 0, 255, 0)
        put('bs_sh_' + b, Image.fromarray(a, 'RGBA'))   # the hull's shadow: a flat black silhouette, drawn faint
    for n in ['c%d' % i for i in range(4)] + ['tur%d' % i for i in range(4)] + ['chunkL', 'chunkR', 'fl0', 'fl1']:
        put('bs_' + n, Image.open(f'{fg}/{n}.png'))
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    meta = json.load(open(f'{fg}/meta.json'))
    print('sockets', meta['sock'], 'Lf', meta.get('Lf'))
if __name__ == '__main__': main()
