# Dec 2 (Pat): the two thin nose forks (plates 0, 1) and the thruster bell (34, 35) came back from Gemini darker
# and plainer than the rest ("they dont blend in"). These are painted by hand in the Gemini plates' own palette:
# a lit face and a shaded face either side of a crease, a bright top edge, gold trim, one panel line, a red light.
# Works on the open (fold 0) sprite at 2x; gemini_plates.py folds the result like any other plate.
import numpy as np
INK = (9, 11, 19); DEEP = (49, 55, 69); DARK = (84, 92, 106); MID = (134, 145, 157); LIGHT = (182, 195, 205)
PALE = (215, 224, 226); HI = (242, 245, 247)
GOLD = (193, 162, 99); GOLDHI = (236, 214, 146); GOLDDK = (120, 86, 44)
RED = (210, 70, 82); REDHI = (255, 160, 160)
CYAN = (58, 168, 255); CYANHI = (168, 228, 255)
HAND = {0: 'fork', 1: 'fork', 34: 'bell', 35: 'bell'}
# Dec 2 (Pat): the forks read a shade brighter than the jet they hug; they take the ship's own lit steel instead
F_LIT = (182, 202, 215); F_SHADE = (159, 185, 201); F_CREASE = (112, 134, 152); F_HI = (206, 221, 230)

def _edges(b):
    p = np.pad(b, 1)
    up = b & ~p[:-2, 1:-1]; dn = b & ~p[2:, 1:-1]; lf = b & ~p[1:-1, :-2]; rt = b & ~p[1:-1, 2:]
    return up, dn, lf, rt

def fork(rgb, b):
    """right-hand nose fork: a tall blade, tip up. Gold runs down its inner (left) edge, the light face is the
    inner half, a crease splits it from the shaded outer half, a red light sits under the tip"""
    up, dn, lf, rt = _edges(b)
    H, W = b.shape; ys, xs = np.nonzero(b); y0, y1 = ys.min(), ys.max()
    for y in range(y0, y1 + 1):
        row = np.nonzero(b[y])[0]
        if not len(row): continue
        a, z = row.min(), row.max(); xc = a + (z - a) * 0.5
        for x in row:
            rgb[y, x] = F_LIT if x < xc - 0.5 else F_CREASE if x < xc + 0.5 else F_SHADE
    rgb[rt] = F_CREASE; rgb[dn] = DEEP; rgb[up] = F_HI
    # gold trim down the inner edge, brighter toward the tip
    for y in range(y0, y1 + 1):
        row = np.nonzero(b[y])[0]
        if len(row) >= 3:
            rgb[y, row.min()] = GOLDHI if y < y0 + (y1 - y0) * 0.45 else GOLD
    # a chamfered tip: the top few rows bright
    for y in range(y0, min(y1, y0 + 3)): rgb[y][b[y]] = F_HI
    # one panel line two thirds down, and a red light under the tip on the outer face
    py = int(y0 + (y1 - y0) * 0.66)
    row = np.nonzero(b[py])[0]
    if len(row) >= 3: rgb[py, row.min() + 1:row.max()] = DEEP; rgb[py + 1, row.min() + 1:row.max()] = F_HI
    ly = int(y0 + (y1 - y0) * 0.22); row = np.nonzero(b[ly])[0]
    if len(row) >= 4:
        x = row.max() - 1; rgb[ly:ly + 2, x] = RED; rgb[ly, x] = REDHI
    return rgb

def bell(rgb, b, keep):
    """right half of the thruster bell, the seam on the left: a gold collar, a flared skirt lit on the inner
    face and shaded toward the outer flank, two ribbed bands, a red light on the flank, the glowing mouth kept"""
    up, dn, lf, rt = _edges(b)
    ys, xs = np.nonzero(b); y0, y1 = ys.min(), ys.max(); h = y1 - y0
    for y in range(y0, y1 + 1):
        row = np.nonzero(b[y])[0]
        if not len(row): continue
        a, z = row.min(), row.max(); w = max(1, z - a)
        for x in row:
            f = (x - a) / w
            rgb[y, x] = LIGHT if f < 0.14 else MID if f < 0.5 else DARK if f < 0.82 else DEEP
    rgb[up] = LIGHT; rgb[rt] = DEEP
    # the collar: gold band across the top
    for y in range(y0 + 1, y0 + 4):
        row = np.nonzero(b[y])[0]
        if len(row): rgb[y, row.min():row.max() + 1] = GOLDHI if y == y0 + 1 else GOLD if y == y0 + 2 else GOLDDK
    # two ribbed bands down the skirt: a dark groove with a lit lip under it
    for f in (0.42, 0.68):
        y = int(y0 + h * f); row = np.nonzero(b[y])[0]
        if len(row) > 2:
            rgb[y, row.min():row.max() + 1] = DEEP; rgb[y + 1, row.min():row.max() + 1] = LIGHT
            rgb[y + 1, row.max()] = DARK
    # gold trim down the outer flank between the bands, and a red light on it
    for y in range(int(y0 + h * 0.44), int(y0 + h * 0.67)):
        row = np.nonzero(b[y])[0]
        if len(row) > 3: rgb[y, row.max() - 1] = GOLD
    ly = int(y0 + h * 0.55); row = np.nonzero(b[ly])[0]
    if len(row) > 4: x = row.max() - 2; rgb[ly:ly + 2, x] = RED; rgb[ly, x] = REDHI
    # the nozzle lip at the foot: a dark exhaust ring round the mouth
    for y in range(max(y0, y1 - 2), y1 + 1):
        row = np.nonzero(b[y])[0]
        if len(row): rgb[y, row.min():row.max() + 1] = DEEP if y < y1 else INK
    rgb[keep] = 0
    return rgb

def paint(i, im):
    """im: the generator's open sprite (RGBA). Returns RGBA with the hand paint inside the ink rim, the flesh
    roots and (for the bell) the glowing mouth as the generator drew them"""
    from gemini_plates import rim, flesh
    a = im[..., 3] > 0; ink = rim(a)
    c = im[..., :3].astype(int)
    mouth = a & (c[..., 2] > c[..., 0] + 40)
    fl = flesh(im)
    left = i % 2 == 1
    A_ = a[:, ::-1] if left else a; ink_ = ink[:, ::-1] if left else ink
    keep_ = (mouth | fl)[:, ::-1] if left else (mouth | fl)
    b = A_ & ~ink_ & ~keep_
    rgb = np.zeros(a.shape + (3,), np.uint8)
    rgb = fork(rgb, b) if HAND[i] == 'fork' else bell(rgb, b, keep_)
    if left: rgb = rgb[:, ::-1]
    out = np.zeros_like(im); out[a, :3] = rgb[a]; out[a, 3] = 255
    out[ink, :3] = INK; out[fl] = im[fl]; out[mouth] = im[mouth]
    return out
