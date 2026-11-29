# GRAFT v35: Wren and Maro as hand-built pixel portraits in the classic cel anime look (late-80s OVA, as PC-98 era
# visual novels drew it): crisp one-pixel inked outlines, two or three flat cel tones per material with a hard
# shadow edge, big glossy eyes with heavy upper lids and two shines, hair in sharp clumps with a banded sheen.
# Every part is a smooth outline sampled at 4x and cut to whole pixels, so each edge is a clean pixel line; the
# ink is added afterwards on the edge of each part where it sits over something behind it.
# 144 x 264 pixels (half a game unit each), 8 frames per face: mouth shut/open, eyes open/shut, calm/set (Wren)
# or calm/afraid (Maro). Maro is drawn facing right and flipped, so Maro turns toward the text from the right.
#   python3 tools/art/fx/portraits.py [outdir]      (default: art/pixel, pf_<who>_<k>.png + manifest)
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
W, H, SS = 144, 264, 4

def hx(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

# ---------- the head is drawn in its own frame and scaled up about the jaw, so it can be sized against the body ----------
XF = None   # (scale, cx, cy) while a head part is drawn
K = 1.0     # drawing-space to pixel scale (0.5 draws the same 144 x 264 layout at 72 x 132)
RAW = False # set while a helper rasterizes points it already transformed
def tf(p):
    if RAW: return p
    if XF: k, cx, cy = XF; p = (cx + (p[0] - cx) * k, cy + (p[1] - cy) * k) + tuple(p[2:])
    return (p[0] * K, p[1] * K) + tuple(p[2:])
def head(on): global XF; XF = (1.12, 70, 104) if on else None

# ---------- curves ----------
def crom(pts, closed=True, n=10):
    """Catmull-Rom through pts. A point (x, y, 1) is a sharp corner."""
    P = [(p[0], p[1], len(p) > 2 and p[2]) for p in pts]
    if not closed: P = [P[0]] + P + [P[-1]]
    m = len(P); out = []
    rng = range(m) if closed else range(1, m - 2)
    for i in rng:
        p0, p1, p2, p3 = P[(i - 1) % m], P[i], P[(i + 1) % m], P[(i + 2) % m]
        if p1[2]: p0 = p1
        if p2[2]: p3 = p2
        for k in range(n):
            u = k / n; u2 = u * u; u3 = u2 * u
            x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3)
            y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)
            out.append((x, y))
    if not closed: out.append(P[-2][:2])
    return out

def mask_poly(pts, smooth=True):
    im = Image.new('L', (W * SS, H * SS), 0)
    pts = [tf(p) for p in pts]
    P = crom(pts) if smooth else [(p[0], p[1]) for p in pts]
    ImageDraw.Draw(im).polygon([(x * SS, y * SS) for x, y in P], fill=255)
    a = np.array(im, np.float32).reshape(H, SS, W, SS).mean(axis=(1, 3))
    return a > 127

def mask_ell(cx, cy, rx, ry, rot=0):
    pts = [(cx + math.cos(a) * rx * math.cos(rot) - math.sin(a) * ry * math.sin(rot), cy + math.cos(a) * rx * math.sin(rot) + math.sin(a) * ry * math.cos(rot)) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)]
    return mask_poly(pts, smooth=False)

def mask_stroke(pts, w, smooth=True):
    """A tapered-free stroke of width w (pixels) along an open curve."""
    im = Image.new('L', (W * SS, H * SS), 0); d = ImageDraw.Draw(im)
    pts = [tf(p) for p in pts]; w = w * K
    P = crom(pts, closed=False, n=8) if smooth and len(pts) > 2 else [(p[0], p[1]) for p in pts]
    d.line([(x * SS, y * SS) for x, y in P], fill=255, width=max(1, int(round(w * SS))), joint='curve')
    r = w * SS / 2
    for x, y in (P[0], P[-1]): d.ellipse((x * SS - r, y * SS - r, x * SS + r, y * SS + r), fill=255)
    a = np.array(im, np.float32).reshape(H, SS, W, SS).mean(axis=(1, 3))
    return a > 110

def taper(pts, w0, w1, smooth=True):
    """A stroke that thins from w0 to w1: a brush line for lids, brows and hair strands."""
    pts = [tf(p) for p in pts]; globals()['RAW'] = True
    try: return _taper(pts, w0 * K, w1 * K, smooth)
    finally: globals()['RAW'] = False
