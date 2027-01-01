#!/usr/bin/env python3
"""The Spear, all three looks Pat approved on Dec 31 (docs/high-orbit-art-lock/spear-approved.png on
chatgpt/high-orbit-art-lock, 03798f13): MILITARY (m), A (a, stretched jaw) and B (b, twisted spine). HO-S01, Claude, Jan 1.
Each ship is cut from the sheet as painted (no repaint), brought to game size once, and its turning frames are the same
paint on solid parts (engines, shoulders, arms, barrels, the long gun) rolled about the flight axis. The first try laid the
paint on a bumpy height map and the barrels bent and smeared (Pat, Jan 1): hard parts never stretch. Writes godot/art/bio_sp{m,a,b}_k0..6.png (k3 is level) and the manifest.
  python3 tools/godot/spear_v2.py SHEET.png [--preview out.png]
Afterwards: normal_maps.py for the new keys, and tools/art/fx/blasts/bake.py points for the explosion."""
import hashlib, json, os, sys
import cv2, numpy as np
from multiprocessing import Pool
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); ART = os.path.join(ROOT, 'godot', 'art')
SHA = '803b3fabe1b27740cfb83abf60d3dc9bf2644b79ccf5d76c13a25545be7e0a9d'
TALL = 138                 # art px, engine tops to the mouth of the long gun
CW, CH = 82, 226           # the cell. The long gun's mouth sits 66 px under its centre, where the old Spear's did
NOSE = CH // 2 + 66
K = 6                      # worked at six times game size, brought down once
DEG = 34
AXIS = 6.                  # height of the line it rolls about, painting px
LIGHT = np.array([-.42, -.55, .72]); LIGHT /= np.linalg.norm(LIGHT)

# The ship as solids, in painting px measured from the long gun's middle line. Each part is an outline on the painting and
# one cross section [(x, height)...] that holds for its whole length, so a straight edge stays straight at every angle:
# hard parts shift and foreshorten, they never bend. `low` is the underside, seen as a shaded wall when it leans.
def mir(p): return [(-x, y) for x, y in p]
ENG = [(-89, 70), (-45, 70), (-28, 98), (-19, 150), (-19, 196), (-38, 236), (-87, 236), (-101, 196), (-109, 176), (-107, 145), (-101, 100)]
POD = [(-104, 170), (-157, 184), (-176, 202), (-205, 220), (-234, 318), (-234, 364), (-180, 392), (-182, 340), (-117, 326), (-108, 268), (-99, 222)]
PODA = [(-104, 170), (-157, 184), (-176, 202), (-205, 220), (-234, 318), (-234, 364), (-207, 376), (-203, 312), (-157, 288), (-124, 264), (-106, 226)]
PODB = [(104, 170), (157, 184), (172, 200), (207, 224), (234, 320), (230, 366), (180, 392), (194, 336), (198, 300), (188, 262), (166, 242), (126, 226), (104, 224)]
ARM = [(-183, 330), (-117, 326), (-115, 360), (-97, 440), (-80, 458), (-88, 484), (-137, 484), (-152, 462), (-162, 400), (-180, 366)]
NUT = [(-150, 423), (-106, 423), (-93, 456), (-100, 484), (-154, 484), (-165, 460)]
SLEEVE = [(-132, 448), (-94, 448), (-94, 528), (-132, 528)]
TIP = [(-126, 508), (-100, 508), (-100, 570), (-126, 570)]
WEDGE = [(-8, 138), (8, 138), (17, 198), (31, 275), (31, 342), (20, 348), (15, 313), (-16, 313), (-21, 348), (-31, 342), (-31, 275), (-17, 198)]
RECV = [(-25, 443), (25, 443), (40, 480), (46, 540), (34, 600), (31, 636), (-29, 636), (-36, 600), (-46, 540), (-40, 480)]
GUN = [(-25, 604), (25, 604), (25, 700), (37, 710), (38, 850), (34, 928), (26, 944), (26, 972), (14, 990), (-16, 990), (-28, 972), (-28, 944), (-37, 928), (-40, 850), (-40, 710), (-25, 700)]
JAW = [(66, 378), (70, 430), (64, 470), (60, 520), (36, 600), (28, 745), (-29, 745), (-44, 600), (-52, 520), (-55, 490), (-30, 440), (12, 385), (46, 368)]
BACK = [(-12, 326), (38, 332), (50, 370), (47, 430), (44, 480), (40, 524), (30, 575), (22, 610), (20, 700), (-22, 700), (-20, 610), (-28, 570), (-32, 540), (-30, 440), (-30, 360)]
def side(name, p, prof, low): return [(name, p, prof, low), (name, mir(p), mir(prof)[::-1], low)]
eng = side('engine', ENG, [(-108, -12), (-87, 14), (-45, 14), (-20, -12)], -22)
arm = lambda p: side('arm', p, [(-184, 2), (-150, 10), (-100, 12), (-78, 4)], -14)
gun2 = side('tip', TIP, [(-125, 0), (-119, 8), (-107, 8), (-101, 0)], -8) + side('sleeve', SLEEVE, [(-132, 1), (-124, 12), (-102, 12), (-94, 1)], -12)
PODP = [(-234, -14), (-205, 2), (-100, 16)]
wedge = [('wedge', WEDGE, [(-31, 14), (-14, 32), (14, 32), (31, 14)], 6)]
gun = [('gun', GUN, [(-40, -4), (-25, 14), (-15, 23), (15, 23), (25, 14), (38, -4)], -14)]
SHIPS = {
    'm': (20, 505, 267, eng + side('pod', POD, PODP, 4) + arm(ARM) + gun2 + gun + [('receiver', RECV, [(-46, 4), (-22, 28), (24, 28), (46, 4)], -10)] + wedge),
    'a': (520, 1015, 769, eng + side('pod', PODA, PODP, 4) + arm(NUT) + gun2 + gun + [('jaw', JAW, [(-55, 6), (-26, 22), (30, 22), (70, 6)], -10)] + wedge),
    'b': (1030, 1520, 1275, eng + [('pod', POD, PODP, 4), ('pod', PODB, mir(PODP)[::-1], 4)] + arm(ARM) + gun2 + gun + [('back', BACK, [(-32, 8), (-12, 24), (18, 24), (50, 8)], -8)] + wedge)}
