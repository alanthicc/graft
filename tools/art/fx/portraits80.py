# GRAFT v36 test: Wren and Maro in the early-80s TV mecha-anime look, as pixel art.
# What makes that look, and what this draws: warm skin with one hard, flat shadow and a few hatch strokes in it,
# thick black ink, smaller almond eyes with one shine, straight heavy brows, a squarer jaw, flat colour with very
# few tones, and a pilot in a flight helmet with the visor pushed up. The designs are GRAFT's own (teal and amber,
# Wren's squadron kit, Maro's lab coat), only the period look is borrowed.
# The layout is drawn on a 144 x 264 grid and rendered at two densities to compare:
#   chunky: 72 x 132 pixels, one pixel per game unit (blocky, arcade-portrait feel)
#   fine:   144 x 264 pixels, half a unit each (same density as the current portraits)
#   python3 tools/art/fx/portraits80.py outdir [chunky|fine|both]
#   python3 tools/art/fx/portraits80.py --install chunky|fine   (writes pf_<who>_<k>.png into art/pixel)
import json, math, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import portraits as P
from portraits import Canvas, mask_poly, mask_ell, mask_stroke, taper, hx, head

INK = '#120a0c'

def dots(out, pts, c, r=1):
    """pixel highlights at drawing-space points, r in drawing units (one pixel minimum)"""
    for x, y in pts:
        q = P.tf((x, y)); rr = max(0, int(round(r * P.K)) - 1)
        X, Y = int(round(q[0])), int(round(q[1]))
        out[Y - rr:Y + rr + 1, X - rr:X + rr + 1] = hx(c)

def eye80(cv, fm, out_extra, cx, cy, w, h, near, blink, S, mood_brow):
    """the period eye: a long almond, heavy upper line, a dark iris filling most of it, one hard shine"""
    if blink:
        out_extra.append(('t', [(cx - w / 2 - 1, cy + 0.5), (cx, cy + 2.2), (cx + w / 2 + 1, cy)], 3.0, 1.6, INK)); return
    ey = [(cx - w / 2, cy + 1.2), (cx - w * 0.15, cy - h / 2), (cx + w * 0.35, cy - h / 2 + 0.4), (cx + w / 2, cy - 0.4), (cx + w * 0.15, cy + h / 2), (cx - w * 0.3, cy + h / 2 - 0.6)]
    wm = mask_poly(ey); cv.paint(wm, S['white'], fm)
    ix = cx + w * (0.06 if near else 0.12)
    ir = mask_ell(ix, cy + 0.4, w * 0.27, h * 0.56) & wm
    cv.paint(ir, S['iris'], fm)
    cv.paint(mask_ell(ix, cy - h * 0.2, w * 0.27, h * 0.3) & ir, S['irisD'], fm)
    cv.paint(mask_ell(ix + w * 0.02, cy + 0.6, w * 0.11, h * 0.24) & ir, INK, fm)
    out_extra.append(('dot', [(ix - w * 0.1, cy - h * 0.12)], '#ffffff', 2.2 if near else 1.4))
    # the heavy upper line, running past the outer corner
    out_extra.append(('t', [(cx - w / 2 - 1, cy + 1.6), (cx - w * 0.15, cy - h / 2 - 0.8), (cx + w * 0.35, cy - h / 2 - 0.4), (cx + w / 2 + 1.5, cy - 0.2)], 3.4, 2.2, INK))
    out_extra.append(('t', [(cx - w * 0.1, cy + h / 2 + 0.6), (cx + w / 2, cy + 1.2)], 1.2, 1.4, S['skinD']))

def apply(out, ex):
    for e in ex:
        if e[0] == 't': out[taper(e[1], e[2], e[3])] = hx(e[4])
        elif e[0] == 'dot': dots(out, e[1], e[2], e[3])
        elif e[0] == 's': out[mask_stroke(e[1], e[2], e[3] if len(e) > 4 else True)] = hx(e[-1] if len(e) > 4 else e[3])

