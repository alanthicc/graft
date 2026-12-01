# GRAFT, Dec 1 (Pat): the Hollow Dreadnought redrawn in Gemini, brought onto the game grid.
#   armour: Gemini's phase 1 concept as drawn (six locks: five down the chest, one in the canopy)
#   gristle: phase 2 with phase 1 plating over most of the gore (tools/art/gen/dread_p2_blend.py; Pat: "Just gore in
#            thoughtful places"), gore left in the chest round the turret sockets, the wing vents and the canopy socket
#   eye: the same with the canopy torn open on the eye
#   turret: Gemini's dome in its own colours, turned so the barrel points along +x for the game to aim it
# All three hulls are sampled into one shared frame (each image's own hull box, plumes left out, maps onto the same
# texel box), so the fight's anchors line up in every phase. The grid matches phase 1's own pixel size.
import os, sys
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(__file__)
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
GEN = os.path.join(ROOT, 'art', 'gen')
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art', 'gen'))
import dread_p2_metal as M
import dread_p2_blend as B

SHIP_W, SHIP_H, PAD, TAIL = 384, 196, 4, 18     # texels: the hull box, a margin, room under it for the plumes
CW, CH = SHIP_W + 2 * PAD, SHIP_H + TAIL + 2 * PAD
EYE = (692, 186, 60)                              # the eye in the eye-open image (source pixels)
PAL = M.PAL; W8 = M.W8
NCORE0 = 2 + 6 + 5 + 5; NCORE1 = NCORE0 + 4
IS_CORE = np.zeros(len(PAL), bool); IS_CORE[NCORE0:NCORE1] = True
IS_EYE = np.zeros(len(PAL), bool); IS_EYE[len(PAL) - len(M.EYEP):] = True

def load(name):
    return np.asarray(Image.open(os.path.join(GEN, name)).convert('RGB'))

def hull_box(s):
    bg, pl = B.silo(s.astype(int)); ys, xs = np.where(~bg & ~pl)
    return xs.min(), xs.max() + 1, ys.min(), ys.max() + 1

def index_map(s, eye=None):
    s = s.astype(np.float32); r, g, b = s[..., 0], s[..., 1], s[..., 2]
    d = (((s[..., None, :] - PAL) * W8) ** 2).sum(-1)
    hot = (r > 45) & (r > g * 2) & (r > b * 1.5)          # only real reds may use the hot red ramp
    d[~hot] += IS_CORE * 1e9
    yy, xx = np.mgrid[0:r.shape[0], 0:r.shape[1]]
    in_eye = np.zeros_like(hot) if eye is None else (xx - eye[0]) ** 2 + (yy - eye[1]) ** 2 < eye[2] ** 2
    d[~in_eye] += IS_EYE * 1e9                              # the eye's colours stay in the eye
    return d.argmin(-1)

def outline(px):
    solid = px[..., 3] > 0
    grow = lambda m: m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    ol = (np.abs(px[..., :3].astype(int) - np.array(M.OL)).sum(-1) < 4) & solid
    strip = ol & grow(~solid); px[strip] = 0; solid &= ~strip          # the generator's own edge line goes
    o = grow(solid) & ~solid; px[o, :3] = M.OL; px[o, 3] = 255          # and a clean one-texel line of ours
    return px

def sample(s, box, w, h, ox, oy, cw, ch, eye=None):
    """texel (i, j) of a cw x ch canvas takes the majority palette colour of the middle of its source cell;
    the box (x0, x1, y0, y1) lands on texels (ox, oy) to (ox + w, oy + h)"""
    bg, _ = B.silo(s.astype(int)); idx = index_map(s, eye)
    x0, x1, y0, y1 = box; kx, ky = (x1 - x0) / w, (y1 - y0) / h
    px = np.zeros((ch, cw, 4), np.uint8)
    H, Wd = bg.shape
    for j in range(ch):
        a = int(y0 + (j - oy + 0.2) * ky); bb = int(y0 + (j - oy + 0.8) * ky) + 1
        if a < 0 or bb > H: continue
        for i in range(cw):
            c = int(x0 + (i - ox + 0.2) * kx); dd = int(x0 + (i - ox + 0.8) * kx) + 1
            if c < 0 or dd > Wd: continue
            m = ~bg[a:bb, c:dd]; k = idx[a:bb, c:dd][m]
            if k.size < m.size * 0.5: continue
            px[j, i, :3] = PAL[np.bincount(k, minlength=len(PAL)).argmax()]; px[j, i, 3] = 255
    return outline(px)

def hull(s, eye=None, box_of=None):
    # a blend takes its hull box from its phase 2 source (the fitted phase 1 can leave stray pixels at the frame edge)
    return sample(s, hull_box(s if box_of is None else box_of), SHIP_W, SHIP_H, PAD, PAD, CW, CH, eye)

_C = {}
def _cached(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]

def p1(): return load('dreadnought_gemini_concept.png')
def armour(): return _cached('a', lambda: hull(p1()))
def _blend(name, eye=None):
    p2 = load(name); return hull(B.blend(p1(), p2, eye), eye, p2)
def gristle(): return _cached('g', lambda: _blend('dreadnought_p2_gemini.png'))
def eye(): return _cached('e', lambda: _blend('dreadnought_p2_eye_gemini.png', EYE))

def turret(d=17):
    """the dome, barrel turned to +x, sampled so the dome is d texels across"""
    s = load('dreadnought_turret_gemini.png')
    bg, _ = B.silo(s.astype(int)); ys, xs = np.where(~bg)
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    r = max(xs.max() - xs.min(), ys.max() - ys.min()) / 2 + 2
    crop = s[int(cy - r):int(cy + r), int(cx - r):int(cx + r)]
    crop = np.asarray(Image.fromarray(crop).rotate(90, resample=Image.NEAREST, fillcolor=(255, 0, 255)))
    n = d + 2 * 2
    return sample(crop, (0, crop.shape[1], 0, crop.shape[0]), d, d, 2, 2, n, n)

def shadow():
    px = armour().copy(); a = px[..., 3] > 0
    px[..., :3] = (8, 6, 14); px[..., 3] = np.where(a, 255, 0); return px

def glow_of(px):
    """the lock cores, the hot reds, the afterburners and the eye's iris light up, with a one-texel halo"""
    rgb = px[..., :3].astype(np.int16)
    lit_cols = M.CORE[1:] + M.PLUME[2:] + M.EYEP[5:] + M.BRASS[4:]     # the brightest brass is the lock cores, not the trim
    hit = np.zeros(px.shape[:2], bool)
    for c in lit_cols: hit |= np.all(rgb == np.array(c, np.int16), axis=-1)
    hit &= px[..., 3] > 0
    g = np.zeros_like(px); g[hit] = px[hit]
    im = Image.fromarray(g, 'RGBA'); halo = im.filter(ImageFilter.GaussianBlur(0.9))
    h = np.array(halo); h[..., 3] = (h[..., 3] * 0.7).astype(np.uint8)
    o = Image.fromarray(h, 'RGBA'); o.alpha_composite(im); return np.array(o), hit.any()

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    for n, f in (('armour', armour), ('gristle', gristle), ('eye', eye), ('turret', turret)):
        px = f(); Image.fromarray(px).resize((px.shape[1] * 3, px.shape[0] * 3), Image.NEAREST).save(os.path.join(out, f'gdn_{n}.png'))
        print(n, px.shape)
