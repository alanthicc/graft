# GRAFT: Stage 2's own brood from Pat's Gemini pictures (Dec 7, one enemy look per stage). The prompts
# (https://claude.ai/artifact/Fo8PoGBKcga6wF3XGLB9ty) give each enemy the insect drone's look; this cuts each picture
# on the art rules the drone's way (fx/gemini_hatch.py): shared families only (grey/steel_blue chitin, smoke membrane,
# shell bone, flesh), Gemini's top-left light kept, one ink outline, at most 32 colours (rule 7, small enemy).
# Gemini drew these about 1.4x the template, at ~7.56 px a pixel; one art pixel here is 2 of its pixels (the drone's
# size), so the brood comes back a little bigger than today's.
#   python3 tools/art/fx/gemini_brood.py lamprey [out.png]     (8x preview sheet; export.py calls piece())
import os, sys
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import import_gen as IG
import gemini_hatch as GH
from onramps import FAM

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
GEN = os.path.join(ROOT, 'art', 'gen')
INK = GH.INK
GP = 7.56                    # Gemini's own pixel in these pictures

# Lamprey (Pat, Dec 7 9:41 AM: "fine except for the wings on the head. They look like bunny ears. We should trim them
# off and clean it up"). Boxes and polygons in Gemini pixels. The head keeps only its shell: the wings (and their
# bristles) are cut away outside it, and where they lay over the shell the plate is filled back in from the plate
# beside it in the same row.
SHELL_HEAD = [(212, 86), (492, 86), (528, 126), (548, 250), (560, 300), (562, 760), (138, 760), (140, 300),
              (152, 250), (172, 126)]
