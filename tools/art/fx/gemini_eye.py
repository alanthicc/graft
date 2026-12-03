# Stage 5's mind's eye from Pat's two Gemini pictures (Dec 2): the eye with an empty eyeball, and the iris alone.
# Cut into three sprites so the iris can move inside the eye and follow the ship:
#   ne_eyeball  the dark starry eyeball inside the lids (drawn first)
#   ne_iris     the crystal iris and pupil (drawn next, clipped to the eyeball, eased toward the ship)
#   ne_eyelid   the glowing rim and the nerve-root lashes, with the eyeball cut out (drawn last, over the iris edge)
# The eyeball's opening is fitted as a lid curve h(x) = EH * (1 - (x / EW)^2) about (CX, CY) in picture pixels; the
# game clips the iris with the same curve, scaled (EYE_EW / EYE_EH in 16b-deep-bg.js).
import json, os
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel')
CX, CY, EW, EH = 707, 388, 575, 172      # the opening in the eye picture (measured on the rim's inner edge)
ALMOND = 170                              # the opening's width in game units
IRIS = 44                                 # the iris's diameter in game units
IR_C, IR_R = (512, 512), 449              # the iris circle in its picture

def key(rgb):
    r, g, b = [rgb[..., i].astype(float) for i in range(3)]
    m = np.minimum(r, b) - g                          # how magenta a pixel is
    a = np.clip(1 - (m - 70) / 110, 0, 1)
    out = rgb.astype(float)
    spill = (a < 1) & (a > 0)                         # pull the pink out of edge pixels
    for i in (0, 2): out[..., i] = np.where(spill, np.minimum(out[..., i], g + (out[..., i] - g) * a), out[..., i])
    return np.dstack([np.clip(out, 0, 255), a * 255]).astype(np.uint8)

def build():
    s = ALMOND / (2 * EW)
    eye = np.array(Image.open(os.path.join(ROOT, 'art', 'gen', 'eye_gemini.jpg')).convert('RGB'))
    h, w = eye.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    dx = (xx - CX) / EW
    inside = (np.abs(dx) < 1) & (np.abs(yy - CY) < (EH - 3) * (1 - dx * dx))
    ka = key(eye)
    ball = ka.copy(); ball[..., 3] = np.where(inside, 255, 0)
    lid = ka.copy(); lid[..., 3] = np.where(inside, 0, lid[..., 3])
    gw, gh = w * s, h * s
    size = (round(gw * 2), round(gh * 2))
    man = json.load(open(os.path.join(OUT, 'manifest.json')))
    # pivot: the opening's centre sits on the sprite's anchor
    px, py = (CX - w / 2) * s, (CY - h / 2) * s
    for nm, a in (('ne_eyeball', ball), ('ne_eyelid', lid)):
        Image.fromarray(a, 'RGBA').resize(size, Image.LANCZOS).save(os.path.join(OUT, nm + '.png'), optimize=True)
        man[nm] = {'w': gw, 'h': gh, 'px': px, 'py': py}
    iris = np.array(Image.open(os.path.join(ROOT, 'art', 'gen', 'iris_gemini.jpg')).convert('RGB'))
    ia = key(iris)
    iy, ix = np.mgrid[0:iris.shape[0], 0:iris.shape[1]]
    d = np.hypot(ix - IR_C[0], iy - IR_C[1])
    ia[..., 3] = (ia[..., 3] * np.clip(IR_R + 1 - d, 0, 1)).astype(np.uint8)
    crop = Image.fromarray(ia, 'RGBA').crop((IR_C[0] - IR_R, IR_C[1] - IR_R, IR_C[0] + IR_R, IR_C[1] + IR_R))
    crop.resize((IRIS * 4, IRIS * 4), Image.LANCZOS).save(os.path.join(OUT, 'ne_iris.png'), optimize=True)
    man['ne_iris'] = {'w': IRIS, 'h': IRIS, 'px': 0, 'py': 0}
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    print('eye', round(gw, 1), 'x', round(gh, 1), 'units; opening', ALMOND, 'x', round(2 * EH * s, 1), '; lid EW', round(EW * s, 2), 'EH', round(EH * s, 2))

if __name__ == '__main__':
    build()
