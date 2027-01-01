#!/usr/bin/env python3
"""The military Spear's painted turning frames (Pat's Gemini pictures of Jan 1: 27 and 40 degrees from the card
of four, 14 from a picture of its own because the card's second ship came out level).
Nothing is made up here: each ship is cut off the card, brought to the level frame's length and laid on its long gun.
The other way round is the same paint mirrored, with the shoulder marks put back on their own sides.
  python3 tools/godot/spear_turns.py m CARD.png GENTLE.png | a CARD.png left|right | b CARD.png left|right      (after spear_v2.py, which writes the level frame)"""
import os, sys
import cv2, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import spear_v2 as S
Q = 560 / 300.
# the marks, measured on a 560 px wide view of each ship from (x0, 55): old stripes, old bar, new stripes (they lean the
# other way until mirrored), new bar
MARKS = {690: ([(74, 306), (96, 240), (150, 228), (156, 238), (120, 298), (78, 309)], [(450, 267), (514, 280), (517, 313), (456, 303)],
               [[(437, 228), (451, 231), (481, 294), (467, 291)], [(461, 233), (475, 236), (504, 299), (490, 296)]], [(75, 287), (128, 277), (126, 299), (69, 309)]),
         1036: ([(91, 304), (116, 244), (160, 236), (167, 245), (136, 300), (95, 307)], [(417, 269), (464, 280), (466, 311), (421, 303)],
                [[(407, 232), (417, 234), (440, 297), (430, 294)], [(425, 237), (435, 239), (457, 302), (447, 299)]], [(92, 289), (138, 280), (137, 301), (88, 310)])}
# the gentle one, in its own picture's pixels
GENTLE = ([(226, 338), (249, 289), (298, 278), (301, 288), (275, 333), (230, 340)], [(577, 308), (632, 317), (634, 343), (579, 335)],
          [[(562, 280), (574, 283), (596, 335), (584, 332)], [(584, 286), (596, 289), (618, 341), (606, 338)]], [(223, 322), (271, 314), (270, 334), (220, 341)])
def poly(shape, x0, p):
    if x0 is None: p = [(x * Q, (y - 55) * Q) for x, y in p]; x0 = 0
    q = np.zeros((shape[0] * 4, shape[1] * 4), np.uint8); cv2.fillPoly(q, [np.array([((x0 + x / Q) * 4, (55 + y / Q) * 4) for x, y in p], np.int32)], 255)
    return cv2.resize(q, (shape[1], shape[0]), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
def marks(a, x0):
    st, bar, nst, nbar = GENTLE if x0 is None else MARKS[x0]; u = a.astype(np.uint8); ps, pb = poly(a.shape, x0, st), poly(a.shape, x0, bar)
    lum = a.mean(2); paint = np.median(a[(ps > .9) & (lum > np.percentile(lum[ps > .9], 70))], 0); gold = np.median(a[(pb > .9) & (lum > np.percentile(lum[pb > .9], 50))], 0)
    old = ((ps + pb) > .05).astype(np.uint8); base = cv2.inpaint(u, old, 4, cv2.INPAINT_TELEA).astype(np.float32)
    grain = a - cv2.GaussianBlur(a, (0, 0), 3); base += np.roll(grain, 26, 0) * old[..., None] * .5
    for ps2, col in [(q, paint) for q in nst] + [(nbar, gold)]:
        k = poly(a.shape, x0, ps2)[..., None] * .92; worn = base.mean(2, keepdims=True) / np.maximum(cv2.GaussianBlur(base, (0, 0), 6).mean(2, keepdims=True), 1)
        base = base * (1 - k) + col * np.clip(worn, .7, 1.15) * k
    return base
def ship(a, x0, x1, k=1.):
    c = a[:, x0:x1]; card = np.median(c[:40].reshape(-1, 3), 0); near = np.abs(c - card).max(2) <= (9 if card.mean() > 15 else 6)
    n, lab, st, _ = cv2.connectedComponentsWithStats(near.astype(np.uint8), connectivity=4); bg = np.zeros(near.shape, bool)
    for q in range(1, n):
        x, y, w, h, s = st[q]
        if x == 0 or y == 0 or (s > 350 * k * k and y > 240 * k): bg |= lab == q      # outside, and the two windows beside the breech; the rest is shade
    n, lab, st, _ = cv2.connectedComponentsWithStats((~bg).astype(np.uint8), connectivity=8); m = np.isin(lab, 1 + np.nonzero(st[1:, 4] > 300 * k * k)[0])      # a side gun can be cut off by its own shade
    shut = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int((17 if k == 1 else 30) * k) | 1,) * 2)) > 0
    w = slice(int(130 * k), int(240 * k)); m[w] |= shut[w]          # the black shade behind the engines is ship, not sky
    ys = np.nonzero(m.any(1))[0]; top, bot = ys[0], ys[-1] + 1
    g = np.nonzero(m[bot - 14:bot - 6].any(0))[0]; gx = (g[0] + g[-1] + 1) / 2        # the mouth of the long gun: what it turns about
    return c, m.astype(np.float32), gx, top, bot
