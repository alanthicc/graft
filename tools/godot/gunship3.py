#!/usr/bin/env python3
"""The Gunship Pat approved (the assimilated hull with the face), from painted pictures only: the body without guns and the one
gun cut from the same painting, turned flat about its round mount in 13 steps of 5 degrees.
  python3 tools/godot/gunship3.py FOLDER      (FOLDER holds 6-body-no-guns.png and 4-gunship-longer-nose.png)"""
import json, math, os, sys
import cv2, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import spear_v2 as S
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'godot')
SRC = sys.argv[1]; W, H = 216, 300; X0, Y0, K = 70, 70, 206 / 1022; OX, OY = 5, 24      # the ship's corner in the painting, and in the cell
SOCK = [(237, 432), (940, 432)]; PORT = [(570, 568), (570, 675), (570, 785)]; ENG = [(342, 78), (835, 78)]; MUZ = 424
GW, GH, GX, GY = 120, 116, 60, 20; LEAN = 11.1          # a gun's cell, the pivot in it, and how far the painted gun leans
cell = lambda p: ((p[0] - X0) * K + OX, (p[1] - Y0) * K + OY)
def small(c, m, M, w, h):
    """paint and mask through M (painting -> game pixels), at 4x, then the fleet's finish"""
    M = np.float32(M) * 4; al = cv2.warpAffine(m, M, (w * 4, h * 4), flags=cv2.INTER_AREA if K * 4 < 1 else cv2.INTER_LINEAR)
    k = max(1, 1 / (K * 4)); blur = lambda a: cv2.GaussianBlur(a, (0, 0), .35 * k)
    al = cv2.warpAffine(blur(m), M, (w * 4, h * 4)); rgb = cv2.warpAffine(blur(c * m[..., None]), M, (w * 4, h * 4)) / np.maximum(al, .02)[..., None]
    S.CW, S.CH = w, h; f = S.finish(rgb, al > .5); f[..., :3] = f[..., :3] * .88; return f      # a touch under the fleet's finish: so much pale skin burns out next to the bullets
def body():
    a = cv2.imread(os.path.join(SRC, '6-body-no-guns.png'))[..., ::-1]; i = a.astype(int)
    n = (np.abs(i - np.array([22, 21, 23])).max(2) <= 10).astype(np.uint8); n = cv2.erode(n, np.ones((5, 5), np.uint8)); _, l = cv2.connectedComponents(n, connectivity=4)
    m = 1 - cv2.dilate((l == l[95, 20]).astype(np.uint8), np.ones((5, 5), np.uint8)); m[137:250, 464:540] = 1; m[137:250, 600:682] = 1; m[190:250, 540:600] = 1      # the dark grilles between the engines are ship
    _, l, st, _ = cv2.connectedComponentsWithStats(m); m = (l == 1 + np.argmax(st[1:, 4])).astype(np.float32)
    return small(a.astype(np.float32), m, [[K, 0, OX - X0 * K], [0, K, OY - Y0 * K]], W, H)
# the painted leans (Pat's Gemini pictures, 896x1120): polygons that are ship though as dark as the page, where the mounts and
# ports came out, and how many game pixels the frame is set over so the whole ship does not hop as it leans
Q = 1160 / 896
LEANS = {'r2': dict(src='from-pat-lean-left-side.png', dx=-5, sock=[(265, 337), (745, 331)], port=[(501, 437), (501, 520), (501, 607)], eng=[(288, 62), (640, 62)],
    ship=[[(207, 137), (210, 112), (221, 88), (232, 80), (240, 68), (262, 60), (290, 56), (315, 57), (338, 63), (350, 72), (356, 95), (361, 110), (362, 125), (345, 150), (210, 150)],
          [(558, 130), (558, 105), (571, 90), (574, 73), (595, 62), (630, 56), (670, 56), (690, 62), (700, 73), (708, 90), (715, 110), (722, 125), (733, 150), (737, 190), (735, 205), (700, 205), (560, 140)],
          [(762, 207), (810, 240), (826, 278), (822, 305), (815, 325), (799, 365), (780, 378), (750, 300)], [(112, 356), (114, 378), (128, 396), (140, 395), (137, 360)]]),
  'r1': dict(src='from-pat-half-left-side.png', dx=-2, dark=34, sock=[(219, 335), (737, 332)], port=[(473, 438), (473, 520), (473, 607)], eng=[(265, 60), (638, 62)],
    ship=[[(185, 140), (187, 115), (198, 90), (212, 79), (217, 68), (240, 58), (270, 55), (300, 58), (325, 68), (332, 80), (340, 105), (341, 125), (335, 150), (200, 150)],
          [(566, 135), (564, 112), (575, 88), (582, 72), (600, 60), (630, 56), (660, 57), (690, 66), (697, 80), (708, 105), (713, 122), (722, 140), (735, 190), (730, 205), (700, 205), (580, 140)]]),
  'l1': dict(src='from-pat-half-right-side.png', dx=2, dark=30, sock=[(160, 333), (680, 332)], port=[(407, 438), (407, 520), (407, 607)], eng=[(258, 60), (620, 62)],
    ship=[[(183, 140), (187, 118), (193, 95), (203, 82), (212, 68), (230, 58), (258, 55), (290, 58), (318, 68), (327, 85), (336, 98), (337, 120), (332, 140), (325, 155), (195, 155)],
          [(560, 130), (558, 112), (565, 85), (568, 70), (585, 60), (610, 56), (645, 57), (675, 65), (687, 82), (700, 98), (706, 122), (717, 145), (731, 205), (715, 225), (690, 225), (560, 145)]]),
  'l2': dict(src='from-pat-lean-right-side.png', dx=5, sock=[(150, 335), (637, 332)], port=[(380, 438), (380, 520), (380, 607)], eng=[(260, 60), (600, 62)],
    ship=[[(189, 130), (189, 105), (195, 84), (203, 67), (225, 57), (252, 55), (285, 57), (310, 63), (325, 73), (328, 84), (338, 92), (340, 104), (335, 120), (318, 128), (335, 150), (195, 160)],
          [(535, 125), (537, 95), (540, 76), (556, 64), (585, 59), (615, 60), (640, 64), (655, 72), (662, 87), (674, 95), (680, 110), (684, 125), (698, 145), (709, 205), (705, 228), (680, 235), (560, 150)],
          [(700, 232), (742, 206), (801, 236), (800, 290), (772, 360), (748, 430), (705, 475), (690, 430), (700, 300)]])}
