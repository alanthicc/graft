# GRAFT: the tech pod and vault, one skin for every stage (Dec 8, Pat's Gemini pictures from the "tech pod prompts"
# page: art/gen/techpod_gemini_v1(_hit).png and techvault_gemini_v1(_hit).png, drawn to match the new drone).
# Pat 7:44 AM: "if it was laying on its side might be better": the pod picture is transposed (x and y swapped), which
# turns it on its side and keeps the light on the top left (rule 4), so no new picture was needed.
# Cut like gemini_drone2.py: each art pixel is the area mean of its square of the picture, sharpened; the steel keeps
# Gemini's own blue-grey on a few median-cut steps, the flesh goes on FLESH, the light strip on STRIP (a pale cool
# white, kept off the player's cyan), the cracks' fire on the fire family, then one clean ink outline (rule 3).
# The pictures sit on near-black, not a key colour: the background is every big near-black patch, and the thin grip
# rails are kept by a lower coverage cut where the mask is thin.
#   python3 tools/art/fx/techpod.py [out.png]      (8x preview sheet of all four)
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import import_gen as IG
import gemini_drone2 as GD2
from onramps import FAM

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
GEN = os.path.join(ROOT, 'art', 'gen')
INK, FLESH = GD2.INK, GD2.FLESH
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
# the strip: steel blue's pale end up to the grey family's white (no cyan step: cyan is the player's)
STRIP_WHITE = FAM['steel_blue'][8:] + [FAM['grey'][15]]
# the alternative shown to Pat: amber, like today's pod lamps, without the steps next to pickup gold
STRIP_AMBER = [c for c in FAM['amber'][7:] if c not in (hx('#ffc865'), hx('#f29a2a'))]
# Dec 8 2:00 PM Pat: "Can you make the strips have an intense glowing blue effect with a white core?" The tube is white,
# and the glass window round it fills with blue light, bright next to the tube, deeper towards the frame (arc family,
# kept off the player's cyan)
ARC = FAM['arc']
STRIP_BLUE = [ARC[11], ARC[10]]          # the tube: white core, pale blue edge
HALO = [ARC[8], ARC[6], ARC[4]]          # the glass: one ring each, out from the tube
FIRE = FAM['fire'][3:10]
CAP = 48
STEPS = 22
SRC = {'pod0': ('techpod_gemini_v1.png', True), 'pod1': ('techpod_gemini_v1_hit.png', True),
       'vault0': ('techvault_gemini_v1.png', False), 'vault1': ('techvault_gemini_v1_hit.png', False)}
W = {'pod': 72, 'vault': 76}   # art pixels across: pod 55 design units, vault 58 (today's: 34 x 48 and 52)

def _picture(name):
    f, side = SRC[name]
    im = Image.open(os.path.join(GEN, f)).convert('RGB')
    if side: im = im.transpose(Image.TRANSPOSE)
    a = np.asarray(im).astype(np.int16)
    dark = a.max(2) <= 30
    lb, n = ndimage.label(dark); sz = ndimage.sum(dark, lb, range(1, n + 1))
    bg = np.pad(np.isin(lb, 1 + np.where(sz > 300)[0]), 4, constant_values=True)
    bg = ndimage.binary_opening(bg, iterations=2)[4:-4, 4:-4]   # padded, so the opening leaves the rim alone
    # dark patches inside the body (the iris pupil, deep seams) are body, not background: a background patch is
    # either open to the picture's edge or lies away from its middle (the slots behind the grip rails)
    lb2, n2 = ndimage.label(bg)
    h, w = bg.shape
    for i in range(1, n2 + 1):
        m = lb2 == i; ys, xs = np.where(m)
        edge = ys.min() == 0 or xs.min() == 0 or ys.max() == h - 1 or xs.max() == w - 1
        cy, cx = ys.mean() / h, xs.mean() / w
        if not edge and abs(cy - 0.5) < 0.2 and abs(cx - 0.5) < 0.2: bg[m] = False
    body = ~bg
    # specks along the picture's rim are not the object
    lb3, n3 = ndimage.label(body)
    rim = np.unique(np.r_[lb3[0], lb3[-1], lb3[:, 0], lb3[:, -1]])
    body &= ~np.isin(lb3, rim[rim > 0])
    return a, body