WING_L = [(25, 55), (85, 50), (305, 295), (300, 350), (225, 350), (25, 135)]
WING_R = [(700 - x, y) for x, y in WING_L]
PIECES = {
    'lam_head': dict(src='lamprey_gemini_v1.png', box=(0, 0, 690, 784), keep=SHELL_HEAD, wings=[WING_L, WING_R],
                     # Gemini's twelve eyes don't fit our grid at this size; six read as the same cluster
                     big=[(309, 454), (391, 454)], big3=[(252, 484), (448, 485)], mid=[(290, 398), (409, 398)],
                     face=(225, 350, 475, 515), mouth=(350, 632, 5.3)),
    'lam_seg': dict(src='lamprey_gemini_v1.png', box=(690, 0, 1357, 784)),
    # Broodline (Pat, Dec 7 12:19 PM). Gemini drew it at ~6 px a pixel. The head keeps Gemini's own pixel (k=1), about
    # today's head; the carriages, tail and leg take two of its pixels (k=2) so a carriage stays about one gap long
    # and the body still winds. Carriage and tail are turned end for end: their wings and stingers trail behind.
    'bl_head': dict(bristles=True, graft='bl_head', src='broodline_gemini_v1.png', box=(30, 30, 400, 580), gp=5.98, k=1.0, cap=47),
    'bl_seg': dict(bristles=True, graft='bl_seg', src='broodline_gemini_v1.png', box=(420, 30, 840, 570), gp=5.98, k=2.0, flip=True, cap=31),
    'bl_open': dict(bristles=True, graft='bl_open', src='broodline_gemini_v1.png', box=(845, 30, 1235, 570), gp=5.98, k=2.0, flip=True, cap=31),
    'bl_wreck': dict(bristles=True, graft='bl_wreck', src='broodline_gemini_v1.png', box=(845, 30, 1235, 570), gp=5.98, k=2.0, flip=True, cap=31),
    'bl_tail': dict(bristles=True, graft='bl_tail', src='broodline_gemini_v1.png', box=(1240, 30, 1555, 580), gp=5.98, k=2.0, flip=True, cap=31),
    'bl_leg': dict(bristles=True, graft='bl_leg', src='broodline_gemini_v1.png', box=(1560, 150, 1800, 450), gp=5.98, k=2.0, cap=31),
    # Broodline v2 (Pat, Dec 7 12:49 PM: his no-reference Gemini concept, "recolor it with the rest of the brood"; 12:50 PM
    # "seperate the tail from the open body part"). Gemini drew it at ~5.35 px a pixel and soft, so its grid is read only
    # roughly. The head keeps that pixel (k=1, about today's head); carriages, tail and leg take 1.35 of it so a carriage
    # stays about one gap long. Olive chitin and blue steel go to the brood's grey/steel chitin, the green circuit
    # glow to the brood's red, brass bolts to copper. The tail is cut off the open carriage at its neck and turned end
    # for end, so it trails behind the last carriage.
    'bl2_head': dict(v2=True, src='broodline_gemini_v2.png', box=(140, 10, 480, 345), gp=5.35, k=1.0, cap=47),
    'bl2_seg': dict(v2=True, src='broodline_gemini_v2.png', box=(505, 15, 900, 268), gp=5.35, k=1.35, cap=40),
    'bl2_open': dict(v2=True, src='broodline_gemini_v2.png', box=(500, 275, 912, 516), gp=5.35, k=1.35, cap=40,
                     cut=[[(630, 499), (760, 499), (760, 520), (630, 520)]]),
    'bl2_wreck': dict(v2=True, wreck=True, src='broodline_gemini_v2.png', box=(500, 275, 912, 516), gp=5.35, k=1.35, cap=40,
                      cut=[[(630, 499), (760, 499), (760, 520), (630, 520)]]),
    'bl2_tail': dict(v2=True, src='broodline_gemini_v2.png', box=(420, 499, 805, 745), gp=5.35, k=1.35, cap=40, flip=True,
                     cut=[[(420, 499), (628, 499), (628, 532), (420, 532)], [(768, 499), (805, 499), (805, 532), (768, 532)]]),
    'bl2_leg': dict(v2=True, src='broodline_gemini_v2.png', box=(928, 258, 1252, 528), gp=5.35, k=1.35, cap=31),
    # Broodline v3 (Pat, Dec 7 1:02 PM, "lets try this for now"): Gemini's redraw of the v2 pieces with the drone's
    # grafted pockets of bubble flesh, already in the brood's colours, one row at ~7 px a pixel. Each piece keeps its
    # v2 size. Gemini drew the wreck too, so it is cut as drawn.
    'bl3_head': dict(v2=True, src='broodline_gemini_v3.png', box=(10, 8, 456, 446), size=61, cap=47),
    'bl3_seg': dict(v2=True, src='broodline_gemini_v3.png', box=(460, 8, 832, 260), size=51, cap=40),
    'bl3_open': dict(v2=True, src='broodline_gemini_v3.png', box=(832, 8, 1229, 246), size=55, cap=40),
    'bl3_wreck': dict(v2=True, src='broodline_gemini_v3.png', box=(1229, 8, 1622, 246), size=55, cap=40),
    'bl3_tail': dict(v2=True, src='broodline_gemini_v3.png', box=(1622, 8, 1976, 260), size=50, cap=40),
    'bl3_leg': dict(v2=True, src='broodline_gemini_v3.png', box=(1976, 8, 2295, 274), size=43, cap=31),
    # Leech (Pat, Dec 7 12:27 PM), at ~10 px a pixel; k=2 brings it to about today's leech length
    'leech': dict(bristles=True, src='leech_gemini_v1.png', box=(0, 0, 928, 1130), gp=9.98, k=2.0, cap=31),
}
BIG4 = GH.BIG                                      # the drone's 4x4 eye
BIG3 = ['hl.', 'lmm', '.md']                       # 3x3 eye, glint top left, ink corners round it off
MID2 = ['hm', 'md']
SMALL1 = ['l']

def _byL(lab, fam, lift=1.0):
    fl = GH._lab(fam); return tuple(int(v) for v in fam[int(np.abs(fl[:, 0] - lab[0] * lift).argmin())])

def _mask(poly, shape):
    im = Image.new('L', (shape[1], shape[0]), 0); ImageDraw.Draw(im).polygon(poly, fill=1); return np.asarray(im, bool)

