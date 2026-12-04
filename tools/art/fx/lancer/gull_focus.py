# Dec 4 (Pat: "do we do completely new renders for the focus modes and hide the transformation behind an effect?"):
# the Gull's designed Focus form, painted from Pat's Gemini picture art/gen/ship_gull_focus_gemini.jpg (made from
# the open Gull's picture and the Arrowhead shape guide). Same framing as the open picture, 12 px a ship texel, so it
# comes down 6x to the plates' 2.3 px a game unit. The picture's core opening (448, 545) is the pivot, so the game's
# red core sits in it. The steel is repainted to the jet's gunmetal (jetpaint.repaint); the gold trim and the red
# lights stay as painted. Writes art/pixel/sg_focus.png and its manifest entry.
# Run: python3 tools/art/fx/lancer/gull_focus.py
import os, sys, json
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import jetpaint
ROOT = os.path.join(HERE, '..', '..', '..', '..'); OUT = os.path.join(ROOT, 'art', 'pixel')
PIC = os.path.join(ROOT, 'art', 'gen', 'ship_gull_focus_gemini.jpg')
CORE = (448, 545); K = 6.0; D = 2.3

def main():
    a = np.array(Image.open(PIC).convert('RGB')).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    key = ((r > 150) & (b > 150) & (g < 130)) | ((r > g + 70) & (b > g + 70))
    al = Image.fromarray(np.where(key, 0, 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))   # no magenta fringe
    im = Image.fromarray(a.astype(np.uint8)); im.putalpha(al)
    W, H = round(im.width / K), round(im.height / K)
    rgb = np.array(im.convert('RGB').resize((W, H), Image.BOX)).astype(int)
    A = np.array(al.resize((W, H), Image.BOX)) > 140
    o = np.dstack([rgb, np.where(A, 255, 0)]).astype(np.uint8)
    o = jetpaint.repaint(o); o[~A] = 0
    # a crisp dark ink line round the whole silhouette, a pixel outside it (the 6x shrink blurs the picture's own)
    o = np.pad(o, ((1, 1), (1, 1), (0, 0))); x_off = 1; m = o[..., 3] > 0
    ring = np.array(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
    o[ring & ~m] = (14, 18, 26, 255)
    ys, xs = np.nonzero(o[..., 3]); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    o = o[y0:y1, x0:x1]
    Image.fromarray(o, 'RGBA').save(os.path.join(OUT, 'sg_focus.png'))
    cx, cy = CORE[0] / K + x_off - x0, CORE[1] / K + x_off - y0                 # the core, in sprite pixels
    w, h = o.shape[1] / D, o.shape[0] / D
    man = json.load(open(os.path.join(OUT, 'manifest.json')))
    # px/py: from the image centre to the pivot (the core), so the centre lands at (-px, -py)
    man['sg_focus'] = {'w': w, 'h': h, 'px': float(round(cx / D - w / 2, 3)), 'py': float(round(cy / D - h / 2, 3))}
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    print('sg_focus', o.shape[1], 'x', o.shape[0], man['sg_focus'])

if __name__ == '__main__': main()
