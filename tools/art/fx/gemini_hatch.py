# GRAFT: Stage 2's hatchlings (Dec 7, one enemy look per stage). Stage 2 is the Matriarch's nest, so the Stage 1 jets
# it borrows come in as her newly hatched brood: her dark chitin over the plates, the egg still on the back, her eye
# cluster, bone fangs. Pat's Gemini pictures (art/gen/*_hatch_gemini_v*.png) are cut on the art rules: one texel per
# Gemini block, every colour on the shared families (grey/steel_blue chitin, shell bone, flesh), Gemini's own
# top-left light kept, one clean ink outline, at most 32 colours (rule 7, small enemy).
#   python3 tools/art/fx/gemini_hatch.py drone [out.png]     (8x preview; export.py calls cut())
import os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import import_gen as IG
from onramps import FAM, oklab

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
GEN = os.path.join(ROOT, 'art', 'gen')
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
CHITIN = FAM['grey'][1:15] + FAM['steel_blue'][:8]                               # her gunmetal plate, cool shadows
BONE = FAM['shell']
MEMBRANE = FAM['smoke']                                                          # insect wings: smoky violet-grey
FLESH = [c for c in FAM['flesh'] if c not in (hx('#ff5a6e'), hx('#ffb0b8'))]   # the two pinkest stay off: bullet pink (rule 6)
CAP = 32
# Gemini draws at twice our grid (its true pixel is ~7.5 px, our art pixel one 15 px block at today's drone size), so
# the eye cluster's round eyes and highlights don't survive the cut. They are put back by hand on the grid, the
# Matriarch's way: 4x4 big eyes and 2x2 small ones, light from the top left, an ink socket round each. Per jet:
# picture, block size range, face plate box and eye centres (Gemini pixels), and big/small eyes.
JETS = {'drone': dict(src='drone_hatch_gemini_v3.png', pitch=(12, 18), membrane=True, bristles=True,
                      face=(355, 550, 545, 705), big=[(404, 671), (494, 673)],
                      small=[(419, 570), (478, 570), (381, 608), (428, 614), (472, 615), (516, 608)]),
        # the first hatchling, with the eggshell on its back (Pat, Dec 7: "Egg shells look odd"); kept for the record
        'drone_egg': dict(src='drone_hatch_gemini_v2.png', pitch=(12, 18), face=(340, 545, 575, 715),
                      big=[(401, 685), (498, 684)],
                      small=[(387, 571), (519, 573), (421, 606), (483, 604), (408, 650), (507, 650)],
                      fangs=[(399, 735), (496, 742)])}
H = lambda s: hx(s)
EYE = dict(hl=H('#d4949a'), l=H('#c7414f'), m=H('#b3243a'), d=H('#7d1b2b'), dd=H('#4a101a'))
INK = (12, 14, 18)
BIG = ['.ll.', 'lhmm', 'mmmd', '.dd.']            # . = ink corner (rounds the eye); h = highlight
SMALL = ['lm', 'md']
FANG = ['ab', 'ab', '.b']                         # left fang, curling in; the right one is its mirror (a/b bone light/mid)

def _lab(c): return oklab(np.array(c, float).reshape(-1, 3))

def _near(lab, fam, lw=1.6):
    fl = _lab(fam); d = ((fl - lab) * [lw, 1, 1]) ** 2
    return tuple(int(v) for v in fam[int(d.sum(1).argmin())])