def lean(n, tone):
    d = LEANS[n]; a = cv2.imread(os.path.join(SRC, d['src']))[..., ::-1]; i = cv2.GaussianBlur(a, (0, 0), 1.2).astype(int)
    b = (i.max(2) <= d.get('dark', 44)).astype(np.uint8); b = cv2.erode(b, np.ones((3, 3), np.uint8)); _, l = cv2.connectedComponents(b, connectivity=4)      # 44: the faint ghost of the guide goes too
    m = 1 - cv2.dilate((l == l[20, 20]).astype(np.uint8), np.ones((3, 3), np.uint8)); cut = np.zeros_like(m)
    for p in d['ship']: cv2.fillPoly(cut, [np.array(p, np.int32)], 1)
    top = cut.copy(); top[:] = 0
    for p in d['ship'][:2]: x0, x1 = min(q[0] for q in p), max(q[0] for q in p); top[:110, x0 - 15:x1 + 8] = 1
    m = np.where(top > 0, cut, m | cut).astype(np.uint8)          # round the engine bells the hand outline rules
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); _, l, st, _ = cv2.connectedComponentsWithStats(m); m = (l == 1 + np.argmax(st[1:, 4])).astype(np.float32)
    f = small(a.astype(np.float32), m, [[K * Q, 0, OX - X0 * K + d['dx']], [0, K * Q, OY - Y0 * K]], W, H).astype(np.float32); on = f[..., 3] > 0
    f[..., :3] = np.clip(f[..., :3] * (tone / f[on][:, :3].mean(0)), 0, 255); return f.astype(np.uint8)
def luv(p, d): u, v = uv((p[0] * Q, p[1] * Q)); return [round(u + d['dx'] / 1.5, 2), v]
POLY = [(899, 446), (901, 428), (912, 412), (928, 404), (946, 402), (964, 408), (978, 422), (985, 442), (983, 468), (974, 492), (979, 520), (992, 580), (996, 610), (1000, 632),
        (1016, 720), (1026, 738), (1044, 800), (1047, 826), (1041, 845), (1023, 857), (1003, 857), (992, 845), (988, 815), (970, 755), (970, 738), (966, 700), (950, 625), (945, 600), (923, 505), (912, 486), (904, 470)]
def guns():
    a = cv2.imread(os.path.join(SRC, '4-gunship-longer-nose.png'))[..., ::-1].astype(np.float32); m = np.zeros(a.shape[:2], np.uint8); cv2.fillPoly(m, [np.array(POLY, np.int32)], 255, cv2.LINE_AA)
    out = np.zeros((GH, GW * 13, 4), np.uint8)
    for k in range(13):
        M = cv2.getRotationMatrix2D(SOCK[1], (k - 6) * 5 - LEAN, K); M[:, 2] += np.array([GX, GY]) - np.array(SOCK[1])
        out[:, k * GW:k * GW + GW] = small(a, m.astype(np.float32) / 255, M, GW, GH)
    return out
def uv(p): x, y = cell(p); return [round((x - W / 2) / 1.5 + 57, 2), round((y - H / 2) / 1.5 + 80, 2)]
if __name__ == '__main__':
    art = os.path.join(ROOT, 'art'); lv = body(); tone = lv[lv[..., 3] > 0][:, :3].astype(float).mean(0); Image.fromarray(lv).save(os.path.join(art, 'bio_gs_body.png')); Image.fromarray(guns()).save(os.path.join(art, 'bio_gs_guns.png'))
    old = json.load(open(os.path.join(ROOT, 'data', 'gunship.json')))
    mz = [[round(math.sin(math.radians((k - 6) * 5)) * MUZ * K / 1.5, 2), round(math.cos(math.radians((k - 6) * 5)) * MUZ * K / 1.5, 2)] for k in range(13)]
    old.update(sockets=[uv(p) for p in SOCK], ports=[uv(p) for p in PORT], engines=[uv(p) for p in ENG], muz={'s': mz, 'o': mz}, gun=[GW, GH, GX, GY], lean={n: {k: [luv(p, d) for p in d[q]] for k, q in (('sockets', 'sock'), ('ports', 'port'), ('engines', 'eng'))} for n, d in LEANS.items()})
    for n in LEANS: Image.fromarray(lean(n, tone)).save(os.path.join(art, f'bio_gs_body_{n}.png'))
    json.dump(old, open(os.path.join(ROOT, 'data', 'gunship3.json'), 'w'), separators=(',', ':'))
    mf = os.path.join(art, 'manifest.json'); t = open(mf).read(); d = json.loads(t); z = lambda w, h: {'h': float(h), 'px': 0.0, 'py': 0.0, 'w': float(w)}
    d['bio_gs_body'] = z(W, H); d.update({f'bio_gs_body_{n}': z(W, H) for n in LEANS}); d['bio_gs_guns'] = z(GW * 13, GH); json.dump(dict(sorted(d.items())), open(mf, 'w'), separators=(',', ':'))
    print({k: old[k] for k in ('sockets', 'ports', 'engines')})