# ================= WREN: a squadron pilot in a flight helmet, visor up =================
def wren(mouth=False, blink=False, mood=False):
    S = {'skin': '#f2b88c', 'skinS': '#c87650', 'skinD': '#8e4a34',
         'hair': '#2c3050', 'hairS': '#171a2e', 'hairH': '#55608e',
         'hel': '#eef0ee', 'helS': '#aeb8c0', 'helD': '#6e7a86', 'teal': '#2a8a90', 'tealS': '#185a62', 'tealH': '#62c4c4',
         'visor': '#e89a30', 'visorH': '#ffd884', 'visorS': '#a45e18', 'cup': '#26303e', 'cupH': '#4a5a6e',
         'jak': '#e8ebe6', 'jakS': '#a6b0b6', 'jakD': '#6c767e', 'suit': '#2a8a90', 'suitS': '#185a62', 'amber': '#e8a030',
         'strap': '#2a2a32', 'iris': '#2e4f9e', 'irisD': '#1a2a5e', 'white': '#fbf6ee'}
    cv = Canvas(); ex = []
    gBody = cv.group('body', INK); gNeck = cv.group('neck', INK); gCol = cv.group('collar', INK); gFace = cv.group('face', INK)
    gHair = cv.group('hair', INK); gHel = cv.group('helmet', INK); gCup = cv.group('cup', INK); gVis = cv.group('visor', INK)
    # ---- the flight jacket over a teal suit ----
    body = [(2, 264, 1), (4, 212), (14, 190), (36, 176), (56, 170), (72, 168), (92, 170), (114, 178), (132, 192), (142, 214), (142, 264, 1)]
    bm = mask_poly(body); cv.fill(bm, S['jak'], gBody)
    # light from the upper right: the near (left) side of the chest falls into shadow
    cv.paint(mask_poly([(2, 264, 1), (4, 212), (14, 190), (36, 176), (44, 200), (38, 264, 1)]), S['jakS'], bm)
    # the open front: the suit and its zip
    cv.paint(mask_poly([(52, 174), (90, 174), (98, 264, 1), (46, 264, 1)]), S['suit'], bm)
    cv.paint(mask_poly([(52, 174), (62, 174), (60, 264, 1), (46, 264, 1)]), S['suitS'], bm)
    cv.paint(mask_stroke([(72, 176), (74, 264)], 2.4), S['amber'], bm)
    # lapels folding back, with an inked edge
    for lap in ([(40, 180), (54, 172), (62, 206), (52, 264, 1), (40, 264, 1), (38, 214)], [(90, 172), (106, 180), (104, 214), (100, 264, 1), (90, 264, 1), (84, 206)]):
        cv.paint(mask_poly(lap), S['jak'], bm)
    cv.paint(mask_poly([(40, 180), (54, 172), (58, 190), (44, 200), (38, 214)]), S['jakS'], bm)
    ex.append(('s', [(54, 172), (62, 206), (52, 262)], 2.0, INK)); ex.append(('s', [(90, 172), (84, 206), (92, 262)], 2.0, INK))
    # fold creases in the jacket and a squadron flash on the shoulder
    ex.append(('s', [(110, 196), (118, 230)], 1.6, S['jakD'])); ex.append(('s', [(24, 214), (28, 244)], 1.6, S['jakD']))
    cv.paint(mask_poly([(112, 186), (128, 194), (126, 206), (112, 200)]), S['teal'], bm)
    cv.paint(mask_poly([(114, 190), (126, 196), (125, 200), (114, 195)]), S['amber'], bm)
    # ---- neck and the suit's high collar ----
    nm = mask_poly([(54, 118), (80, 124), (82, 162), (56, 164), (50, 140)]); cv.fill(nm, S['skin'], gNeck)
    cv.paint(mask_poly([(48, 112), (84, 118), (82, 150), (66, 142), (52, 148)]), S['skinS'], nm)
    cm = mask_poly([(50, 168), (54, 152), (66, 156), (80, 152), (88, 168), (82, 180), (58, 180)]); cv.fill(cm, S['suit'], gCol)
    cv.paint(mask_poly([(50, 168), (54, 152), (62, 155), (60, 180), (56, 180)]), S['suitS'], cm)
    cv.paint(mask_stroke([(54, 156), (66, 160), (80, 156)], 1.6), S['tealH'], cm)
    # ---- the face, 3/4 to the right: a squarer jaw and a firm chin ----
    head(True)
    face = [(46, 66), (64, 58), (84, 62), (94, 72), (95, 86), (92, 94, 1), (96, 104), (95, 116), (92, 126), (86, 135), (76, 141, 1),
            (64, 138), (54, 128), (47, 114), (44, 96)]
    fm = mask_poly(face); cv.fill(fm, S['skin'], gFace)
    # one hard shadow down the near side and under the jaw, and hatch strokes in it
    cv.paint(mask_poly([(44, 80), (54, 82), (52, 100), (58, 116), (66, 130), (76, 141, 1), (64, 138), (54, 128), (47, 114), (44, 96)]), S['skinS'], fm)
    cv.paint(mask_poly([(46, 66), (64, 58), (94, 70), (95, 80), (80, 78), (62, 80), (48, 84)]), S['skinS'], fm)
    for hy in (104, 110, 116):
        ex.append(('t', [(50, hy), (55, hy + 5)], 1.2, 0.8, S['skinD']))
    # eyes, brows, nose, mouth
    eye80(cv, fm, ex, 65, 99, 14, 9.5, True, blink, S, mood)
    eye80(cv, fm, ex, 87.5, 99, 7.5, 9, False, blink, S, mood)
    by = 2.5 if mood else 0
    ex.append(('t', [(54, 88), (63, 86 + by * 0.4), (73, 87 + by)], 3.4, 2.6, S['hairS']))
    ex.append(('t', [(82, 87 + by * 0.6), (88, 86), (94, 86.5)], 2.8, 2.0, S['hairS']))
    ex.append(('t', [(91, 109), (92, 112.5), (89, 114.5)], 1.4, 1.2, INK))
    cv.paint(mask_poly([(80, 112), (88, 115), (84, 118)], smooth=False), S['skinS'], fm)
    if mouth:
        mm = mask_poly([(72, 125), (79, 124), (85, 125), (82, 130), (76, 131)]); cv.paint(mm, '#5a1a1e', fm)
        cv.paint(mask_poly([(75, 129), (81, 128.5), (82, 130), (76, 131)]) & mm, '#c25a5a', fm)
        ex.append(('t', [(71, 125), (78, 123.6), (86, 124.6)], 1.8, 1.4, INK))
    else:
        ex.append(('t', [(71, 125.5), (78, 125), (85, 124)], 1.9, 1.4, INK))
        ex.append(('t', [(75, 129), (80, 129)], 1.2, 1.2, S['skinS']))
    # ---- hair: chunky bangs under the helmet rim ----
    bangs = [(40, 66), (60, 62), (80, 64), (98, 70), (100, 80, 1), (94, 76), (90, 90, 1), (84, 78), (76, 92, 1), (70, 80), (60, 94, 1), (56, 80), (48, 98, 1), (44, 82), (40, 104, 1), (36, 86)]
    hm = mask_poly(bangs); cv.fill(hm, S['hair'], gHair)
    cv.paint(mask_poly([(40, 66), (98, 70), (98, 76), (80, 72), (60, 72), (42, 76)]), S['hairS'], hm)
    cv.paint(mask_poly([(84, 78), (88, 76), (90, 88, 1), (86, 82)]) | mask_poly([(62, 80), (68, 78), (62, 90, 1)]), S['hairH'], hm)
    # ---- the helmet: a rounded shell, a teal crest band, the visor pushed up ----
    shell = [(28, 112), (24, 82), (30, 58), (46, 40), (70, 32), (94, 36), (108, 50), (112, 66), (104, 72), (90, 68), (74, 66), (58, 68), (46, 76), (44, 92), (40, 112)]
    sm = mask_poly(shell); cv.fill(sm, S['hel'], gHel)
    cv.paint(mask_poly([(28, 112), (24, 82), (30, 58), (46, 40), (44, 52), (40, 76), (38, 112)]), S['helS'], sm)
    cv.paint(mask_poly([(28, 112), (26, 94), (34, 96), (38, 112)]), S['helD'], sm)
    band = [(68, 33), (82, 33), (90, 48), (90, 67), (78, 66), (76, 48)]
    cv.paint(mask_poly(band), S['teal'], sm)
    cv.paint(mask_poly([(82, 33), (90, 48), (90, 67), (86, 66), (85, 48), (78, 33)]), S['tealH'], sm)
    cv.paint(mask_poly([(68, 33), (72, 33), (80, 48), (81, 66), (78, 66), (76, 48)]), S['tealS'], sm)
    ex.append(('s', [(34, 60), (36, 84)], 1.4, S['helD']))
    # the pushed-up visor across the front of the shell
    vm = mask_poly([(42, 72), (56, 60), (76, 56), (98, 60), (110, 64), (108, 72), (96, 67), (76, 64), (58, 67), (46, 78)])
    cv.fill(vm, S['visor'], gVis)
    cv.paint(mask_poly([(56, 60), (76, 56), (98, 60), (96, 63), (76, 60), (58, 64)]), S['visorH'], vm)
    cv.paint(mask_poly([(42, 72), (56, 62), (52, 68), (46, 78)]), S['visorS'], vm)
    # the ear cup with its little lamp, the chin strap and a mic boom
    cup = mask_poly([(32, 90), (46, 88), (50, 102), (48, 118), (34, 120), (28, 104)])
    cv.fill(cup, S['cup'], gCup)
    cv.paint(mask_poly([(36, 92), (44, 91), (46, 100), (38, 101)]), S['cupH'], cup)
    head(False)
    out = cv.inkit()
    head(True)
    out[mask_stroke([(44, 116), (56, 132), (70, 142)], 2.6)] = hx(S['strap'])
    out[mask_stroke([(48, 112), (60, 122), (64, 126)], 1.6)] = hx(S['cup'])
    dots(out, [(65, 127)], S['cupH'], 2)
    dots(out, [(41, 96)], '#ff5a4a', 1.6)
    apply(out, ex)
    a = cv.a.copy(); head(False)
    return out, a