def _taper(pts, w0, w1, smooth):
    P = crom(pts, closed=False, n=8) if smooth and len(pts) > 2 else [(p[0], p[1]) for p in pts]
    L = [(P[i], P[i + 1]) for i in range(len(P) - 1)]
    left, right = [], []
    n = len(P)
    for i, (x, y) in enumerate(P):
        a = P[max(0, i - 1)]; b = P[min(n - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; d = math.hypot(dx, dy) or 1
        w = (w0 + (w1 - w0) * i / max(1, n - 1)) / 2
        left.append((x - dy / d * w, y + dx / d * w)); right.append((x + dy / d * w, y - dx / d * w))
    return mask_poly(left + right[::-1], smooth=False)

# ---------- the canvas: layered parts with groups, inked where a part sits in front of another ----------
class Canvas:
    def __init__(s):
        s.col = np.zeros((H, W, 3), np.uint8); s.grp = np.zeros((H, W), np.int16); s.z = {0: 0}; s.ink = {}; s.names = {}
        s.a = np.zeros((H, W), bool)
    def group(s, name, ink=None):
        gid = len(s.z); s.z[gid] = gid; s.ink[gid] = ink; s.names[name] = gid; return gid
    def fill(s, m, c, g, clip=None):
        if clip is not None: m = m & clip
        s.col[m] = hx(c); s.grp[m] = g; s.a |= m
    def paint(s, m, c, clip=None):
        """colour only, no change of group (cel shading, details)"""
        if clip is not None: m = m & clip
        s.col[m] = hx(c)
    def gmask(s, name): return s.grp == s.names[name]
    def inkit(s):
        out = s.col.copy(); G = s.grp
        for gid, ic in s.ink.items():
            if not ic: continue
            m = G == gid
            edge = np.zeros_like(m)
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nb = np.roll(np.roll(G, dy, 0), dx, 1)
                edge |= m & (nb != gid) & (nb < gid)
            out[edge] = hx(ic)
        return out

def line_px(out, pts, c, smooth=True, w=1.0):
    m = mask_stroke(pts, w, smooth); out[m] = hx(c); return m
def px(out, x, y, c): q = tf((x, y)); out[int(q[1]), int(q[0])] = hx(c)

INK = '#1a0e16'

# ================= WREN =================
def wren(mouth=False, blink=False, mood=False):
    S = {'skin': '#f4d2b4', 'skinS': '#d99c80', 'skinD': '#a8644e', 'blush': '#e8a690',
         'hair': '#2a3456', 'hairS': '#161b30', 'hairH': '#4c6096', 'hairX': '#8aa2d6',
         'suit': '#2d7480', 'suitS': '#1a4a54', 'suitH': '#58aab4', 'suitD': '#10303a',
         'amber': '#e09a30', 'amberS': '#9a5a1c', 'strap': '#2c2f3a', 'strapH': '#4a4f5e', 'metal': '#b8c0cc',
         'iris': '#2fb4b0', 'irisD': '#155a62', 'irisH': '#8ff0e0', 'white': '#fbf7f2', 'lip': '#b8705e'}
    cv = Canvas()
    gHairB = cv.group('hairB', INK); gBody = cv.group('body', INK); gNeck = cv.group('neck', INK)
    gCollar = cv.group('collar', INK); gEar = cv.group('ear', INK); gFace = cv.group('face', INK); gHair = cv.group('hair', INK)

    head(True)
    # hair behind the head: a spiky mass, heavier at the back (left)
    back = [(66, 24), (84, 24), (98, 32), (106, 46), (104, 60, 1), (110, 68), (100, 74, 1), (98, 92), (90, 110), (60, 120), (44, 118, 1), (28, 126),
            (36, 110, 1), (16, 104), (32, 94, 1), (10, 84), (30, 78, 1), (14, 62), (32, 58, 1), (24, 42), (42, 40, 1), (46, 28)]
    hb = mask_poly(back); cv.fill(hb, S['hair'], gHairB)
    cv.paint(mask_poly([(60, 60), (100, 50), (104, 80), (96, 112), (60, 120), (40, 112), (50, 84)]), S['hairS'], hb)
    cv.paint(mask_poly([(18, 64), (30, 54), (40, 46), (28, 70), (20, 86)]), S['hairH'], hb)

    head(False)
    # the flight suit: broad shoulders, chest, a high collar with amber piping
    body = [(4, 264, 1), (6, 214), (14, 192), (34, 178), (54, 170), (70, 168), (90, 170), (112, 178), (130, 192), (140, 214), (142, 264, 1)]
    bm = mask_poly(body); cv.fill(bm, S['suit'], gBody)
    # light from the upper left: the right side of the chest and the far shoulder fall into shadow
    cv.paint(mask_poly([(84, 172), (112, 178), (130, 192), (140, 214), (142, 264, 1), (96, 264, 1), (100, 220), (92, 190)]), S['suitS'], bm)
    cv.paint(mask_poly([(10, 206), (18, 192), (36, 180), (52, 174), (40, 186), (22, 198)]), S['suitH'], bm)
    # a chest plate and a seam
    cv.paint(mask_poly([(40, 210), (64, 200), (80, 204), (78, 248), (44, 252)]), S['suitS'], bm)
    cv.paint(mask_poly([(42, 212), (64, 203), (76, 206), (60, 212), (46, 218)]), S['suitH'], bm)
    # harness straps over each shoulder, and a buckle
    for st in ([(26, 186), (40, 182), (56, 240), (44, 246)], [(104, 182), (116, 188), (96, 246), (86, 240)]):
        cv.paint(mask_poly(st, smooth=False), S['strap'], bm)
    cv.paint(mask_poly([(28, 186), (32, 185), (48, 242), (45, 243)], smooth=False), S['strapH'], bm)
    cv.paint(mask_poly([(60, 224), (80, 224), (80, 238), (60, 238)], smooth=False), S['metal'], bm)
    cv.paint(mask_poly([(62, 226), (78, 226), (78, 236), (62, 236)], smooth=False), S['strap'], bm)
    cv.paint(mask_poly([(66, 229), (74, 229), (74, 233), (66, 233)], smooth=False), S['amber'], bm)
    # amber piping down the chest seam and along the shoulder
    for p_ in ([(70, 176), (72, 200), (76, 264)], [(16, 196), (36, 182), (56, 174)]):
        cv.paint(mask_stroke(p_, 1.6), S['amber'], bm)
    # a squadron patch on the near shoulder
    cv.paint(mask_poly([(14, 214), (28, 210), (30, 224), (16, 228)]), S['suitD'], bm)
    cv.paint(mask_poly([(17, 216), (26, 213), (27, 222), (18, 225)]), S['amber'], bm)

    # the neck, and its shadow under the jaw
    neck = [(52, 118), (78, 124), (80, 160), (76, 172, 1), (54, 172, 1), (50, 150)]
    nm = mask_poly(neck); cv.fill(nm, S['skin'], gNeck)
    cv.paint(mask_poly([(48, 112), (82, 120), (80, 146), (66, 138), (52, 140)]), S['skinS'], nm)
    cv.paint(mask_poly([(72, 130), (82, 128), (82, 172), (74, 172)]), S['skinS'], nm)

    # the high collar, open at the throat
    col = [(40, 168), (48, 152), (54, 150), (60, 166), (70, 170), (80, 164), (84, 150), (92, 154), (98, 170), (84, 182), (70, 184), (54, 182)]
    cm = mask_poly(col); cv.fill(cm, S['suit'], gCollar)
    cv.paint(mask_poly([(80, 164), (84, 150), (92, 154), (98, 170), (86, 180)]), S['suitS'], cm)
    cv.paint(mask_stroke([(44, 164), (52, 154), (58, 168), (70, 174), (80, 168), (86, 154), (94, 162)], 1.4), S['amber'], cm)

    head(True)
    # the ear, on the near (left) side
    em = mask_ell(42, 98, 6.5, 11, 0.15); cv.fill(em, S['skin'], gEar)
    cv.paint(mask_ell(43, 99, 3.5, 7, 0.15), S['skinS'], em)
    cv.paint(mask_ell(44.5, 100, 1.6, 4, 0.15), S['skinD'], em)

    # the face in 3/4 turned to the right: a long jaw to a pointed chin, cheekbone and brow on the far side
    face = [(46, 66), (64, 58), (84, 62), (94, 72), (95, 86), (92, 94, 1), (95, 104), (94, 116), (90, 124), (86, 132), (78, 140, 1),
            (70, 138), (58, 128), (48, 114), (44, 96)]
    fm = mask_poly(face); cv.fill(fm, S['skin'], gFace)
    # cel shadow: the far cheek beyond the nose, under the cheekbone, and a soft blush
    cv.paint(mask_poly([(92, 114), (94, 116), (90, 124), (86, 132), (82, 131), (88, 122)]), S['skinS'], fm)
    cv.paint(mask_poly([(46, 104), (52, 116), (60, 126), (70, 136), (60, 132), (50, 122), (45, 112)]), S['skinS'], fm)
    cv.paint(mask_ell(58, 114, 5, 2, 0.1), S['blush'], fm)
    # the shadow the bangs throw on the forehead
    cv.paint(mask_poly([(46, 66), (64, 58), (90, 66), (94, 80), (88, 76), (82, 84), (76, 76), (70, 86), (64, 76), (56, 84), (52, 74), (46, 80)]), S['skinS'], fm)

    out_extra = []
    # eyes
    def eye(cx, cy, w, h, near):
        if blink:
            out_extra.append(('taper', [(cx - w / 2, cy + 1), (cx, cy + 2.6), (cx + w / 2, cy + 0.6)], 2.2, 1.0, INK))
            out_extra.append(('taper', [(cx - w / 2 + 1, cy + 3.6), (cx + w / 2 - 2, cy + 3.2)], 0.9, 0.6, S['skinS']))
            return
        ey = [(cx - w / 2, cy + 1), (cx - w * 0.2, cy - h / 2), (cx + w * 0.35, cy - h / 2 + 0.6), (cx + w / 2, cy), (cx + w * 0.2, cy + h / 2), (cx - w * 0.25, cy + h / 2 - 0.4)]
        wm = mask_poly(ey); cv.paint(wm, S['white'], fm)
        cv.paint(mask_poly([(cx - w / 2, cy), (cx - w * 0.2, cy - h / 2), (cx + w * 0.4, cy - h / 2 + 0.8), (cx + w / 2, cy - 1), (cx, cy - h * 0.18)]), '#d8cfd0', wm)
        ix = cx + (w * 0.08 if near else w * 0.12)
        ir = mask_ell(ix, cy + 0.6, w * 0.25, h * 0.48) & wm
        cv.paint(ir, S['iris'], fm)
        cv.paint(mask_ell(ix, cy - h * 0.12, w * 0.25, h * 0.3) & ir, S['irisD'], fm)
        cv.paint(mask_ell(ix, cy + 0.8, w * 0.1, h * 0.22) & ir, INK, fm)
        cv.paint(mask_ell(ix + w * 0.03, cy + h * 0.32, w * 0.14, h * 0.1) & ir, S['irisH'], fm)
        out_extra.append(('shine', ix - w * 0.1, cy - h * 0.18, 2 if near else 1))
        out_extra.append(('shine2', ix + w * 0.1, cy + h * 0.16))
        # heavy upper lid with a flick at the outer corner, a thin lower lid
        out_extra.append(('taper', [(cx - w / 2 - 1, cy + 1.5), (cx - w * 0.2, cy - h / 2 - 0.6), (cx + w * 0.35, cy - h / 2), (cx + w / 2 + 1, cy - 0.5), (cx + w / 2 + 3, cy - 2.5)], 2.6, 1.2, INK))
        out_extra.append(('taper', [(cx - w * 0.15, cy + h / 2 + 0.4), (cx + w * 0.3, cy + h / 2 - 0.4), (cx + w / 2, cy + 1)], 0.8, 1.2, S['skinD']))
        # a crease above the lid
        out_extra.append(('taper', [(cx - w * 0.25, cy - h / 2 - 3), (cx + w * 0.3, cy - h / 2 - 2.4)], 0.8, 0.5, S['skinD']))
    eye(64, 98, 17, 13, True)
    eye(87, 98, 9, 12.5, False)
    # brows: set low and angled toward the nose when Wren means it
    if mood:
        out_extra.append(('taper', [(52, 84), (62, 84), (72, 88)], 2.6, 1.6, S['hairS']))
        out_extra.append(('taper', [(82, 88), (88, 85), (94, 84)], 2.0, 1.4, S['hairS']))
    else:
        out_extra.append(('taper', [(52, 84), (62, 81), (72, 83)], 2.4, 1.4, S['hairS']))
        out_extra.append(('taper', [(82, 84), (88, 82), (94, 83)], 1.8, 1.2, S['hairS']))
    # the nose: a bridge shadow on the near side and a sharp tip, in profile against the far cheek
    cv.paint(mask_poly([(83, 111), (89, 113), (86, 115)], smooth=False), S['skinS'], fm)
    out_extra.append(('taper', [(89.5, 109), (90.5, 112.5), (87.5, 114.5)], 1.0, 1.0, S['skinD']))
    # mouth
    if mouth:
        mm = mask_poly([(72, 125), (78, 123.5), (84, 124), (82, 129), (76, 130)]); cv.paint(mm, '#5a1f24', fm)
        cv.paint(mask_poly([(75, 128), (80, 127), (82, 129), (76, 130)]) & mm, '#c9606a', fm)
        out_extra.append(('taper', [(71, 125), (78, 123.4), (85, 124)], 1.2, 1.0, INK))
    else:
        out_extra.append(('taper', [(71, 125), (77, 124), (84, 124.5)], 1.3, 0.9, INK))
        out_extra.append(('taper', [(74, 128), (79, 128)], 0.8, 0.8, S['skinS']))
    # the chin's underside
    out_extra.append(('taper', [(68, 136), (76, 139)], 0.8, 0.8, S['skinD']))

    # bangs and side locks in front of the face: sharp clumps falling to the brows, the tips sweeping right
    bangs = [(40, 50), (52, 34), (70, 28), (88, 32), (100, 44), (104, 58), (98, 70, 1), (96, 62), (92, 82, 1), (86, 66), (82, 88, 1), (76, 68), (68, 86, 1),
             (64, 68), (56, 84, 1), (54, 70), (46, 90, 1), (44, 74), (40, 112, 1), (34, 92), (32, 70)]
    bm2 = mask_poly(bangs); cv.fill(bm2, S['hair'], gHair)
    # cel tones: dark under each clump, a light top, and a sheen band across the crown
    cv.paint(mask_poly([(44, 74), (46, 90, 1), (50, 76), (56, 84, 1), (60, 72), (68, 86, 1), (72, 72), (82, 88, 1), (84, 72), (92, 82, 1), (94, 66), (98, 70, 1), (100, 60), (94, 64), (88, 60), (80, 66), (70, 62), (60, 66), (50, 64), (42, 70)]), S['hairS'], bm2)
    cv.paint(mask_poly([(34, 92), (40, 112, 1), (42, 92), (40, 72), (34, 74)]), S['hairS'], bm2)
    cv.paint(mask_poly([(44, 46), (58, 34), (76, 31), (90, 36), (80, 38), (62, 40), (50, 50)]), S['hairH'], bm2)
    sheen = mask_poly([(48, 46), (56, 40), (60, 44), (54, 50)]) | mask_poly([(64, 38), (74, 35), (76, 39), (66, 42)]) | mask_poly([(80, 37), (88, 39), (88, 43), (80, 41)])
    cv.paint(sheen, S['hairX'], bm2)
    # strands: a few inked lines inside the mass
    out = cv.inkit()
    for st in ([(58, 36), (56, 52), (52, 70)], [(76, 32), (74, 50), (70, 70)], [(90, 38), (90, 54), (88, 68)]):
        out[taper(st, 1.0, 0.6)] = hx(S['hairS'])

    for e in out_extra:
        if e[0] == 'taper': out[taper(e[1], e[2], e[3])] = hx(e[4])
        elif e[0] == 'shine':
            q = tf((e[1], e[2])); x, y, r = int(round(q[0])), int(round(q[1])), e[3]
            for dy in range(-r, r + 1):
                for dx in range(-r, r + 1):
                    if dx * dx + dy * dy <= r * r + 1: out[y + dy, x + dx] = hx('#ffffff')
        elif e[0] == 'shine2': q = tf((e[1], e[2])); out[int(round(q[1])), int(round(q[0]))] = hx('#ffffff')
    alpha = cv.a | np.all(out != 0, axis=-1) & False
    head(False)
    return out, cv.a

# ================= MARO =================
def maro(mouth=False, blink=False, mood=False):
    S = {'skin': '#f6dccb', 'skinS': '#dcab94', 'skinD': '#ae7a62', 'blush': '#eeb0a4',
         'hair': '#d4d8ea', 'hairS': '#9ca2c4', 'hairD': '#6c7096', 'hairX': '#ffffff',
         'coat': '#eef0f6', 'coatS': '#b8bccc', 'coatD': '#8a8ea6', 'turtle': '#2e2a40', 'turtleS': '#1c1a2a', 'purple': '#7553b5',
         'iris': '#9a7ae6', 'irisD': '#4a3488', 'irisH': '#e0d0ff', 'white': '#fbf7f2', 'clip': '#d84a6a', 'glass': '#2a2440', 'lens': '#cfe8ff'}
    cv = Canvas()
    gHairB = cv.group('hairB', INK); gBody = cv.group('body', INK); gNeck = cv.group('neck', INK)
    gTurtle = cv.group('turtle', INK); gEar = cv.group('ear', INK); gFace = cv.group('face', INK); gHair = cv.group('hair', INK)
    head(True)
    # long hair behind, falling past the shoulders on the near side
    back = [(68, 22), (92, 28), (106, 46), (108, 70), (104, 100), (98, 120), (90, 132), (60, 130), (34, 150), (24, 196), (14, 214, 1), (12, 180), (18, 130), (22, 90), (28, 56), (44, 32)]
    hb = mask_poly(back); cv.fill(hb, S['hairS'], gHairB)
    cv.paint(mask_poly([(24, 120), (30, 90), (36, 130), (30, 170), (22, 200), (18, 190)]), S['hair'], hb)
    cv.paint(mask_poly([(20, 150), (24, 140), (26, 180), (18, 204)]), S['hairD'], hb)
    head(False)
    # lab coat with open lapels over a dark turtleneck
    body = [(4, 264, 1), (6, 216), (16, 194), (36, 180), (56, 172), (70, 170), (88, 172), (110, 180), (128, 194), (140, 216), (142, 264, 1)]
    bm = mask_poly(body); cv.fill(bm, S['coat'], gBody)
    cv.paint(mask_poly([(88, 174), (110, 180), (128, 194), (140, 216), (142, 264, 1), (100, 264, 1), (104, 224), (96, 192)]), S['coatS'], bm)
    # the open front: turtleneck showing between the lapels
    cv.paint(mask_poly([(54, 176), (86, 176), (84, 264, 1), (58, 264, 1)]), S['turtle'], bm)
    cv.paint(mask_poly([(74, 178), (86, 176), (84, 264, 1), (76, 264, 1)]), S['turtleS'], bm)
    # lapels
    lapL = [(40, 182), (56, 174), (62, 200), (60, 264, 1), (50, 264, 1), (46, 214)]
    lapR = [(86, 174), (100, 182), (94, 214), (88, 264, 1), (80, 264, 1), (80, 200)]
    cv.paint(mask_poly(lapL), S['coat'], bm); cv.paint(mask_poly(lapR), S['coatS'], bm)
    cv.paint(mask_stroke([(56, 176), (62, 202), (60, 262)], 1.2), S['coatD'], bm)
    cv.paint(mask_stroke([(86, 176), (80, 202), (82, 262)], 1.2), S['coatD'], bm)
    # an ID badge on a clip
    cv.paint(mask_poly([(102, 226), (118, 226), (118, 244), (102, 244)], smooth=False), S['coatD'], bm)
    cv.paint(mask_poly([(104, 228), (116, 228), (116, 236), (104, 236)], smooth=False), S['purple'], bm)
    cv.paint(mask_poly([(108, 220), (112, 220), (112, 227), (108, 227)], smooth=False), S['coatD'], bm)
    cv.paint(mask_poly([(104, 238), (114, 238), (114, 240), (104, 240)], smooth=False), S['coat'], bm)
    # neck, turtleneck collar
    nm = mask_poly([(54, 118), (78, 124), (80, 160), (54, 160), (50, 140)]); cv.fill(nm, S['skin'], gNeck)
    cv.paint(mask_poly([(48, 112), (82, 120), (80, 146), (66, 138), (52, 140)]), S['skinS'], nm)
    tm = mask_poly([(48, 166), (52, 150), (66, 154), (82, 150), (88, 166), (82, 180), (56, 180)]); cv.fill(tm, S['turtle'], gTurtle)
    cv.paint(mask_poly([(72, 152), (82, 150), (88, 166), (82, 180), (74, 178)]), S['turtleS'], tm)
    for yy in (158, 164, 170): cv.paint(mask_stroke([(52, yy), (68, yy + 2), (84, yy)], 0.8), S['turtleS'], tm)
    head(True)
    # ear
    em = mask_ell(43, 99, 6, 10, 0.15); cv.fill(em, S['skin'], gEar)
    cv.paint(mask_ell(44, 100, 3.2, 6.4, 0.15), S['skinS'], em)
    # face: softer, a rounder jaw and a smaller chin
    face = [(46, 66), (64, 58), (84, 62), (94, 72), (95, 86), (93, 94, 1), (95, 104), (93, 116), (88, 126), (82, 134), (74, 139, 1),
            (66, 136), (56, 128), (48, 116), (44, 96)]
    fm = mask_poly(face); cv.fill(fm, S['skin'], gFace)
    cv.paint(mask_poly([(91, 114), (93, 116), (88, 126), (82, 132), (80, 131), (87, 122)]), S['skinS'], fm)
    cv.paint(mask_poly([(46, 106), (54, 120), (64, 130), (72, 136), (62, 134), (50, 124), (45, 112)]), S['skinS'], fm)
    cv.paint(mask_ell(60, 114, 5, 2, 0.1), S['blush'], fm)
    cv.paint(mask_poly([(46, 66), (64, 58), (92, 68), (94, 82), (86, 78), (76, 86), (68, 76), (58, 84), (50, 74), (46, 82)]), S['skinS'], fm)
    out_extra = []
    def eye(cx, cy, w, h, near):
        if blink:
            out_extra.append(('taper', [(cx - w / 2, cy + 1.5), (cx, cy + 3), (cx + w / 2, cy + 1)], 2.0, 1.0, INK)); return
        ey = [(cx - w / 2, cy + 1), (cx - w * 0.2, cy - h / 2), (cx + w * 0.35, cy - h / 2 + 0.6), (cx + w / 2, cy + 0.5), (cx + w * 0.2, cy + h / 2), (cx - w * 0.25, cy + h / 2 - 0.4)]
        wm = mask_poly(ey); cv.paint(wm, S['white'], fm)
        cv.paint(mask_poly([(cx - w / 2, cy), (cx - w * 0.2, cy - h / 2), (cx + w * 0.4, cy - h / 2 + 0.8), (cx + w / 2, cy - 1), (cx, cy - h * 0.18)]), '#dcd2d6', wm)
        ix = cx + (w * 0.06 if near else w * 0.1) + (0 if not mood else -w * 0.05)
        ir = mask_ell(ix, cy + 0.6, w * 0.26, h * 0.5) & wm; cv.paint(ir, S['iris'], fm)
        cv.paint(mask_ell(ix, cy - h * 0.12, w * 0.26, h * 0.3) & ir, S['irisD'], fm)
        cv.paint(mask_ell(ix, cy + 0.8, w * 0.1, h * 0.2) & ir, INK, fm)
        cv.paint(mask_ell(ix + w * 0.03, cy + h * 0.32, w * 0.15, h * 0.1) & ir, S['irisH'], fm)
        out_extra.append(('shine', ix - w * 0.1, cy - h * 0.16, 2 if near else 1)); out_extra.append(('shine2', ix + w * 0.1, cy + h * 0.18))
        out_extra.append(('taper', [(cx - w / 2 - 1, cy + 1.5), (cx - w * 0.2, cy - h / 2 - 0.4), (cx + w * 0.35, cy - h / 2), (cx + w / 2 + 1, cy), (cx + w / 2 + 2.5, cy - 1.5)], 2.2, 1.0, INK))
        out_extra.append(('taper', [(cx - w * 0.15, cy + h / 2 + 0.4), (cx + w * 0.3, cy + h / 2 - 0.4), (cx + w / 2, cy + 1)], 0.8, 1.1, S['skinD']))
        # long lashes at the outer corner
        out_extra.append(('taper', [(cx + w / 2, cy - 0.5), (cx + w / 2 + 3, cy - 3.5)], 1.0, 0.4, INK))
    eye(64, 99, 16, 13.5, True); eye(87, 99, 8.5, 13, False)
    if mood:  # afraid: brows raised and drawn together
        out_extra.append(('taper', [(54, 82), (64, 80), (72, 82)], 1.8, 1.2, S['hairD']))
        out_extra.append(('taper', [(82, 82), (88, 80), (93, 82)], 1.6, 1.0, S['hairD']))
    else:
        out_extra.append(('taper', [(53, 85), (62, 83), (72, 85)], 1.6, 1.0, S['hairD']))
        out_extra.append(('taper', [(82, 85), (88, 84), (93, 85)], 1.4, 0.9, S['hairD']))
    cv.paint(mask_poly([(82, 111), (88, 113), (85, 115)], smooth=False), S['skinS'], fm)
    out_extra.append(('taper', [(88.5, 109), (89.5, 112.5), (86.5, 114.5)], 1.0, 1.0, S['skinD']))
    if mouth:
        mm = mask_poly([(73, 124), (79, 123), (84, 124), (82, 128.5), (76, 129)]); cv.paint(mm, '#5a1f24', fm)
        cv.paint(mask_poly([(75, 127), (80, 126.5), (82, 128.5), (76, 129)]) & mm, '#c97b84', fm)
        out_extra.append(('taper', [(72, 124.2), (78, 122.8), (85, 123.8)], 1.1, 0.9, INK))
    else:
        out_extra.append(('taper', [(72, 124.5), (78, 124), (84, 124.2)], 1.1, 0.8, INK) if not mood else ('taper', [(72, 125.5), (78, 124.4), (84, 125.4)], 1.1, 0.8, INK))
    # glasses: thin frames, the near lens full, the far one narrowed by the turn, an arm back to the ear
    gl = []
    gl.append(('ring', [(52, 92), (64, 88), (76, 91), (76, 104), (64, 108), (52, 105)]))
    gl.append(('ring', [(81, 91), (89, 89), (95, 91), (94, 104), (88, 107), (81, 104)]))
    # bangs: side-swept, parted on the near side, long locks framing the face
    bangs = [(36, 56), (48, 36), (68, 26), (90, 30), (104, 44), (108, 62), (104, 86), (100, 72, 1), (96, 92, 1), (92, 70), (84, 84, 1), (78, 66), (70, 76, 1), (60, 64), (52, 74, 1), (50, 64), (46, 80),
             (44, 120), (40, 150), (36, 132, 1), (34, 104), (32, 76)]
    hm = mask_poly(bangs); cv.fill(hm, S['hair'], gHair)
    cv.paint(mask_poly([(46, 70), (52, 74, 1), (58, 66), (70, 76, 1), (76, 66), (84, 84, 1), (88, 70), (96, 92, 1), (98, 72), (100, 72, 1), (104, 70), (96, 60), (84, 58), (70, 60), (56, 58), (46, 64)]), S['hairS'], hm)
    cv.paint(mask_poly([(34, 104), (36, 132, 1), (40, 150), (42, 118), (40, 90), (34, 84)]), S['hairS'], hm)
    cv.paint(mask_poly([(48, 42), (64, 32), (84, 32), (98, 42), (84, 40), (64, 40), (52, 48)]), S['hairX'], hm)
    cv.paint(mask_poly([(42, 60), (50, 46), (58, 44), (50, 56)]), S['hairX'], hm)
    out = cv.inkit()
    for st in ([(62, 34), (58, 50), (54, 66)], [(80, 32), (80, 50), (78, 64)], [(96, 40), (98, 58), (98, 76)], [(40, 80), (40, 110), (38, 140)]):
        out[taper(st, 1.0, 0.6)] = hx(S['hairS'])
    # a red clip in the hair
    out[mask_poly([(40, 64), (50, 60), (52, 64), (42, 68)], smooth=False)] = hx(S['clip'])
    out[mask_poly([(41, 64), (49, 61), (50, 62), (42, 65)], smooth=False)] = hx('#ff8aa4')
    for e in out_extra:
        if e[0] == 'taper': out[taper(e[1], e[2], e[3])] = hx(e[4])
        elif e[0] == 'shine':
            q = tf((e[1], e[2])); x, y, r = int(round(q[0])), int(round(q[1])), e[3]
            for dy in range(-r, r + 1):
                for dx in range(-r, r + 1):
                    if dx * dx + dy * dy <= r * r + 1: out[y + dy, x + dx] = hx('#ffffff')
        elif e[0] == 'shine2': q = tf((e[1], e[2])); out[int(round(q[1])), int(round(q[0]))] = hx('#ffffff')
    for _, pts in gl:
        P = pts + [pts[0]]
        out[mask_stroke(P, 1.0, smooth=True)] = hx(S['glass'])
    out[mask_stroke([(52, 95), (44, 94)], 1.0, smooth=False)] = hx(S['glass'])
    out[mask_stroke([(76, 95), (81, 95)], 1.0, smooth=False)] = hx(S['glass'])
    # the glint across the near lens
    out[mask_stroke([(56, 104), (60, 100)], 1.0, smooth=False) & ~mask_stroke([(0, 0), (1, 1)], 1)] = hx(S['lens'])
    if mood:  # a sweat drop at the far temple
        d = mask_poly([(98, 74), (101, 82), (98, 85), (95, 82)])
        out[d] = hx('#9fd8ff'); out[mask_stroke([(98, 74), (101, 82), (98, 85), (95, 82), (98, 74)], 0.8)] = hx('#3a5a8a'); px(out, 97, 81, '#ffffff')
    a = cv.a.copy(); head(False)
    return out, a

def frames(fn):
    for k in range(8):
        yield k, fn(mouth=bool(k & 1), blink=bool(k & 2), mood=bool(k & 4))

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'art', 'pixel')
    man_p = os.path.join(ROOT, 'art', 'pixel', 'manifest.json'); man = json.load(open(man_p)) if out.endswith('pixel') else None
    for who, fn, flip in (('wren', wren, False), ('maro', maro, True)):
        for k, (rgb, a) in frames(fn):
            im = np.dstack([rgb, (a * 255).astype(np.uint8)])
            if flip: im = im[:, ::-1]
            Image.fromarray(im, 'RGBA').save(os.path.join(out, f'pf_{who}_{k}.png'))
            if man is not None: man[f'pf_{who}_{k}'] = {'w': W / 2, 'h': H / 2, 'px': 0, 'py': 0}
    if man is not None: json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
    print('wrote portraits to', out)