def sample(name, w):
    src, body = _picture(name)
    P = 60; src = np.pad(src, ((P, P), (P, P), (0, 0))); body = np.pad(body, P)
    ys, xs = np.where(body)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    k = (x1 - x0) / (w - 2)
    h = int(np.ceil((y1 - y0) / k)) + 2
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    box = (cx - w / 2 * k, cy - h / 2 * k, cx + w / 2 * k, cy + h / 2 * k)
    m = body.astype(np.float32)
    pre = Image.fromarray((src * m[..., None]).clip(0, 255).astype(np.uint8)).resize((w, h), Image.BOX, box=box)
    cov = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((w, h), Image.BOX, box=box)).astype(float) / 255
    col = (np.asarray(pre).astype(float) / np.maximum(cov[..., None], 1e-3)).clip(0, 255).astype(np.uint8)
    col = np.asarray(Image.fromarray(col).filter(ImageFilter.UnsharpMask(1, 40, 1)))
    solid = cov > 0.5
    # the grip rails are thinner than an art pixel: keep a thin run of coverage where it sits outside the solid body
    thin = (cov > 0.2) & ~solid
    thin &= ~ndimage.binary_dilation(ndimage.binary_erosion(solid, iterations=1), iterations=2)   # not the body's own soft rim
    return col, solid | thin, thin

def cut(name, strip=STRIP_WHITE):
    w = W[name[:-1]]
    col, op, thin = sample(name, w)
    h = op.shape[0]
    lab = GD2._lab(col.reshape(-1, 3)).reshape(h, w, 3)
    L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(A, B); hue = np.degrees(np.arctan2(B, A)) % 360
    ink = op & (L < 0.24) & (C < 0.05)
    lit = op & (L > 0.86) & (C < 0.07)                                           # the light strip and white sparks
    lb, _ = ndimage.label(lit); lit &= np.isin(lb, np.unique(lb[lit & (L > 0.95)])) & (ndimage.sum(lit, lb, lb) >= 4)
    fire = op & ~lit & (C > 0.08) & (hue > 40) & (hue < 95) & (L > 0.55)         # glowing cracks
    red = op & ~fire & ~lit & (C > 0.05) & ((hue < 75) | (hue > 330))
    out = np.zeros((h, w, 4), np.uint8)
    st = op & ~ink & ~lit & ~fire & ~red
    q = Image.fromarray(col[st].reshape(1, -1, 3)).quantize(STEPS, method=Image.Quantize.MEDIANCUT, kmeans=4)
    spal = np.array(q.getpalette()[:STEPS * 3]).reshape(-1, 3)
    sidx = np.asarray(Image.fromarray(col).quantize(palette=q, dither=Image.Dither.NONE))
    sl = GD2._lab(strip)
    for y, x in zip(*np.where(op)):
        if ink[y, x]: c = INK
        elif thin[y, x]: c = tuple(int(v) for v in spal[min(sidx[y, x], STEPS - 1)])
        elif lit[y, x]:
            # the strip keeps Gemini's falloff: its lightness picks the step
            t = np.clip((L[y, x] - 0.86) / 0.12, 0, 1); c = tuple(strip[int(round(t * (len(strip) - 1)))])
        elif fire[y, x]: c = GD2._near(lab[y, x], FIRE)
        elif red[y, x]: c = GD2._near(lab[y, x], FLESH)
        else: c = tuple(int(v) for v in spal[min(sidx[y, x], STEPS - 1)])
        out[y, x, :3] = c; out[y, x, 3] = 255
    # the grip rails come out one art pixel thin: a lone line of pixels (empty both sides) is a rail, lit steel
    o = op.copy(); pa = np.pad(o, 1)
    lone = o & ((~pa[:-2, 1:-1] & ~pa[2:, 1:-1]) | (~pa[1:-1, :-2] & ~pa[1:-1, 2:]))
    rail = tuple(int(v) for v in spal[np.argmin(((spal - [150, 158, 168]) ** 2).sum(1))])
    out[lone, :3] = rail
    if strip is STRIP_BLUE: _blue(out, lit, ink)
    GD2._cap(out, CAP - 1)
    pad = 1; q = np.zeros((h + 2 * pad, w + 2 * pad, 4), np.uint8); q[pad:-pad, pad:-pad] = out
    return IG._reoutline(IG._cv(q)).px