def piece(name, k=2.0):
    P = PIECES[name]; gp = P.get('gp', GP); k = P.get('k', k)
    if P.get('v2'): return piece_v2(P, gp * k)
    src = np.asarray(Image.open(os.path.join(GEN, P['src'])).convert('RGB')).astype(np.float32)
    x0b, y0b, x1b, y1b = P['box']
    r, g, b = src[..., 0], src[..., 1], src[..., 2]
    bg = (r - g > 90) & (b - g > 90) & (r > 150) & (b > 150)
    # the magenta-blended fringe round thin dark strokes (bristles, outline): dark is ink, light is background
    if P.get('bristles') or P.get('v2'):
        fr = ~bg & (r - g > 45) & (b - g > 45)
        src = src.copy(); src[fr & (r + b < 330)] = INK; bg |= fr & (r + b >= 330)
    inbox = np.zeros(bg.shape, bool); inbox[y0b:y1b, x0b:x1b] = True
    bg |= ~inbox
    for poly in P.get('cut', ()): bg |= _mask(poly, bg.shape)
    wing = np.zeros(bg.shape, bool)
    if 'keep' in P:
        bg |= ~_mask(P['keep'], bg.shape)
        for w in P['wings']: wing |= _mask(w, bg.shape)
    pitch = gp * k
    _, fx, fy = IG.grid(src[y0b:y1b, x0b:x1b], gp * 0.95, gp * 1.05); fx += x0b; fy += y0b
    ys, xs = np.where(~bg)
    i0 = int(np.floor((xs.min() - fx) / pitch)); i1 = int(np.ceil((xs.max() - fx) / pitch))
    j0 = int(np.floor((ys.min() - fy) / pitch)); j1 = int(np.ceil((ys.max() - fy) / pitch))
    w, h = i1 - i0, j1 - j0
    rgb = np.zeros((h, w, 3), np.float32); op = np.zeros((h, w), bool); wg = np.zeros((h, w), bool); hair = np.zeros((h, w), bool)
    dark = (src.sum(-1) < 150) & ~bg
    for j in range(h):
        for i in range(w):
            x0, y0 = fx + (i0 + i) * pitch, fy + (j0 + j) * pitch
            a, bb = int(y0 + pitch * 0.25), int(y0 + pitch * 0.75) + 1
            c, d = int(x0 + pitch * 0.25), int(x0 + pitch * 0.75) + 1
            m = ~bg[a:bb, c:d]
            if P.get('bristles') and m.size and m.mean() < 0.5 and dark[int(y0):int(y0 + pitch) + 1, int(x0):int(x0 + pitch) + 1].mean() > 0.18: hair[j, i] = True
            if m.size == 0 or m.mean() < 0.5: continue
            wg[j, i] = wing[a:bb, c:d][m].mean() > 0.3
            if P.get('v2'):                          # a soft picture finer than our grid: area mean, not a point sample
                A_, B_, C_, D_ = int(y0), int(y0 + pitch) + 1, int(x0), int(x0 + pitch) + 1
                mm = ~bg[A_:B_, C_:D_]; rgb[j, i] = src[A_:B_, C_:D_][mm].mean(0)
            else: rgb[j, i] = np.median(src[a:bb, c:d][m], 0)
            op[j, i] = True
    to_tex = lambda x, y: (int((y - fy) // pitch) - j0, int((x - fx) // pitch) - i0)
    lab = GH._lab(rgb.reshape(-1, 3)).reshape(h, w, 3)
    L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(A, B); hue = np.degrees(np.arctan2(B, A)) % 360
    ink = op & (L < 0.2) & (C < 0.045)
    ink |= op & (L < 0.27) & (hue > 240) & (hue < 345) & (C < 0.1)
    bone = op & (hue > 50) & (hue < 110) & (L > 0.55) & (C > 0.02)
    red = op & ~bone & (C > 0.06) & ((hue < 50) | (hue > 280))
    glint = op & (L > 0.8) & ~bone
    mem = op & ~red & ~bone & ~ink & (C > 0.025) & ((hue > 270) | (hue < 70))
    if 'keep' in P: wg |= mem & (np.arange(h)[:, None] < h * 0.5)   # wing scraps left on the shell go too
    out = np.zeros((h, w, 4), np.uint8)
    if P.get('v2'):                                  # the v2 Broodline's own classes (see PIECES)
        green = op & ~ink & (C > 0.06) & (hue > 115) & (hue < 180)
        bone = op & ~ink & (hue > 50) & (hue < 115) & (L > 0.72) & (C > 0.02)
        red = op & ~ink & ~bone & (C > 0.06) & ((hue < 40) | (hue > 280))
        cop = op & ~ink & ~bone & ~green & (C > 0.05) & (hue >= 40) & (hue < 88)
        glow_f = GH.FLESH[2:7] if P.get('wreck') else GH.FLESH[:12]
        for y, x in zip(*np.where(op & ~ink)):
            if green[y, x]: c = _byL(lab[y, x], glow_f, 1.15)
            elif bone[y, x]: c = GH._near(lab[y, x], GH.FLESH[2:8] if P.get('wreck') else GH.BONE)
            elif red[y, x]: c = GH._near(lab[y, x], GH.FLESH[2:7] if P.get('wreck') else GH.FLESH)
            elif cop[y, x]: c = GH._near(lab[y, x], CU)
            else: c = GH._near(lab[y, x], GH.CHITIN)
            out[y, x, :3] = c; out[y, x, 3] = 255
        wg[:] = False
    else:
      for y, x in zip(*np.where(op)):
        if ink[y, x]: continue
        fam = GH.BONE if bone[y, x] else GH.FLESH if red[y, x] or glint[y, x] else GH.MEMBRANE if mem[y, x] else GH.CHITIN
        out[y, x, :3] = GH._near(lab[y, x], fam); out[y, x, 3] = 255
    if wg.any():                                     # where the wings lay over the shell: the cheek plate below
        ch = set(map(tuple, GH.CHITIN))              # carries on up (column fill from below), then a seam of ink
        fill = np.zeros((h, w), bool)                # parts it from the top plate it now meets
        for x in range(w):
            for y in range(h - 1, -1, -1):
                if not (wg[y, x] and op[y, x]): continue
                yy = y + 1
                while yy < h and not (out[yy, x, 3] and tuple(out[yy, x, :3]) in ch): yy += 1
                if yy < h: out[y, x, :3] = out[yy, x, :3]; out[y, x, 3] = 255; fill[y, x] = True
        top = (out[..., 3] > 0) & ~fill
        for y, x in zip(*np.where(fill)):
            if (y > 0 and top[y - 1, x] and not np.array_equal(out[y - 1, x, :3], INK)) or \
               any(0 <= x + dx < w and top[y, x + dx] and not np.array_equal(out[y, x + dx, :3], INK) and abs(x + dx - w / 2) < abs(x - w / 2) for dx in (-1, 1)):
                out[y, x, :3] = INK
    _stamp(out, P, to_tex, pitch)
    if P.get('flip'): out = out[::-1].copy(); hair = hair[::-1]
    pad = 1; q = np.zeros((h + 2 * pad, w + 2 * pad, 4), np.uint8); q[pad:-pad, pad:-pad] = out
    if 'graft' in P: GRAFTS[P['graft']](q)
    q = IG._reoutline(IG._cv(q)).px
    hm = np.zeros(q.shape[:2], bool); hm[pad:-pad, pad:-pad] = hair; hm &= q[..., 3] == 0   # Gemini's bristles: 1-px ink spikes
    keep = np.zeros_like(hm)                          # only spikes that grow out of the body (no loose dots)
    for _ in range(3):
        sol = (q[..., 3] > 0) | keep; nb = np.zeros_like(sol)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)): nb |= np.roll(np.roll(sol, dy, 0), dx, 1)
        keep |= hm & nb
    q[keep, :3] = INK; q[keep, 3] = 255
    GH._cap(q, P.get('cap', GH.CAP - 1))
    return q

