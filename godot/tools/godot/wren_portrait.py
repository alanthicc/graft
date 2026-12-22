#!/usr/bin/env python3
"""Cut Pat's Gemini Wren busts (Dec 21) into the story box portraits pf_wren_0/2/4/6 (144x144).
0 calm, 2 calm blink, 4 fury, 6 fury blink. Blink frames: eyes painted shut here.
Sources: tools/godot/src/wren_bust/{calm,angry}.png; old pixel busts kept in tools/godot/src/pf_wren_old/.
Usage: python3 tools/godot/wren_portrait.py [--preview out.png]"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw
from collections import deque

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src", "wren_bust")
ART = os.path.join(HERE, "..", "..", "art")
CROP = (185, 60, 865, 740)            # square, head and collar
OUT = 144
EYES = {"calm": [(507, 365, 570, 402), (627, 370, 680, 402)],
        "angry": [(507, 367, 568, 398), (633, 372, 677, 402)]}
INK = (46, 28, 22)
OUTLINE = (12, 14, 18)   # Pat Dec 21: a strong black line round the portrait (art rule ink #0c0e12)
HAIR_RIM = (63, 34, 25)

BG = np.array([236, 236, 235])
REACH = 60      # anti-alias edge pixels up to this far from the grey count as part bg, part figure
FACE_BOX = (400, 280, 705, 600)   # eyes and teeth are white too: never keyed as pockets

def _flood(seed, ok):
    h, w = ok.shape
    seen = seed & ok
    q = deque(zip(*np.nonzero(seen)))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and ok[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True; q.append((ny, nx))
    return seen

def key_bg(a, ox, oy):
    """Soft matte against the flat grey: returns (decontaminated rgb, alpha 0..1).
    Reach the grey from the crop border, plus enclosed grey pockets between hair strands
    (outside the face and below the collar), then pull the grey out of every edge pixel so
    no light fringe is left when the picture is shrunk."""
    h, w, _ = a.shape
    d = np.abs(a.astype(np.float32) - BG).max(2)
    flat = d < 14
    border = np.zeros((h, w), bool); border[0, :] = border[-1, :] = border[:, 0] = border[:, -1] = True
    seed = border & flat
    # enclosed pockets of the flat grey (gaps in the hair, between headband tails)
    from scipy import ndimage
    lab, n = ndimage.label(flat)
    sizes = ndimage.sum(np.ones_like(lab), lab, range(n + 1))
    ys, xs = np.mgrid[0:h, 0:w]
    fx0, fy0, fx1, fy1 = FACE_BOX
    inface = (xs + ox >= fx0) & (xs + ox < fx1) & (ys + oy >= fy0) & (ys + oy < fy1)
    low = ys + oy > 600
    # gaps between hair strands are often only a few pixels and shade a little darker than the flat grey
    pocket_px = d < 24
    lab, n = ndimage.label(pocket_px)
    sizes = ndimage.sum(np.ones_like(lab), lab, range(n + 1))
    pocket = pocket_px & ~inface & ~low & (sizes[lab] >= 3)
    region = _flood(seed | pocket, d < REACH)
    alpha = np.where(region, np.clip((d - 10) / (REACH - 10), 0, 1), 1.0)
    rgb = a.astype(np.float32)
    al = np.maximum(alpha, 0.05)[..., None]
    rgb = np.where(region[..., None], (rgb - (1 - al) * BG) / al, rgb)
    return np.clip(rgb, 0, 255), alpha

def shut(im, boxes):
    """Paint the eyes shut: skin over the eye, a curved lid line across it."""
    a = np.asarray(im).copy()
    for (x0, y0, x1, y1) in boxes:
        x0 -= 4; x1 += 4; y0 -= 2; y1 += 3
        below = a[y1 + 6:y1 + 18, x0 + 8:x1 - 8].reshape(-1, 3)
        above = a[max(0, y0 - 2):y0 + 2, x0 + 8:x1 - 8].reshape(-1, 3)
        sb = np.median(below, 0); sa = np.median(above, 0)
        cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
        for y in range(y0, y1 + 1):
            u = (y - y0) / max(1, y1 - y0)
            col = sa * (1 - u) + sb * u
            for x in range(x0, x1 + 1):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0:
                    a[y, x] = col
    out = Image.fromarray(a)
    d = ImageDraw.Draw(out)
    for (x0, y0, x1, y1) in boxes:
        ym = y0 + 0.62 * (y1 - y0)
        pts = [(x0 + (x1 - x0) * t, ym + 7 * np.sin(np.pi * t)) for t in np.linspace(0, 1, 24)]
        d.line(pts, fill=INK, width=7, joint="curve")
        d.line([(x1 - 2, pts[-1][1]), (x1 + 6, ym - 4)], fill=INK, width=5)   # outer lash flick
    return out

def _hairy(c):
    c = c.astype(int)
    return c[0] > c[2] + 14 and c.max() - c.min() >= 22 and c.max() < 175

def smooth_hair(rgb, op, safe):
    """Pat Dec 21 (circled the hair rim): the strand tips shrink into a ragged, speckled fringe.
    Close the little see-through gaps between strands, trim one-pixel spurs, and even out
    single pixels that jump far lighter or darker than the hair around them."""
    h, w = op.shape
    L = lambda c: 0.3 * c[..., 0] + 0.59 * c[..., 1] + 0.11 * c[..., 2]
    for _ in range(3):                                   # gaps: see-through pixels mostly ringed by hair
        pad = np.pad(op, 1)
        nb = sum(np.roll(np.roll(pad, dy, 0), dx, 1)[1:-1, 1:-1] for dy in (-1, 0, 1) for dx in (-1, 0, 1)
                 if (dy, dx) != (0, 0))
        cand = ~op & ~safe & (nb >= 5)
        add = []
        for y, x in zip(*np.nonzero(cand)):
            cs = [rgb[yy, xx] for yy in (y - 1, y, y + 1) for xx in (x - 1, x, x + 1)
                  if 0 <= yy < h and 0 <= xx < w and op[yy, xx]]
            hs = [c for c in cs if _hairy(c)]
            if len(hs) * 2 >= len(cs):
                rgb[y, x] = np.median(hs, 0); add.append((y, x))
        if not add: break
        for y, x in add: op[y, x] = True
    pad = np.pad(op, 1)                                  # spurs: hair pixels hanging on by one neighbour
    nb = sum(np.roll(np.roll(pad, dy, 0), dx, 1)[1:-1, 1:-1] for dy in (-1, 0, 1) for dx in (-1, 0, 1)
             if (dy, dx) != (0, 0))
    spur = op & ~safe & (nb <= 2)
    spur &= np.array([[_hairy(rgb[y, x]) for x in range(w)] for y in range(h)])
    op = op & ~spur
    near = np.zeros_like(op)                             # speckle: lone light or dark dots near the rim
    tp = np.pad(~op, 3, constant_values=True)
    for dy in range(-3, 4):
        for dx in range(-3, 4):
            near |= np.roll(np.roll(tp, dy, 0), dx, 1)[3:-3, 3:-3]
    lum = L(rgb.astype(float))
    new = rgb.copy()
    for y, x in zip(*np.nonzero(op & near & ~safe)):
        cs = [rgb[yy, xx] for yy in (y - 1, y, y + 1) for xx in (x - 1, x, x + 1)
              if (yy, xx) != (y, x) and 0 <= yy < h and 0 <= xx < w and op[yy, xx]]
        hs = [c for c in cs if _hairy(c)]
        if len(hs) < 4 or len(hs) * 3 < len(cs) * 2: continue
        m = np.median(hs, 0)
        if abs(lum[y, x] - L(m.astype(float))) > 34:
            new[y, x] = m
    return new, op

# eyes and teeth (full-size picture coords): the only white or grey that belongs above the collar
KEEP_BOXES = [(500, 360, 580, 410), (620, 362, 690, 410), (545, 455, 665, 520), (640, 475, 675, 570)]  # eyes, teeth, braid beads

def despeckle(rgb, op):
    """Pat Dec 21 (circled single dots at the hair rim, beside the eye, round the braid): any
    grey dot outside the eyes, teeth and headband turns to hair or ink, and rim pixels that
    are lighter than the hair behind them take the darker hair colour."""
    h, w = op.shape
    k = OUT / (CROP[2] - CROP[0])
    keep = np.zeros((h, w), bool)
    for x0, y0, x1, y1 in KEEP_BOXES:
        keep[max(0, int((y0 - CROP[1]) * k) - 1):int((y1 - CROP[1]) * k) + 2,
             max(0, int((x0 - CROP[0]) * k) - 1):int((x1 - CROP[0]) * k) + 2] = True
    keep[int(108 * OUT / 144):, :] = True
    def hairish(q):                                   # hair, or the warm dark ink between strands
        q = q.astype(int)
        return _hairy(q) or (q.max() < 75 and q[0] >= q[2] + 10)
    def off(q):                                       # greyish: not hair, skin, cream or ink
        q = q.astype(int)
        return not hairish(q) and q.max() < 200 and (q.max() - q.min()) < 0.32 * max(q.max(), 1)
    from scipy import ndimage
    offm = np.zeros((h, w), bool)
    for y, x in zip(*np.nonzero(op & ~keep)):
        offm[y, x] = off(rgb[y, x])
    # small grey clumps sit in the hair (strand tips half mixed with the grey); the collar and the
    # headband are big clumps and stay as they are
    lab, n = ndimage.label(offm, structure=np.ones((3, 3)))
    sizes = ndimage.sum(np.ones_like(lab), lab, range(n + 1))
    creamy = op & (rgb.min(2) >= 140)
    touch = ndimage.binary_dilation(creamy, structure=np.ones((3, 3)))
    by_cream = set(np.unique(lab[touch & offm]).tolist())  # headband shading sits against the cream
    small = offm & (sizes[lab] <= 14) & ~np.isin(lab, list(by_cream))
    out = rgb.copy()
    for y, x in zip(*np.nonzero(small)):
        nbs = [(yy, xx) for yy in (y - 1, y, y + 1) for xx in (x - 1, x, x + 1)
               if (yy, xx) != (y, x) and 0 <= yy < h and 0 <= xx < w]
        hs = [rgb[yy, xx] for yy, xx in nbs if op[yy, xx] and hairish(rgb[yy, xx])]
        open_side = any(not op[yy, xx] for yy, xx in nbs)
        out[y, x] = HAIR_RIM if (open_side or len(hs) < 2) else np.median(hs, 0)
    L = lambda q: 0.3 * int(q[0]) + 0.59 * int(q[1]) + 0.11 * int(q[2])
    src = out.copy()
    for y, x in zip(*np.nonzero(op & ~keep & ~offm)):    # lone light dots inside the dark hair
        if not _hairy(src[y, x]): continue
        hs = [src[yy, xx] for yy in (y - 1, y, y + 1) for xx in (x - 1, x, x + 1)
              if (yy, xx) != (y, x) and 0 <= yy < h and 0 <= xx < w and op[yy, xx] and hairish(src[yy, xx])]
        if len(hs) >= 5:
            m = np.median(hs, 0)
            if L(src[y, x]) - L(m) > 30: out[y, x] = m
    for y, x in zip(*np.nonzero(op & ~keep & ~offm)):    # one clean dark rim inside the ink line
        c = rgb[y, x]
        if not _hairy(c): continue
        nbs = [(yy, xx) for yy in (y - 1, y, y + 1) for xx in (x - 1, x, x + 1)
               if (yy, xx) != (y, x) and 0 <= yy < h and 0 <= xx < w]
        if any(not op[yy, xx] for yy, xx in nbs):
            out[y, x] = HAIR_RIM
    return out

# the headband and its tails: the shrink and the colour count leave them blotchy (peach and grey flecks).
# Pat Dec 21 "touch up ... the bandana ends": cel-shade the cloth on five warm off-white steps by brightness.
CLOTH = [(246, 240, 224), (228, 219, 198), (205, 195, 174), (176, 165, 146), (140, 128, 114)]
def cloth(rgb, op):
    h, w = op.shape
    ys, xs = np.mgrid[0:h, 0:w]
    zone = ((ys >= 36) & (ys <= 53) & (xs >= 55) & (xs <= 112)) | ((ys >= 48) & (ys <= 102) & (xs <= 58))
    c = rgb.astype(int)
    mx, mn = c.max(2), c.min(2)
    creamish = op & zone & (mn >= 95) & ((mx - mn) < 0.32 * np.maximum(mx, 1)) & (c[..., 0] >= c[..., 2] - 4)
    L = 0.3 * c[..., 0] + 0.59 * c[..., 1] + 0.11 * c[..., 2]
    out = rgb.copy()
    for y, x in zip(*np.nonzero(creamish)):
        l = L[y, x]
        k = 0 if l >= 228 else 1 if l >= 208 else 2 if l >= 184 else 3 if l >= 155 else 4
        out[y, x] = CLOTH[k]
    # the cloth's own edge: brown hair-rim pixels along the tails read as rust spots; give them the ink line
    for y, x in zip(*np.nonzero(op & zone & ~creamish)):
        n4 = [(y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)]
        if not any(0 <= yy < h and 0 <= xx < w and not op[yy, xx] for yy, xx in n4): continue
        cr = sum(1 for yy in (y - 1, y, y + 1) for xx in (x - 1, x, x + 1)
                 if 0 <= yy < h and 0 <= xx < w and creamish[yy, xx])
        if cr >= 2: out[y, x] = (34, 30, 30)
    return out

def tidy(rgb, alpha):
    """At game size: drop lone specks, fill pin holes, and run a 1 px ink line round the outside."""
    op = alpha > 0
    h, w = op.shape
    rgb = rgb.copy()
    # white flecks left between hair strands (eye whites, teeth and the plates sit in the face box or low)
    ys, xs = np.mgrid[0:h, 0:w]
    k = CROP[2] - CROP[0]
    fx0, fy0, fx1, fy1 = [(v - o) * OUT / k for v, o in zip(FACE_BOX, (CROP[0], CROP[1]) * 2)]
    safe = ((xs >= fx0) & (xs < fx1) & (ys >= fy0) & (ys < fy1)) | (ys >= (600 - CROP[1]) * OUT / k)
    for _ in range(3):
        fl = op & ~safe & (rgb.min(2) >= 236)
        if not fl.any(): break
        pad = np.pad(op, 1)
        n4 = sum(np.roll(pad, s_, ax)[1:-1, 1:-1] for s_ in (-1, 1) for ax in (0, 1))
        op = op & ~(fl & (n4 < 4))
        for y, x in zip(*np.nonzero(fl & op)):           # enclosed: take the surrounding hair colour
            nb = [rgb[yy, xx] for yy, xx in ((y-1, x), (y+1, x), (y, x-1), (y, x+1))
                  if 0 <= yy < h and 0 <= xx < w and op[yy, xx] and rgb[yy, xx].min() < 236]
            if nb: rgb[y, x] = np.median(nb, 0)
    for _ in range(2):
        pad = np.pad(op, 1)
        nb = sum(np.roll(np.roll(pad, dy, 0), dx, 1)[1:-1, 1:-1] for dy in (-1, 0, 1) for dx in (-1, 0, 1)
                 if (dy, dx) != (0, 0))
        hole = ~op & (nb >= 7)
        for y, x in zip(*np.nonzero(hole)):              # pin holes take the colour around them
            nbc = [rgb[yy, xx] for yy in (y - 1, y, y + 1) for xx in (x - 1, x, x + 1)
                   if 0 <= yy < h and 0 <= xx < w and op[yy, xx] and rgb[yy, xx].min() < 236]
            if nbc: rgb[y, x] = np.median(nbc, 0)
        op = (op & (nb >= 2)) | hole
    rgb, op = smooth_hair(rgb, op, safe)
    rgb = despeckle(rgb, op)
    rgb = cloth(rgb, op)
    pad = np.pad(op, 1)
    n4 = sum(np.roll(pad, s_, ax)[1:-1, 1:-1] for s_ in (-1, 1) for ax in (0, 1))
    edge = ~op & (n4 > 0)
    edge[-1, :] = False                     # bottom is the crop, not an edge
    out = op | edge
    pad = np.pad(out, 1)                    # a second ring: the strong black outline Pat asked for (2 px)
    n4 = sum(np.roll(pad, s_, ax)[1:-1, 1:-1] for s_ in (-1, 1) for ax in (0, 1))
    edge2 = ~out & (n4 > 0)
    edge2[-1, :] = False
    rgb[edge] = OUTLINE
    rgb[edge2] = OUTLINE
    out = out | edge2
    return rgb, np.where(out, 255, 0).astype(np.uint8)

def cut(im):
    c = im.crop(CROP)
    rgb, al = key_bg(np.asarray(c), CROP[0], CROP[1])
    pm = np.dstack([rgb * al[..., None], al * 255.0])              # premultiply for a clean shrink
    small = Image.fromarray(pm.astype(np.uint8), "RGBA").resize((OUT, OUT), Image.LANCZOS)
    s = np.asarray(small).astype(np.float32)
    alpha = s[..., 3]
    col = np.where(alpha[..., None] > 0, s[..., :3] * 255.0 / np.maximum(alpha[..., None], 1), 0)
    col = np.clip(col, 0, 255).astype(np.uint8)
    q = np.asarray(Image.fromarray(col).quantize(96, method=Image.Quantize.MEDIANCUT, kmeans=2,
                                                 dither=Image.Dither.NONE).convert("RGB"))   # 96: 64 merged cloth into skin
    rgb, hard = tidy(q, np.where(alpha > 128, 255, 0))
    return Image.fromarray(np.dstack([rgb, hard]), "RGBA")

def main():
    frames = {}
    for n, base in (("calm", 0), ("angry", 4)):
        im = Image.open(os.path.join(SRC, n + ".png")).convert("RGB")
        frames[base] = cut(im)
        frames[base + 2] = cut(shut(im, EYES[n]))
    for k, f in frames.items():
        f.save(os.path.join(ART, "pf_wren_%d.png" % k))
    if "--preview" in sys.argv:
        out = sys.argv[sys.argv.index("--preview") + 1]
        B = [(11, 18, 32), (17, 32, 58), (26, 51, 82), (36, 73, 106)]
        tiles = []
        old = os.path.join(HERE, "src", "pf_wren_old", "pf_wren_0.png")
        for f in [Image.open(old).convert("RGBA")] + [frames[k] for k in (0, 2, 4, 6)]:
            t = Image.new("RGBA", (OUT, OUT))
            dd = ImageDraw.Draw(t)
            for k in range(12):
                u = k / 11.0
                dd.rectangle([0, k * OUT // 12, OUT, (k + 1) * OUT // 12], fill=B[min(3, int(u * u * 4))] + (255,))
            t.alpha_composite(f)
            tiles.append(t.resize((OUT * 2, OUT * 2), Image.NEAREST))
        sheet = Image.new("RGB", (len(tiles) * (OUT * 2 + 12) + 12, OUT * 2 + 24), (22, 20, 28))
        for i, t in enumerate(tiles):
            sheet.paste(t.convert("RGB"), (12 + i * (OUT * 2 + 12), 12))
        sheet.save(out)

if __name__ == "__main__":
    main()
