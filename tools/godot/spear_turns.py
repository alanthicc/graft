#!/usr/bin/env python3
"""The military Spear's painted turning frames (Pat's Gemini picture of Jan 1: level, 14, 27 and 40 degrees on one card).
Nothing is made up here: each ship is cut off the card, brought to the level frame's length and laid on its long gun.
The other way round is the same paint mirrored, with the shoulder marks put back on their own sides.
  python3 tools/godot/spear_turns.py PICTURE.png      (after spear_v2.py, which writes the level frame)"""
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
def poly(shape, x0, p, soft=True):
    q = np.zeros((shape[0] * 4, shape[1] * 4), np.uint8); cv2.fillPoly(q, [np.array([((x0 + x / Q) * 4, (55 + y / Q) * 4) for x, y in p], np.int32)], 255)
    return cv2.resize(q, (shape[1], shape[0]), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
def marks(a, x0):
    st, bar, nst, nbar = MARKS[x0]; u = a.astype(np.uint8); ps, pb = poly(a.shape, x0, st), poly(a.shape, x0, bar)
    lum = a.mean(2); paint = np.median(a[(ps > .9) & (lum > np.percentile(lum[ps > .9], 70))], 0); gold = np.median(a[(pb > .9) & (lum > np.percentile(lum[pb > .9], 50))], 0)
    old = ((ps + pb) > .05).astype(np.uint8); base = cv2.inpaint(u, old, 4, cv2.INPAINT_TELEA).astype(np.float32)
    grain = a - cv2.GaussianBlur(a, (0, 0), 3); base += np.roll(grain, 26, 0) * old[..., None] * .5
    for ps2, col in [(q, paint) for q in nst] + [(nbar, gold)]:
        k = poly(a.shape, x0, ps2)[..., None] * .92; worn = base.mean(2, keepdims=True) / np.maximum(cv2.GaussianBlur(base, (0, 0), 6).mean(2, keepdims=True), 1)
        base = base * (1 - k) + col * np.clip(worn, .7, 1.15) * k
    return base
def ship(a, x0, x1):
    c = a[:, x0:x1]; card = np.median(c[:40].reshape(-1, 3), 0); near = np.abs(c - card).max(2) <= 9
    n, lab, st, _ = cv2.connectedComponentsWithStats(near.astype(np.uint8), connectivity=4); bg = np.zeros(near.shape, bool)
    for q in range(1, n):
        x, y, w, h, s = st[q]
        if x == 0 or y == 0 or (s > 350 and y > 240): bg |= lab == q      # outside, and the two windows beside the breech; the rest is shade
    n, lab, st, _ = cv2.connectedComponentsWithStats((~bg).astype(np.uint8), connectivity=8); m = lab == 1 + np.argmax(st[1:, 4])
    shut = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))) > 0
    m[130:240] |= shut[130:240]          # the black shade behind the engines is ship, not sky
    ys = np.nonzero(m.any(1))[0]; top, bot = ys[0], ys[-1] + 1
    g = np.nonzero(m[bot - 14:bot - 6].any(0))[0]; gx = (g[0] + g[-1] + 1) / 2        # the mouth of the long gun: what it turns about
    return c, m.astype(np.float32), gx, top, bot
def lay(c, m, gx, top, bot, flip):
    K = S.K; s = S.TALL * K / (bot - top)
    if flip: c, m, gx = c[:, ::-1], m[:, ::-1], c.shape[1] - gx
    M = np.float32([[s, 0, S.CW * K / 2 - s * gx], [0, s, S.NOSE * K - s * bot]]); big = (S.CW * K, S.CH * K)
    al = cv2.warpAffine(np.ascontiguousarray(m), M, big, flags=cv2.INTER_LINEAR)
    return cv2.warpAffine(np.ascontiguousarray(c * m[..., None]), M, big, flags=cv2.INTER_LINEAR) / np.maximum(al, .02)[..., None], al > .5
if __name__ == '__main__':
    a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32); b = a.copy()
    for x0 in MARKS: b = marks(b, x0)
    for i, x0, x1 in ((4, 340, 670), (5, 680, 1000), (6, 1030, 1330)):
        S.Image.fromarray(S.finish(*lay(*ship(a, x0, x1), False))).save(os.path.join(S.ART, f'bio_spm_k{i}.png'))
        S.Image.fromarray(S.finish(*lay(*ship(b, x0, x1), i != 4))).save(os.path.join(S.ART, f'bio_spm_k{6 - i}.png'))
