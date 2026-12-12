# Dec 12 (Pat: "Lets move on with version 3", "Can you make this work for Focus mode", "push it all to the test build"):
# the hunter ship v3 and its one Focus move into the game. anim.py (run from this folder) builds the four frames from
# Pat's two Gemini pictures (open, two in-betweens, Focus) at 89x114 art px; this writes them as hv_ship0..3 with the
# pivot on the caged heart (the hit area), and two stepped cyan flame frames hv_fl0/1 on the same canvas and pivot.
import os, json, re
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
GEN = os.path.join(ROOT, 'art', 'gen', 'bioarmour', 'hunter_v3'); OUT = os.path.join(ROOT, 'art', 'pixel')
HEART = (45.0, 49.5)                       # caged heart on the 89x114 frame
src = open(os.path.join(HERE, 'cut.py')).read()
exec(re.search(r'^CY\s*=.*$', src, re.M).group(0))
exec('def flame' + src.split('def flame')[1].split('res = res.copy()')[0])
def main():
    mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp))
    for k in [k for k in man if k.startswith('hv_')]: del man[k]
    def put(name, im):
        im.save(os.path.join(OUT, name + '.png'), optimize=True)
        man[name] = {'w': float(im.width), 'h': float(im.height), 'px': HEART[0] - im.width / 2, 'py': HEART[1] - im.height / 2}
    fr = [Image.open(os.path.join(GEN, 'fo_%d.png' % i)).convert('RGBA') for i in range(4)]
    for i, f in enumerate(fr): put('hv_ship%d' % i, f)
    x0, y0, y1 = 30, 70, 1102; sc = 112 / (y1 - y0)
    for ph, L in enumerate((9, 11)):
        f = Image.new('RGBA', fr[0].size)
        for cx in (365, 504): flame(f, (cx - x0) * sc + 1, int((965 - y0) * sc + 1), L, 5, ph)
        put('hv_fl%d' % ph, f)
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print('hunter v3 written', fr[0].size)
if __name__ == '__main__': main()