# ================= MARO: the scientist, long silver hair, glasses, lab coat =================
def maro(mouth=False, blink=False, mood=False):
    S = {'skin': '#f4cdb0', 'skinS': '#cc8e72', 'skinD': '#94584a',
         'hair': '#dfe2ee', 'hairS': '#9aa0c0', 'hairD': '#5e6288',
         'coat': '#eceff4', 'coatS': '#aeb4c6', 'coatD': '#767c96', 'turtle': '#2c2840', 'turtleS': '#18162a', 'purple': '#7a56be',
         'iris': '#6a4ab8', 'irisD': '#33246e', 'white': '#fbf6ee', 'clip': '#d8445e', 'glass': '#20182c'}
    cv = Canvas(); ex = []
    gHairB = cv.group('hairB', INK); gBody = cv.group('body', INK); gNeck = cv.group('neck', INK); gTur = cv.group('turtle', INK)
    gFace = cv.group('face', INK); gHair = cv.group('hair', INK)
    head(True)
    back = [(68, 22), (94, 28), (110, 48), (112, 76), (108, 106), (100, 128), (86, 140), (60, 132), (36, 152), (24, 200), (10, 226, 1), (14, 186),
            (6, 150, 1), (18, 132), (16, 96), (24, 60), (40, 34)]
    hb = mask_poly(back); cv.fill(hb, S['hairS'], gHairB)
    cv.paint(mask_poly([(18, 132), (24, 100), (34, 136), (28, 180), (16, 210), (14, 186)]), S['hair'], hb)
    head(False)
    body = [(2, 264, 1), (4, 214), (16, 192), (38, 178), (58, 172), (72, 170), (90, 172), (112, 180), (130, 194), (142, 216), (142, 264, 1)]
    bm = mask_poly(body); cv.fill(bm, S['coat'], gBody)
    cv.paint(mask_poly([(2, 264, 1), (4, 214), (16, 192), (38, 178), (46, 204), (40, 264, 1)]), S['coatS'], bm)
    cv.paint(mask_poly([(54, 176), (88, 176), (92, 264, 1), (52, 264, 1)]), S['turtle'], bm)
    cv.paint(mask_poly([(54, 176), (64, 176), (62, 264, 1), (52, 264, 1)]), S['turtleS'], bm)
    for lap in ([(40, 182), (56, 174), (64, 206), (56, 264, 1), (44, 264, 1), (40, 214)], [(88, 174), (104, 182), (102, 214), (98, 264, 1), (88, 264, 1), (82, 206)]):
        cv.paint(mask_poly(lap), S['coat'], bm)
    ex.append(('s', [(56, 174), (64, 206), (56, 262)], 2.0, INK)); ex.append(('s', [(88, 174), (82, 206), (90, 262)], 2.0, INK))
    ex.append(('s', [(112, 198), (120, 236)], 1.6, S['coatD']))
    cv.paint(mask_poly([(104, 226), (120, 226), (120, 244), (104, 244)], smooth=False), S['coatD'], bm)
    cv.paint(mask_poly([(106, 228), (118, 228), (118, 236), (106, 236)], smooth=False), S['purple'], bm)
    nm = mask_poly([(54, 118), (80, 124), (82, 162), (56, 164), (50, 140)]); cv.fill(nm, S['skin'], gNeck)
    cv.paint(mask_poly([(48, 112), (84, 118), (82, 150), (66, 142), (52, 148)]), S['skinS'], nm)
    tm = mask_poly([(48, 168), (52, 150), (66, 154), (82, 150), (90, 168), (84, 182), (56, 182)]); cv.fill(tm, S['turtle'], gTur)
    for yy in (158, 165, 172): ex.append(('s', [(54, yy), (70, yy + 2), (86, yy)], 1.2, S['turtleS']))
    head(True)
    face = [(46, 66), (64, 58), (84, 62), (94, 72), (95, 86), (93, 94, 1), (95, 104), (93, 116), (88, 126), (82, 134), (74, 139, 1),
            (66, 136), (56, 128), (48, 116), (44, 96)]
    fm = mask_poly(face); cv.fill(fm, S['skin'], gFace)
    cv.paint(mask_poly([(44, 80), (54, 82), (52, 100), (58, 116), (66, 128), (74, 139, 1), (66, 136), (56, 128), (48, 116), (44, 96)]), S['skinS'], fm)
    cv.paint(mask_poly([(46, 66), (64, 58), (94, 70), (95, 80), (80, 78), (62, 80), (48, 84)]), S['skinS'], fm)
    for hy in (106, 112): ex.append(('t', [(50, hy), (54, hy + 4)], 1.0, 0.7, S['skinD']))
    eye80(cv, fm, ex, 65, 100, 13.5, 9.5, True, blink, S, mood)
    eye80(cv, fm, ex, 87.5, 100, 7, 9, False, blink, S, mood)
    if not blink:  # long lashes at the outer corners
        ex.append(('t', [(72, 95.5), (76, 93)], 1.6, 0.8, INK)); ex.append(('t', [(91.5, 96), (94, 94)], 1.2, 0.6, INK))
    if mood:  # afraid: brows up and drawn together
        ex.append(('t', [(56, 86), (64, 83), (72, 85)], 2.2, 1.6, S['hairD'])); ex.append(('t', [(82, 85), (88, 83), (93, 85)], 2.0, 1.4, S['hairD']))
    else:
        ex.append(('t', [(55, 89), (64, 87), (72, 88)], 2.2, 1.4, S['hairD'])); ex.append(('t', [(82, 88), (88, 87), (93, 88)], 1.8, 1.2, S['hairD']))
    ex.append(('t', [(90.5, 109), (91.5, 112.5), (88.5, 114.5)], 1.2, 1.0, INK))
    if mouth:
        mm = mask_poly([(73, 124), (79, 123), (84, 124), (82, 129), (76, 129.5)]); cv.paint(mm, '#5a1a22', fm)
        ex.append(('t', [(72, 124.2), (78, 122.8), (85, 123.8)], 1.6, 1.2, INK))
    else:
        ex.append(('t', [(72, 125), (78, 124.4), (84, 125)] if not mood else [(72, 126), (78, 124.6), (84, 126)], 1.6, 1.2, INK))
    # bangs swept to the far side, long locks framing the face, strands inked in
    bangs = [(36, 56), (48, 36), (68, 26), (90, 30), (104, 44), (108, 62), (104, 88), (100, 74, 1), (96, 94, 1), (92, 72), (84, 86, 1), (78, 68), (70, 78, 1), (60, 66), (52, 76, 1), (50, 66), (46, 82),
             (44, 122), (40, 152), (36, 134, 1), (34, 104), (32, 76)]
    hm = mask_poly(bangs); cv.fill(hm, S['hair'], gHair)
    cv.paint(mask_poly([(46, 70), (52, 76, 1), (58, 68), (70, 78, 1), (76, 68), (84, 86, 1), (88, 72), (96, 94, 1), (98, 74), (100, 74, 1), (104, 72), (96, 62), (84, 60), (70, 62), (56, 60), (46, 66)]), S['hairS'], hm)
    cv.paint(mask_poly([(34, 104), (36, 134, 1), (40, 152), (42, 120), (40, 90), (34, 86)]), S['hairS'], hm)
    head(False)
    out = cv.inkit()
    head(True)
    for st in ([(60, 32), (56, 50), (52, 70)], [(78, 30), (78, 48), (76, 66)], [(96, 40), (100, 60), (100, 80)], [(38, 82), (40, 112), (38, 144)], [(28, 140), (20, 180), (14, 210)]):
        out[taper(st, 1.8, 0.6)] = hx(S['hairD'])
    out[mask_poly([(40, 64), (50, 60), (52, 65), (42, 69)], smooth=False)] = hx(S['clip'])
    # glasses: thin round frames
    for ring in ([(52, 93), (64, 89), (76, 92), (76, 105), (64, 109), (52, 106), (52, 93)], [(81, 92), (89, 90), (95, 92), (94, 105), (88, 108), (81, 105), (81, 92)]):
        out[mask_stroke(ring, 1.6)] = hx(S['glass'])
    out[mask_stroke([(52, 96), (44, 95)], 1.6, smooth=False)] = hx(S['glass'])
    out[mask_stroke([(76, 96), (81, 96)], 1.6, smooth=False)] = hx(S['glass'])
    apply(out, ex)
    out[mask_stroke([(56, 105), (60, 100)], 1.4, smooth=False)] = hx('#d8ecff')
    if mood:
        d = mask_poly([(98, 74), (101, 82), (98, 85), (95, 82)]); out[d] = hx('#9fd8ff'); dots(out, [(97, 81)], '#ffffff', 1)
    a = cv.a.copy(); head(False)
    return out, a