_V2 = {}
def _v2_src(path):
    """the v2 picture with its magenta fringe settled (dark fringe is ink, light is background), and the chitin's
    lightness range over the whole sheet, so every piece is stretched onto the brood's ramp the same way"""
    if path in _V2: return _V2[path]
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (r - g > 90) & (b - g > 90) & (r > 150) & (b > 150)
    fr = ~bg & (r - g > 40) & (b - g > 40)
    a = a.copy(); a[fr & (r + b < 330)] = INK; bg |= fr & (r + b >= 330)
    lab = GH._lab(a[~bg][::7]); C = np.hypot(lab[:, 1], lab[:, 2])
    L = lab[(C < 0.06) & (lab[:, 0] > 0.2), 0]
    _V2[path] = (a, bg, float(np.percentile(L, 3)), float(np.percentile(L, 98))); return _V2[path]

def piece_v2(P, pitch):
    """Pat's v2 Broodline: Gemini drew it finer than our grid (about 2.7 px a pixel) and soft, so the piece is
    downsized as a picture (Lanczos keeps its edges), then each art pixel takes the brood's colour for what it shows,
    its chitin lightness stretched over the brood ramp so the plates keep Gemini's light"""
    a, bg0, lo, hi = _v2_src(os.path.join(GEN, P['src']))
    x0, y0, x1, y1 = P['box']; bg = bg0[y0:y1, x0:x1].copy()
    for poly in P.get('cut', ()): bg |= _mask([(x - x0, y - y0) for x, y in poly], bg.shape)
    ys, xs = np.where(~bg); bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    crop = a[y0:y1, x0:x1][by0:by1, bx0:bx1].copy(); cbg = bg[by0:by1, bx0:bx1]; crop[cbg] = INK
    if 'size' in P: pitch = crop.shape[1] / P['size']
    W, H = max(1, round(crop.shape[1] / pitch)), max(1, round(crop.shape[0] / pitch))
    sm = np.asarray(Image.fromarray(crop.clip(0, 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)).astype(np.float32)
    al = np.asarray(Image.fromarray((~cbg * 255).astype(np.uint8)).resize((W, H), Image.BOX)) > 127
    lab = GH._lab(sm.reshape(-1, 3)).reshape(H, W, 3)
    wreck = P.get('wreck'); fam = GH.CHITIN; fl = GH._lab(fam); grey = list(range(14)); blue = list(range(14, len(fam)))
    Lmin, Lmax = fl[:, 0].min(), fl[:, 0].max()
    def byL(Lt, idx, f=fam, flab=fl): return tuple(f[min(idx, key=lambda i: abs(flab[i, 0] - Lt))])
    glowf = GH.FLESH[2:7] if wreck else GH.FLESH[:12]; gl = GH._lab(glowf)
    bone = GH.FLESH[2:8] if wreck else GH.BONE; bl = GH._lab(bone); cl = GH._lab(CU)
    out = np.zeros((H, W, 4), np.uint8)
    for y in range(H):
        for x in range(W):
            if not al[y, x]: continue
            l = lab[y, x]; C = np.hypot(l[1], l[2]); hue = np.degrees(np.arctan2(l[2], l[1])) % 360
            t = min(1.0, max(0.0, (l[0] - lo) / (hi - lo))); Lt = Lmin + t * (Lmax - Lmin)
            if 'size' in P: Lt = l[0]                                             # v3 is already on the brood ramp
            if wreck: Lt = Lmin + (Lt - Lmin) * 0.8
            if l[0] < 0.2 and C < 0.05: c = INK
            elif C > 0.06 and 115 < hue < 180:                                    # Gemini's green circuit glow
                c = tuple(glowf[int(np.abs(gl[:, 0] - min(l[0] * 1.15, gl[:, 0].max())).argmin())])
            elif 50 < hue < 115 and l[0] > 0.72 and C > 0.02:                     # the bone stinger
                c = tuple(bone[int(np.abs(bl[:, 0] - l[0]).argmin())])
            elif C > (0.05 if 'size' in P else 0.08) and (hue < 40 or hue > 290):   # red eyes, flesh
                c = GH._near(l, GH.FLESH[2:7] if wreck else GH.FLESH)
            elif C > 0.05 and 40 <= hue < 88:                                     # brass bolts: copper
                c = tuple(CU[int(np.abs(cl[:, 0] - l[0]).argmin())])
            elif 200 < hue < 290 and C > (0.034 if 'size' in P else 0.015): c = byL(Lt, blue)   # grafted steel
            else: c = byL(Lt, grey)                                                # chitin
            out[y, x, :3] = c; out[y, x, 3] = 255
    if 'size' in P:                                   # Gemini's own outline: peel it, ours goes back on below
        for _ in range(1):
            o = out[..., 3] > 0; edge = np.zeros_like(o)
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                sh = np.zeros_like(o); sh[max(dy, 0):o.shape[0] + min(dy, 0), max(dx, 0):o.shape[1] + min(dx, 0)] = \
                    o[max(-dy, 0):o.shape[0] + min(-dy, 0), max(-dx, 0):o.shape[1] + min(-dx, 0)]
                edge |= o & ~sh
            dk = edge & (out[..., :3].astype(int).sum(-1) < 120); out[dk] = 0
    if P.get('flip'): out = out[::-1].copy()
    q = np.zeros((H + 2, W + 2, 4), np.uint8); q[1:-1, 1:-1] = out
    q = IG._reoutline(IG._cv(q)).px
    GH._cap(q, P.get('cap', GH.CAP - 1))
    return q

def pivot(name, end='bottom'):
    """where a v2 part joins the body, in art px from its top left: the middle of its bottom rows (the tail's neck)
    or of its left columns (the leg's hip ball)"""
    a = piece(name)[..., 3] > 0; ys, xs = np.where(a)
    if end == 'bottom': m = ys >= ys.max() - 3; return float(xs[m].mean()), float(ys.max() - 1)
    m = xs <= xs.min() + 4; return float(xs.min() + 3), float(ys[m].mean())

def glow_v2(px):
    """the opened carriage's circuit glows, all of it: the hot red steps"""
    rgb = px[..., :3]; hot = np.zeros(px.shape[:2], bool)
    for c in GH.FLESH[8:12]: hot |= np.all(rgb == c, -1)
    hot &= px[..., 3] > 0; g = np.zeros_like(px); g[hot] = px[hot]; return g, hot.any()

def _stamp(out, P, to_tex, pitch):
    h, w = out.shape[:2]; ec = dict(GH.EYE, h=GH.EYE['hl'])
    if 'face' in P:                                   # Gemini's eyes come off the face plate before ours go on
        fl = set(map(tuple, GH.FLESH)) | {tuple(GH.EYE[k]) for k in GH.EYE}; (r0, c0), (r1, c1) = to_tex(*P['face'][:2]), to_tex(*P['face'][2:])
        for _ in range(6):
            for y in range(max(r0, 0), min(r1 + 1, h)):
                for x in range(max(c0, 0), min(c1 + 1, w)):
                    if not (out[y, x, 3] and (tuple(out[y, x, :3]) in fl or GH._lab(out[y, x, :3])[0, 0] > 0.8)): continue
                    nb = [tuple(out[y + dy, x + dx, :3]) for dy in (-1, 0, 1) for dx in (-1, 0, 1)
                          if (dy or dx) and 0 <= y + dy < h and 0 <= x + dx < w and out[y + dy, x + dx, 3]]
                    nb = [c for c in nb if c not in fl and c != INK]
                    if nb: out[y, x, :3] = max(set(nb), key=nb.count)
    def stamp(cx, cy, pat, ring):
        n = len(pat); r, c = to_tex(cx - (n - 1) * pitch / 2, cy - (n - 1) * pitch / 2)
        if ring:
            for dy in range(-1, n + 1):
                for dx in range(-1, n + 1):
                    if (dy in (-1, n)) != (dx in (-1, n)) and 0 <= r + dy < h and 0 <= c + dx < w and out[r + dy, c + dx, 3]:
                        out[r + dy, c + dx, :3] = INK
        for dy, row in enumerate(pat):
            for dx, kk in enumerate(row):
                if 0 <= r + dy < h and 0 <= c + dx < w:
                    out[r + dy, c + dx, :3] = INK if kk == '.' else ec[kk]; out[r + dy, c + dx, 3] = 255
    for cx, cy in P.get('small', []): stamp(cx, cy, SMALL1, False)
    for cx, cy in P.get('mid', []): stamp(cx, cy, MID2, False)
    if 'mouth' in P:                                  # the sucker's ring of hooked bone teeth, one tooth every ~3 px
        mx, my, rt = P['mouth']; r0, c0 = to_tex(mx, my); r0 += 0.5; c0 += 0.5
        for y in range(h):
            for x in range(w):
                d = np.hypot(y + 0.5 - r0, x + 0.5 - c0)
                if abs(d - rt) < 0.75 and out[y, x, 3]:
                    ang = np.degrees(np.arctan2(y + 0.5 - r0, x + 0.5 - c0)) % 30
                    if ang < 16: out[y, x, :3] = GH.BONE[10] if (y + 0.5 - r0) + (x + 0.5 - c0) < 0 else GH.BONE[6]
    for cx, cy in P.get('big3', []): stamp(cx, cy, BIG3, True)
    for cx, cy in P.get('big', []): stamp(cx, cy, BIG4, True)

# ---- grafted fleet steel (Pat, Dec 7 12:26 PM: "stage 1 is more machine than creature. And then stage 2 is more
# creature than machine. But there are still deliberate and obvious elements of both"). The brood wears plates torn
# off the taken fleet: Stage 1's pale steel with copper trim, riveted onto her dark chitin, ink seams round them.
# Coordinates are art pixels on the padded sprite (gridview); light from the top left.
SB = [tuple(c) for c in FAM['steel_blue']]
CU = [tuple(c) for c in FAM['amber'][4:11] if tuple(c) not in ((255, 200, 101), (242, 154, 42))]

def _poly(poly, shape):
    im = Image.new('L', (shape[1], shape[0]), 0); ImageDraw.Draw(im).polygon(poly, fill=1, outline=1); return np.asarray(im, bool)

def plate(px, m, rivets=(), seams=(), trim=()):
    h, w = m.shape; out = lambda y, x: not (0 <= y < h and 0 <= x < w and m[y, x])
    ys, xs = np.where(m); y0, y1 = ys.min(), ys.max()
    for y, x in zip(ys, xs):
        f = (y - y0) / max(1, y1 - y0)
        c = SB[7] if f < 0.34 else SB[6] if f < 0.7 else SB[5]     # Stage 1's plate steps, a shade down in her shadow
        if out(y - 1, x) or out(y, x - 1): c = SB[9]
        if out(y + 1, x) or out(y, x + 1): c = SB[3]
        px[y, x, :3] = c; px[y, x, 3] = 255
    ring = np.zeros_like(m)                            # an ink seam where the plate meets her chitin
    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)): ring |= np.roll(np.roll(m, dy, 0), dx, 1)
    ring &= ~m & (px[..., 3] > 0); px[ring, :3] = INK
    for y, x in seams:
        if m[y, x]: px[y, x, :3] = INK
        if m[y, x] and y + 1 < h and m[y + 1, x] and (y + 1, x) not in seams: px[y + 1, x, :3] = SB[10]
    for y, x in trim:
        if m[y, x]: px[y, x, :3] = CU[3] if x < w / 2 else CU[1]
    for x, y in rivets:
        px[y, x, :3] = SB[10]
        if m[y + 1, x + 1]: px[y + 1, x + 1, :3] = SB[3]