def cells(path, lo, hi):
    src = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = src[..., 0], src[..., 1], src[..., 2]
    bg = (r - g > 90) & (b - g > 90) & (r > 150) & (b > 150)
    pitch, fx, fy = IG.grid(src, lo, hi)
    ys, xs = np.where(~bg)
    i0 = int(np.floor((xs.min() - fx) / pitch)); i1 = int(np.ceil((xs.max() - fx) / pitch))
    j0 = int(np.floor((ys.min() - fy) / pitch)); j1 = int(np.ceil((ys.max() - fy) / pitch))
    w, h = i1 - i0, j1 - j0
    rgb = np.zeros((h, w, 3), np.float32); op = np.zeros((h, w), bool); hair = np.zeros((h, w), bool)
    dark = ~bg & (src.max(-1) < 70)
    for j in range(h):
        for i in range(w):
            x0, y0 = fx + (i0 + i) * pitch, fy + (j0 + j) * pitch
            a, bb = int(y0 + pitch * 0.25), int(y0 + pitch * 0.75) + 1
            c, d = int(x0 + pitch * 0.25), int(x0 + pitch * 0.75) + 1
            a, c = max(a, 0), max(c, 0)
            m = ~bg[a:bb, c:d]
            ya, yb, xa, xb = max(int(y0), 0), int(y0 + pitch), max(int(x0), 0), int(x0 + pitch)
            if dark[ya:yb, xa:xb].size and dark[ya:yb, xa:xb].mean() > 0.18: hair[j, i] = True   # a thin black spike
            if m.size == 0 or m.mean() < 0.5: continue
            rgb[j, i] = np.median(src[a:bb, c:d][m], 0); op[j, i] = True
    to_tex = lambda x, y: (int((y - fy) // pitch) - j0, int((x - fx) // pitch) - i0)   # a Gemini pixel to (row, col)
    cells.hair = hair
    return rgb, op, pitch, to_tex

def cut(jet='drone'):
    J = JETS[jet]
    rgb, op, _, to_tex = cells(os.path.join(GEN, J['src']), *J['pitch'])
    h, w = op.shape
    lab = _lab(rgb.reshape(-1, 3)).reshape(h, w, 3)
    L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(A, B); hue = np.degrees(np.arctan2(B, A)) % 360
    ink = op & (L < 0.2) & (C < (0.045 if J.get('bristles') else 0.04))
    if J.get('bristles'): ink |= op & (L < 0.27) & (hue > 240) & (hue < 345) & (C < 0.1)      # the hairs' dark violet-black
    bone = op & (hue > 50) & (hue < 110) & (L > 0.55) & (C > 0.02)
    red = op & ~bone & (C > (0.06 if J.get('membrane') else 0.05)) & ((hue < 50) | (hue > (280 if J.get('membrane') else 300)))
    glint = op & (L > 0.8) & ~bone                                       # the eyes' and the wet flesh's white glints
    # the insect wings: the violet-grey (and brownish) low-chroma steps, off the blue-grey plate
    mem = op & ~red & ~bone & ~ink & (C > 0.025) & ((hue > 270) | (hue < 70)) if J.get('membrane') else np.zeros_like(op)
    out = np.zeros((h, w, 4), np.uint8)
    for y, x in zip(*np.where(op)):
        if ink[y, x]: continue
        fam = BONE if bone[y, x] else FLESH if red[y, x] or glint[y, x] else MEMBRANE if mem[y, x] else CHITIN
        out[y, x, :3] = _near(lab[y, x], fam); out[y, x, 3] = 255
    fl = set(map(tuple, FLESH)); ch = set(map(tuple, CHITIN))
    for y, x in zip(*np.where(out[..., 3] > 0)):                 # a lone flesh speck in the plate reads as noise
        if tuple(out[y, x, :3]) not in fl: continue
        nb = [tuple(out[y + dy, x + dx, :3]) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))
              if 0 <= y + dy < h and 0 <= x + dx < w and out[y + dy, x + dx, 3]]
        if not any(c in fl for c in nb):
            st = [c for c in nb if c in ch]
            if st: out[y, x, :3] = max(set(st), key=st.count)
    if 'big' in J: _eyes(out, J, to_tex, fl)
    _cap(out)
    pad = 1; q = np.zeros((h + 2 * pad, w + 2 * pad, 4), np.uint8); q[pad:-pad, pad:-pad] = out
    px = IG._reoutline(IG._cv(q)).px
    if J.get('bristles'):                                         # Gemini's hairs are 1-texel ink spikes past the outline:
        hair = np.zeros(px.shape[:2], bool); hair[pad:-pad, pad:-pad] = ink | cells.hair   # put them back where the outline left air
        hair &= px[..., 3] == 0
        px[hair, :3] = INK; px[hair, 3] = 255
    return px