def render(kind):
    P.K, P.W, P.H = (0.5, 72, 132) if kind == 'chunky' else (1.0, 144, 264)
    res = {}
    for who, fn, flip in (('wren', wren, False), ('maro', maro, True)):
        for k in range(8):
            rgb, a = fn(mouth=bool(k & 1), blink=bool(k & 2), mood=bool(k & 4))
            im = np.dstack([rgb, (a * 255).astype(np.uint8)])
            if flip: im = im[:, ::-1]
            res[(who, k)] = Image.fromarray(np.ascontiguousarray(im), 'RGBA')
    return res

if __name__ == '__main__':
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
    if sys.argv[1] == '--install':
        kind = sys.argv[2]; out = os.path.join(root, 'art', 'pixel'); man_p = os.path.join(out, 'manifest.json'); man = json.load(open(man_p))
        for (who, k), im in render(kind).items():
            im.save(os.path.join(out, f'pf_{who}_{k}.png')); man[f'pf_{who}_{k}'] = {'w': 72, 'h': 132, 'px': 0, 'py': 0}
        json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True); print('installed', kind)
    else:
        out = sys.argv[1]; kinds = ['chunky', 'fine'] if len(sys.argv) < 3 or sys.argv[2] == 'both' else [sys.argv[2]]
        for kind in kinds:
            for (who, k), im in render(kind).items(): im.save(os.path.join(out, f'{kind}_{who}_{k}.png'))
        print('wrote', kinds, 'to', out)