def lay(c, m, gx, top, bot, flip):
    K = S.K; s = S.TALL * K / (bot - top)
    if flip: c, m, gx = c[:, ::-1], m[:, ::-1], c.shape[1] - gx
    M = np.float32([[s, 0, S.CW * K / 2 - s * gx], [0, s, S.NOSE * K - s * bot]]); big = (S.CW * K, S.CH * K)
    al = cv2.warpAffine(np.ascontiguousarray(m), M, big, flags=cv2.INTER_LINEAR)
    return cv2.warpAffine(np.ascontiguousarray(c * m[..., None]), M, big, flags=cv2.INTER_LINEAR) / np.maximum(al, .02)[..., None], al > .5
def put(v, src, x0, x1, k, flip, n, tone):
    f = S.finish(*lay(*ship(src, x0, x1, k), flip)).astype(np.float32); on = f[..., 3] > 0
    f[..., :3] = np.clip(f[..., :3] * (tone / f[on][:, :3].mean(0)), 0, 255)       # one paint for every step: the level ship's
    Image.fromarray(f.astype(np.uint8)).save(os.path.join(S.ART, f'bio_sp{v}_k{n}.png'))
def level(v):
    lv = np.asarray(Image.open(os.path.join(S.ART, f'bio_sp{v}_k3.png'))).astype(np.float32); return lv[lv[..., 3] > 0][:, :3].mean(0)
load = lambda p: np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
def military(card, gentle):
    a = load(card); b = a.copy(); e = load(gentle); t = level('m')
    for x0 in MARKS: b = marks(b, x0)
    for i, p, q, x0, x1, k in ((4, e, marks(e, None), 0, e.shape[1], 1.5), (5, a, b, 680, 1000, 1.), (6, a, b, 1030, 1330, 1.)):
        put('m', p, x0, x1, k, False, i, t); put('m', q, x0, x1, k, True, 6 - i, t)
def card(v, path, right):
    """A (a) and B (b) twist, so each way has a card of its own: level, 14, 27, 40 (B's without the level one). right: the right flank shows (k2 to k0)"""
    a = load(path); t = level(v)
    for i, x0, x1 in ((1, 20, 440), (2, 460, 880), (3, 920, 1300)) if v == 'b' else ((1, 340, 675), (2, 680, 1016), (3, 1030, 1344)): put(v, a, x0, x1, 1., False, 3 - i if right else 3 + i, t)
if __name__ == '__main__':
    if sys.argv[1] == 'm': military(*sys.argv[2:4])
    elif sys.argv[3] == 'gentle': e = load(sys.argv[2]); put(sys.argv[1], e, 0, e.shape[1], 1.5, False, int(sys.argv[4]), level(sys.argv[1]))      # one step from a picture of its own
    else: card(sys.argv[1], sys.argv[2], sys.argv[3] == 'right')