def _mir(poly, W): return [(W - x, y) for x, y in poly]

def g_head(px):
    W = 57; crown = [(21, 6), (36, 6), (38, 8), (38, 16), (36, 18), (21, 18), (19, 16), (19, 8)]
    plate(px, _poly(crown, px.shape[:2]), rivets=[(21, 8), (34, 8), (21, 15), (34, 15)],
          seams=[(y, 28) for y in range(7, 17)], trim=[(17, x) for x in range(21, 37)])
    cap = [(14, 50), (17, 50), (18, 51), (18, 54), (17, 55), (14, 55), (13, 54), (13, 51)]
    for poly in (cap, _mir(cap, W)):
        xs = [x for x, _ in poly]; plate(px, _poly(poly, px.shape[:2]), rivets=[((min(xs) + max(xs)) // 2, 52)])

def g_seg(px):                                         # one riveted fleet plate bolted on her back, between the wings
    plate(px, _poly([(13, 15), (20, 15), (21, 17), (21, 26), (19, 28), (14, 28), (12, 26), (12, 17)], px.shape[:2]),
          rivets=[(13, 17), (19, 17), (13, 25), (19, 25)], trim=[(27, x) for x in range(14, 20)])

def g_open(px):                                        # the spine plate split in two: a rail down each side of the pod
    for poly in ([(8, 14), (10, 14), (10, 28), (8, 28)], [(21, 14), (23, 14), (23, 28), (21, 28)]):
        x = poly[0][0] + 1; plate(px, _poly(poly, px.shape[:2]), rivets=[(x - 1, 17), (x - 1, 24)])

def g_wreck(px):                                       # a carriage shot out: the rails stay, the pod is dead and dark
    g_open(px)
    rgb = px[..., :3]; a = px[..., 3] > 0
    bone = np.zeros(a.shape, bool)
    for c in GH.BONE: bone |= np.all(rgb == c, -1)
    fl = [tuple(c) for c in GH.FLESH]; lab = GH._lab(np.array(fl, float))[:, 0]
    for y, x in zip(*np.where(a)):
        c = tuple(rgb[y, x])
        if bone[y, x]: px[y, x, :3] = GH.FLESH[2]
        elif c in fl: i = fl.index(c); px[y, x, :3] = GH.FLESH[max(1, i - 5)]

def g_tail(px):
    plate(px, _poly([(8, 14), (17, 14), (17, 18), (8, 18)], px.shape[:2]), rivets=[(10, 15), (15, 15)],
          trim=[(18, x) for x in range(9, 17)])

def g_leg(px):
    plate(px, _poly([(12, 3), (14, 3), (15, 4), (15, 6), (14, 7), (12, 7), (11, 6), (11, 4)], px.shape[:2]), rivets=[(12, 4)])

def g_leech(px):                                       # a clamp ring of fleet steel round the sucker
    h, w = px.shape[:2]; cy, cx = 44.0, 13.5
    yy, xx = np.mgrid[0:h, 0:w]; d = np.hypot(yy + 0.5 - cy, xx + 0.5 - cx); ang = np.degrees(np.arctan2(yy + 0.5 - cy, xx + 0.5 - cx))
    m = (d >= 5.3) & (d < 7.0)
    riv = [(int(cx - 0.5 + 6.1 * np.cos(a)), int(cy - 0.5 + 6.1 * np.sin(a))) for a in np.radians(np.arange(22.5, 360, 45))]
    plate(px, m, rivets=[r for r in riv if m[r[1], r[0]] and r[1] + 1 < h and r[0] + 1 < w])
    teeth = (np.abs(d - 4.3) < 0.7) & (px[..., 3] > 0) & ((ang % 36) < 16)    # hooked bone teeth inside the ring
    px[teeth, :3] = np.where(((yy + 0.5 - cy) + (xx + 0.5 - cx) < 0)[teeth][:, None], GH.BONE[10], GH.BONE[6])
    # the eye cluster on the crown, redrawn on the grid (Gemini's six eyes run together at this size)
    box = (slice(2, 10), slice(7, 20)); sub = px[box]; a = sub[..., 3] > 0
    fl = np.isin(sub[..., :3].reshape(-1, 3).view([('', np.uint8)] * 3).ravel(),
                 np.array([tuple(c) for c in GH.FLESH] + [tuple(GH.EYE[k]) for k in GH.EYE], dtype=[('', np.uint8)] * 3)).reshape(a.shape)
    lit = sub[..., :3].astype(int).sum(-1) > 600
    ch = [tuple(c) for c in sub[a & ~fl & ~lit & (sub[..., :3].astype(int).sum(-1) > 90)][:, :3]]
    base = max(set(ch), key=ch.count) if ch else GH.CHITIN[6]
    sub[a & (fl | lit), :3] = base
    ec = dict(GH.EYE, h=GH.EYE['hl'])
    for (r, c, pat, ring) in ((4, 10, BIG3, True), (4, 15, MID2, False), (7, 13, SMALL1, False), (7, 17, SMALL1, False)):
        n = len(pat)
        if ring:
            for dy in range(-1, n + 1):
                for dx in range(-1, n + 1):
                    if (dy in (-1, n)) != (dx in (-1, n)) and px[r + dy, c + dx, 3]: px[r + dy, c + dx, :3] = INK
        for dy, row in enumerate(pat):
            for dx, kk in enumerate(row): px[r + dy, c + dx, :3] = INK if kk == '.' else ec[kk]; px[r + dy, c + dx, 3] = 255

GRAFTS = dict(bl_wreck=g_wreck, bl_head=g_head, bl_seg=g_seg, bl_open=g_open, bl_tail=g_tail, bl_leg=g_leg, leech=g_leech)

def sheet(names, out, K=8):
    ims = [piece(n) for n in names]
    W = sum(p.shape[1] for p in ims) * K + 20 * (len(ims) + 1); H = max(p.shape[0] for p in ims) * K + 40
    sh = Image.new('RGBA', (W, H), (40, 44, 52, 255)); x = 20
    for p in ims:
        im = Image.fromarray(p, 'RGBA').resize((p.shape[1] * K, p.shape[0] * K), Image.NEAREST); sh.alpha_composite(im, (x, 20)); x += im.width + 20
        a = p[..., 3] > 0; print(p.shape[1], p.shape[0], 'colours', len(np.unique(p[a][:, :3], axis=0)))
    sh.save(out)

if __name__ == '__main__':
    n = sys.argv[1] if len(sys.argv) > 1 else 'lamprey'
    sheet([k for k in PIECES if k.startswith(n[:3])], sys.argv[2] if len(sys.argv) > 2 else '/tmp/brood.png')
