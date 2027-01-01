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
    S.CW, S.CH = w, h; return S.finish(rgb, al > .5)
def body():
    a = cv2.imread(os.path.join(SRC, '6-body-no-guns.png'))[..., ::-1]; i = a.astype(int)
    n = (np.abs(i - np.array([22, 21, 23])).max(2) <= 10).astype(np.uint8); n = cv2.erode(n, np.ones((5, 5), np.uint8)); _, l = cv2.connectedComponents(n, connectivity=4)
    m = 1 - cv2.dilate((l == l[95, 20]).astype(np.uint8), np.ones((5, 5), np.uint8)); m[137:250, 464:540] = 1; m[137:250, 600:682] = 1; m[190:250, 540:600] = 1      # the dark grilles between the engines are ship
    _, l, st, _ = cv2.connectedComponentsWithStats(m); m = (l == 1 + np.argmax(st[1:, 4])).astype(np.float32)
    return small(a.astype(np.float32), m, [[K, 0, OX - X0 * K], [0, K, OY - Y0 * K]], W, H)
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
    art = os.path.join(ROOT, 'art'); Image.fromarray(body()).save(os.path.join(art, 'bio_gs_body.png')); Image.fromarray(guns()).save(os.path.join(art, 'bio_gs_guns.png'))
    old = json.load(open(os.path.join(ROOT, 'data', 'gunship.json')))
    mz = [[round(math.sin(math.radians((k - 6) * 5)) * MUZ * K / 1.5, 2), round(math.cos(math.radians((k - 6) * 5)) * MUZ * K / 1.5, 2)] for k in range(13)]
    old.update(sockets=[uv(p) for p in SOCK], ports=[uv(p) for p in PORT], engines=[uv(p) for p in ENG], muz={'s': mz, 'o': mz}, gun=[GW, GH, GX, GY])
    json.dump(old, open(os.path.join(ROOT, 'data', 'gunship3.json'), 'w'), separators=(',', ':'))
    mf = os.path.join(art, 'manifest.json'); t = open(mf).read(); d = json.loads(t); z = lambda w, h: {'h': float(h), 'px': 0.0, 'py': 0.0, 'w': float(w)}
    d['bio_gs_body'] = z(W, H); d['bio_gs_guns'] = z(GW * 13, GH); json.dump(dict(sorted(d.items())), open(mf, 'w'), separators=(',', ':'))
    print({k: old[k] for k in ('sockets', 'ports', 'engines')})