def _blue(out, lit, ink):
    """the tube as one clean bar (Gemini's highlight breaks up when sampled), white along its middle, then the
    window's glass lit blue ring by ring, spreading only through the glass (never past the frame's ink lines)"""
    lb, n = ndimage.label(lit)
    tube = np.zeros_like(lit)
    for i, sl in enumerate(ndimage.find_objects(lb), 1):
        hh, ww = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if max(hh, ww) >= 3 * min(hh, ww): tube[sl] = True
        else: out[lb == i, :3] = STRIP_BLUE[0]      # a white spark (the opened vault's glow) stays white, no halo
    across = 0 if tube.sum(1).max() > tube.sum(0).max() else 1        # axis the tube is thin along
    ax = ndimage.find_objects(tube.astype(int))[0]
    for y, x in zip(*np.where(tube)):
        # the pale step on the tube's lower or right edge (light from the top left), white elsewhere
        nxt = (y + 1, x) if across == 0 else (y, x + 1)
        edge = nxt[0] >= tube.shape[0] or nxt[1] >= tube.shape[1] or not tube[nxt]
        out[y, x, :3] = STRIP_BLUE[1] if edge and tube.sum(axis=1 - across).max() > 2 else STRIP_BLUE[0]
    # glass: the rings stay within the tube's own length (plus one), so the frame's ends keep their steel
    lim = np.zeros_like(tube)
    if across == 0: lim[:, max(ax[1].start - 1, 0):ax[1].stop + 1] = True
    else: lim[max(ax[0].start - 1, 0):ax[0].stop + 1, :] = True
    free = (out[..., 3] > 0) & ~ink & lim
    done = tube.copy()
    for c in HALO:
        ring = ndimage.binary_dilation(done) & free & ~done
        out[ring, :3] = c; done |= ring
    out[tube, 3] = 255

def glow(px, strip=STRIP_WHITE):
    rgb = px[..., :3]; a = px[..., 3] > 0
    hot = np.zeros(a.shape, bool)
    cols = list(strip) + (HALO if strip is STRIP_BLUE else []) + FIRE[3:]
    for c in cols: hot |= np.all(rgb == c, -1)
    hot &= a
    g = np.zeros_like(px); g[hot] = px[hot]; return g, hot.any()

# Dec 8 2:06 PM Pat: "is it possible to give them a glow effect in game?" A halo layer, drawn additively and pulsing:
# stepped rings of arc blue out from the lit tube and glass, past the pod's outline onto whatever is behind it, the
# outer rings on a checker so the fade stays on the art grid (rule 1) with no smooth gradient (rule 7). PAD art px
# each side, so the halo shares the sprite's centre.
PAD = 8
RINGS = [(1.5, 8, 0), (2.5, 7, 0), (3.5, 6, 0), (4.5, 5, 0), (5.5, 4, 1), (6.5, 3, 1), (7.9, 3, 2)]   # (out to, arc step, dither)

def halo(px):
    rgb = px[..., :3]; a = px[..., 3] > 0
    src = np.zeros(a.shape, bool)
    for c in STRIP_BLUE + HALO: src |= np.all(rgb == c, -1)
    src &= a
    h, w = a.shape; S = np.zeros((h + 2 * PAD, w + 2 * PAD), bool); S[PAD:PAD + h, PAD:PAD + w] = src
    d = ndimage.distance_transform_edt(~S)
    out = np.zeros(S.shape + (4,), np.uint8)
    yy, xx = np.mgrid[:S.shape[0], :S.shape[1]]
    lo = 0
    for r, k, dith in RINGS:
        m = (d > lo) & (d <= r)
        if dith == 1: m &= (yy + xx) % 2 == 0
        if dith == 2: m &= (yy % 2 == 0) & (xx % 2 == 0)
        out[m, :3] = ARC[k]; out[m, 3] = 255; lo = r
    return out

if __name__ == '__main__':
    tiles = []
    for strip in (STRIP_WHITE, STRIP_BLUE):
        row = [cut(n, strip) for n in ('pod0', 'pod1', 'vault0', 'vault1')]
        for n, p in zip(('pod0', 'pod1', 'vault0', 'vault1'), row):
            a = p[..., 3] > 0; print(n, p.shape[1], p.shape[0], 'colours', len(np.unique(p[a][:, :3], axis=0)))
        tiles.append(row)
    s = 6; gap = 8
    Wd = sum(p.shape[1] for p in tiles[0]) + gap * 5; Hd = sum(max(p.shape[0] for p in r) for r in tiles) + gap * 3
    sheet = Image.new('RGBA', (Wd * s, Hd * s), (22, 30, 46, 255)); y = gap
    for r in tiles:
        x = gap
        for p in r:
            sheet.alpha_composite(Image.fromarray(p, 'RGBA').resize((p.shape[1] * s, p.shape[0] * s), Image.NEAREST), (x * s, y * s)); x += p.shape[1] + gap
        y += max(p.shape[0] for p in r) + gap
    sheet.save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/techpod.png')
