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
}
BIG4 = GH.BIG                                      # the drone's 4x4 eye
BIG3 = ['hl.', 'lmm', '.md']                       # 3x3 eye, glint top left, ink corners round it off
MID2 = ['hm', 'md']
SMALL1 = ['l']

def _mask(poly, shape):
    im = Image.new('L', (shape[1], shape[0]), 0); ImageDraw.Draw(im).polygon(poly, fill=1); return np.asarray(im, bool)

def piece(name, k=2.0):
    P = PIECES[name]
    src = np.asarray(Image.open(os.path.join(GEN, P['src'])).convert('RGB')).astype(np.float32)
    x0b, y0b, x1b, y1b = P['box']
    r, g, b = src[..., 0], src[..., 1], src[..., 2]
    bg = (r - g > 90) & (b - g > 90) & (r > 150) & (b > 150)
    inbox = np.zeros(bg.shape, bool); inbox[y0b:y1b, x0b:x1b] = True
    bg |= ~inbox
    wing = np.zeros(bg.shape, bool)
    if 'keep' in P:
        bg |= ~_mask(P['keep'], bg.shape)
        for w in P['wings']: wing |= _mask(w, bg.shape)
    pitch = GP * k
    _, fx, fy = IG.grid(src[y0b:y1b, x0b:x1b], 7, 8.2); fx += x0b; fy += y0b
    ys, xs = np.where(~bg)
    i0 = int(np.floor((xs.min() - fx) / pitch)); i1 = int(np.ceil((xs.max() - fx) / pitch))
    j0 = int(np.floor((ys.min() - fy) / pitch)); j1 = int(np.ceil((ys.max() - fy) / pitch))
    w, h = i1 - i0, j1 - j0
    rgb = np.zeros((h, w, 3), np.float32); op = np.zeros((h, w), bool); wg = np.zeros((h, w), bool)
    for j in range(h):
        for i in range(w):
            x0, y0 = fx + (i0 + i) * pitch, fy + (j0 + j) * pitch
            a, bb = int(y0 + pitch * 0.25), int(y0 + pitch * 0.75) + 1
            c, d = int(x0 + pitch * 0.25), int(x0 + pitch * 0.75) + 1
            m = ~bg[a:bb, c:d]
            if m.size == 0 or m.mean() < 0.5: continue
            wg[j, i] = wing[a:bb, c:d][m].mean() > 0.3
            rgb[j, i] = np.median(src[a:bb, c:d][m], 0); op[j, i] = True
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
    GH._cap(out)
    pad = 1; q = np.zeros((h + 2 * pad, w + 2 * pad, 4), np.uint8); q[pad:-pad, pad:-pad] = out
    return IG._reoutline(IG._cv(q)).px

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