HULL = ('hull', None, [(-234, -8), (0, 9), (234, -8)], -16)

def cut(rgb, x0, x1):
    """one ship off the dark card: what the card's own colour can reach from outside is card, and so are the windows"""
    a = rgb[:, x0:x1].astype(np.int32)
    card = np.median(a[62:78, :120].reshape(-1, 3), 0)
    near = (np.abs(a - card).max(2) <= 7); near[:60] = True; near[1005:] = True
    n, lab, st, _ = cv2.connectedComponentsWithStats(near.astype(np.uint8), connectivity=4)
    bg = np.zeros(near.shape, bool)
    for q in range(1, n):
        x, y, w, h, s = st[q]
        if x == 0 or y == 0 or x + w == near.shape[1] or s > 1200: bg |= lab == q
    m = cv2.morphologyEx((~bg).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    return a.astype(np.float32), lab == (1 + np.argmax(st[1:, 4]))

W = 620                     # the painting is laid on a card this wide with the long gun's line in the middle
def solids(a, m, cx, parts):
    """each part's own paint. Under a part that stands higher, the one below goes on a little way, in its shadow"""
    H = a.shape[0]; C = np.zeros((H, W, 3), np.float32); M = np.zeros((H, W), bool); o = W // 2 - cx
    x = np.arange(a.shape[1]) + o; ok = (x >= 0) & (x < W); C[:, x[ok]] = a[:, ok]; M[:, x[ok]] = m[:, ok]
    own = np.zeros((H, W), np.int32)
    for i, (_, p, _, _) in enumerate(parts):
        q = np.zeros((H, W), np.uint8); cv2.fillPoly(q, [np.array([(px + W // 2, py) for px, py in p], np.int32)], 1); own[q > 0] = i + 1
    out = []
    for i, (name, _, prof, low) in enumerate([HULL] + parts):
        mine = M & (own == i); mf = mine.astype(np.float32)
        under = M & (own > i) & (cv2.dilate(mine.astype(np.uint8), np.ones((1, 45), np.uint8)) > 0)
        sm = cv2.blur(C * mf[..., None], (41, 9)) / np.maximum(cv2.blur(mf, (41, 9)), .01)[..., None]
        c = np.where(mine[..., None], C, sm * .38)
        wall = cv2.blur(C * mf[..., None], (15, 7)) / np.maximum(cv2.blur(mf, (15, 7)), .01)[..., None]
        out.append((c, np.where(mine[..., None], wall, sm * .38), (mine | under).astype(np.float32), mf, prof, low))
    return out

def roll(layers, deg):
    """every part rolled as a solid: one map for all its rows, so nothing can bend"""
    H = layers[0][0].shape[0]; B = np.zeros((H, W, 3), np.float32); A = np.zeros((H, W), np.float32)
    t = np.radians(deg); ca, sa = np.cos(t), np.sin(t); xs = np.arange(W) - W / 2 + .5
    yy = np.repeat(np.arange(H, dtype=np.float32)[:, None], W, 1)
    def put(c, al, h, sh):
        X = xs * ca + (h - AXIS) * sa
        assert (np.diff(X) > 0).all(), 'a face turned past its edge'
        mx = np.repeat(np.interp(xs, X, np.arange(W), left=-9, right=-9).astype(np.float32)[None], H, 0)
        q = cv2.remap(al, mx, yy, cv2.INTER_LINEAR)[..., None]; k = cv2.remap(c * al[..., None] * sh[None, :, None], mx, yy, cv2.INTER_LINEAR)
        B[:] = B * (1 - q) + k; A[:] = A * (1 - q[..., 0]) + q[..., 0]
    for c, wall, al, mf, prof, low in layers:
        px, pz = zip(*prof); h = np.interp(xs, px, pz); low = np.minimum(low, h - 6)
        if deg:
            lean = .58 if sa < 0 else .46          # the light stands to the left, so the right wall is the lit one when it leans left
            for s in np.linspace(0, 1, 15)[:-1]: put(wall, mf, low + (h - low) * s, np.full(W, lean))
        sl = np.gradient(h); n = np.stack([-sl, 0 * sl, np.ones(W)]) / np.sqrt(1 + sl * sl)
        n2 = np.stack([n[0] * ca + n[2] * sa, n[1], -n[0] * sa + n[2] * ca])
        put(c, al, h, np.clip(1 + .7 * (np.clip(LIGHT @ n2, 0, 1) - np.clip(LIGHT @ n, 0, 1)), .55, 1.22))
    return B / np.maximum(A, .02)[..., None], A

def cell(C, A, top, bot):
    """on to the cell, K times game size"""
    s = TALL * K / (bot - top); M = np.float32([[s, 0, CW * K / 2 - s * W / 2], [0, s, NOSE * K - s * bot]])
    al = cv2.warpAffine(A, M, (CW * K, CH * K), flags=cv2.INTER_LINEAR)
    return cv2.warpAffine(C * A[..., None], M, (CW * K, CH * K), flags=cv2.INTER_LINEAR) / np.maximum(al, .02)[..., None], al > .5

def finish(C, m):
    """down to game pixels: hard edge, a dark rim one pixel wide like the fleet's, and the plate lines kept crisp"""
    f = m.astype(np.float32); al = cv2.resize(f, (CW, CH), interpolation=cv2.INTER_AREA)
    c = cv2.resize(C * f[..., None], (CW, CH), interpolation=cv2.INTER_AREA) / np.maximum(al, .02)[..., None]
    a = al >= .5
    soft = cv2.GaussianBlur(c * a[..., None], (0, 0), 1.1) / np.maximum(cv2.GaussianBlur(a.astype(np.float32), (0, 0), 1.1), .05)[..., None]
    c = c + .75 * (c - soft)
    c = 255 * np.clip(c / 255, 0, 1) ** .84 * 1.08      # the painting is lit for a dark page: up to where the fleet sits in space
    n, lab, st, _ = cv2.connectedComponentsWithStats(a.astype(np.uint8), connectivity=8)
    for q in range(1, n):
        if st[q, 4] < 12: a[lab == q] = False
    edge = a & ~(cv2.erode(a.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0)
    c[edge] = c[edge] * .5 + 6
    return np.dstack([np.clip(c, 0, 255), a * 255.]).astype(np.uint8)

def frames(rgb, v):
    x0, x1, cx, parts = SHIPS[v]; a, m = cut(rgb, x0, x1); ys = np.nonzero(m.any(1))[0]; L = solids(a, m, cx - x0, parts); out = []
    for k in (-1, -.66, -.33, 0, .33, .66, 1):
        if k: B = roll(L, DEG * k)
        else:
            B = np.zeros((a.shape[0], W, 3), np.float32), np.zeros((a.shape[0], W), np.float32); o = W // 2 - cx + x0
            B[0][:, o:o + x1 - x0] = a; B[1][:, o:o + x1 - x0] = m
        out.append(finish(*cell(*B, ys[0], ys[-1] + 1)))
    return out

def main():
    raw = open(sys.argv[1], 'rb').read()
    assert hashlib.sha256(raw).hexdigest() == SHA, 'not the sheet Pat approved'
    rgb = np.asarray(Image.open(sys.argv[1]).convert('RGB'))
    mp = os.path.join(ART, 'manifest.json'); man = json.load(open(mp)); rows = []
    with Pool(3) as pool: ships = dict(zip(SHIPS, pool.starmap(frames, [(rgb, v) for v in SHIPS])))
    for v, row in ships.items():
        for i, im in enumerate(row):
            Image.fromarray(im).save(os.path.join(ART, f'bio_sp{v}_k{i}.png'))
            man[f'bio_sp{v}_k{i}'] = {'h': float(CH), 'px': 0.0, 'py': 0.0, 'w': float(CW)}
        rows.append(np.hstack(row))
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True) if open(mp).read(3) == '{\n ' else json.dump(man, open(mp, 'w'), separators=(',', ':'), sort_keys=True)
    if '--preview' in sys.argv:
        s = np.vstack([r[28:184] for r in rows]); p = Image.new('RGBA', (s.shape[1], s.shape[0]), (18, 24, 44, 255)); p.alpha_composite(Image.fromarray(s)); p.resize((p.width * 2, p.height * 2), 0).save(sys.argv[sys.argv.index('--preview') + 1])
if __name__ == "__main__": main()