def _eyes(out, J, to_tex, flesh):
    h, w = out.shape[:2]
    x0, y0, x1, y1 = J['face']; (r0, c0), (r1, c1) = to_tex(x0, y0), to_tex(x1, y1)
    face = out[r0:r1 + 1, c0:c1 + 1]
    plate = [tuple(p[:3]) for p in face.reshape(-1, 4) if p[3] and tuple(p[:3]) not in flesh and tuple(p[:3]) != INK]
    for _ in range(3):                                          # the cut's red smudges come off the plate,
        for y in range(face.shape[0]):                          # taking the plate step beside them
            for x in range(face.shape[1]):
                if not (face[y, x, 3] and tuple(face[y, x, :3]) in flesh): continue
                nb = [tuple(face[y + dy, x + dx, :3]) for dy, dx in ((0, -1), (-1, 0), (0, 1), (1, 0))
                      if 0 <= y + dy < face.shape[0] and 0 <= x + dx < face.shape[1] and face[y + dy, x + dx, 3]]
                nb = [c for c in nb if c not in flesh and c != INK]
                if nb: face[y, x, :3] = max(set(nb), key=nb.count)
    def put(r, c, col):
        if 0 <= r < h and 0 <= c < w: out[r, c, :3] = col; out[r, c, 3] = 255
    def stamp(cx, cy, pat, socket, cols):
        n = len(pat); r, c = to_tex(cx - (n - 1) * 7.5, cy - (n - 1) * 7.5)
        for dy, dx in socket(n):
            if 0 <= r + dy < h and 0 <= c + dx < w and out[r + dy, c + dx, 3]: out[r + dy, c + dx, :3] = INK
        for dy, row in enumerate(pat):
            for dx, k in enumerate(row):
                if k != ' ': put(r + dy, c + dx, INK if k == '.' else cols[k])
    ring = lambda n: [(y, x) for y in range(-1, n + 1) for x in range(-1, n + 1)
                      if (y in (-1, n)) != (x in (-1, n))]       # all round, corners left as plate
    shade = lambda n: [(n, x) for x in range(n + 1)] + [(y, n) for y in range(n)]   # under and right only
    ec = dict(EYE, h=EYE['hl'])
    for cx, cy in J['small']: stamp(cx, cy, SMALL, shade, ec)
    for cx, cy in J['big']: stamp(cx, cy, BIG, ring, ec)
    bc = dict(a=BONE[10], b=BONE[6])
    for i, (cx, cy) in enumerate(J.get('fangs', [])):
        pat = FANG if i == 0 else [row[::-1] for row in FANG]
        stamp(cx, cy, [row.replace('.', ' ') for row in pat], lambda n: [], bc | {' ': None})

def _cap(px, cap=CAP - 1):
    """rule 7: the rarest colours fold into their nearest kept neighbour until within budget (ink is the +1)"""
    a = px[..., 3] > 0
    while True:
        u, n = np.unique(px[a][:, :3], axis=0, return_counts=True)
        if len(u) <= cap: return
        k = n.argmin(); lu = _lab(u)
        d = ((lu - lu[k]) ** 2).sum(1); d[k] = 9
        m = a & np.all(px[..., :3] == u[k], -1); px[m, :3] = u[d.argmin()]

def glow(px):
    """the eye cluster glows: the brightest red steps where they sit inside an ink ring (the eyes), not the open flesh"""
    rgb = px[..., :3]; a = px[..., 3] > 0
    hot = np.zeros(a.shape, bool)
    for c in FLESH[9:]: hot |= np.all(rgb == c, -1)
    hot &= a
    ink = np.all(rgb == (12, 14, 18), -1) & a
    near_ink = np.zeros_like(ink)
    for dy in range(-2, 3):
        for dx in range(-2, 3): near_ink |= np.roll(np.roll(ink, dy, 0), dx, 1)
    hot &= near_ink
    g = np.zeros_like(px); g[hot] = px[hot]; return g, hot.any()

if __name__ == '__main__':
    jet = sys.argv[1] if len(sys.argv) > 1 else 'drone'
    p = cut(jet); a = p[..., 3] > 0
    print(jet, 'size', p.shape[1], p.shape[0], 'colours', len(np.unique(p[a][:, :3], axis=0)))
    Image.fromarray(p, 'RGBA').resize((p.shape[1] * 8, p.shape[0] * 8), Image.NEAREST).save(sys.argv[2] if len(sys.argv) > 2 else '/tmp/hatch.png')
