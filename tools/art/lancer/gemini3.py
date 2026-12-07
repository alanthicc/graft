# Dec 7: Pat's Gemini redraw of the Lancer shell (art/gen/ship_lancer3_gemini.png, made from the prompt page with the
# shorter engines) put back on the cutter's picture grid. Gemini drew the same silhouette (98% overlap with the
# reference it was given) but about 1.13x larger on its canvas, so it is fitted by scale and centre to the reference
# and box-averaged down onto the 365 x 572 picture frame that lancer.py's load() has after the engines are shortened.
# The magenta ground is keyed out before averaging (premultiplied), so no edge picks up pink.
# Writes art/gen/ship_lancer3_aligned.png. Run from the repo root: python3 tools/art/lancer/gemini3.py
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); GEN = os.path.join(HERE, '..', '..', '..', 'art', 'gen')
SX, SY = 0.88750 / 2, 0.88250 / 2          # picture px per Gemini px (fitted against the 2x reference)
GC = (407.0, 609.97)                        # Gemini's centre, which lands on the picture's (181.75, 268.75)
PC = (181.75, 268.75)
W, H = 365, 572

def aligned():
    g = np.array(Image.open(os.path.join(GEN, 'ship_lancer3_gemini.png')).convert('RGB')).astype(float)
    r, gg, b = g[..., 0], g[..., 1], g[..., 2]
    op = ~((r - gg > 60) & (b - gg > 60))
    op = nd.binary_opening(op, np.ones((3, 3)))
    lab, n = nd.label(op); sz = nd.sum(op, lab, range(1, n + 1)); op = lab == 1 + int(np.argmax(sz))   # the ship alone
    pad = 20; P = np.zeros((g.shape[0] + 2 * pad, g.shape[1] + 2 * pad, 4))
    P[pad:-pad, pad:-pad, :3] = g * op[..., None]; P[pad:-pad, pad:-pad, 3] = op * 255.0
    x0 = GC[0] - PC[0] / SX + pad; y0 = GC[1] - PC[1] / SY + pad
    box = (x0, y0, x0 + W / SX, y0 + H / SY)
    ch = [np.array(Image.fromarray(P[..., k].astype(np.float32), 'F').resize((W, H), Image.BOX, box=box)) for k in range(4)]
    a = np.clip(ch[3], 1e-6, None)
    out = np.zeros((H, W, 4), np.uint8)
    m = ch[3] > 127
    for k in range(3): out[..., k] = np.clip(np.round(ch[k] / a * 255), 0, 255)
    out[..., 3] = m * 255; out[~m] = 0
    return out

if __name__ == '__main__':
    Image.fromarray(aligned()).save(os.path.join(GEN, 'ship_lancer3_aligned.png')); print('wrote ship_lancer3_aligned.png')
