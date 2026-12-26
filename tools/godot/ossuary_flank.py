#!/usr/bin/env python3
"""Finishes the Ossuary's flanks (ossuary_depth.py): the bone in front throws a shadow on them, the flanks get normal maps, so blasts light them.
(Not the bone and the faces: tried Dec 26, the pink of her own shots tinted them.)
usage: after ossuary_depth.py and ossuary_bank.py:  python3 tools/godot/ossuary_flank.py <the folder ossuary_depth.py used>
writes godot/art/side/ossuary_{l,r}N.png, _n.png"""
import json, os, sys
import cv2, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import normal_maps as nm
A = os.path.join(HERE, '..', '..', 'godot', 'art'); T = sys.argv[1]; H, W, PAD = 331, 242, 48
runs = json.load(open('/tmp/ossuary_bank.json')); solid = np.asarray(Image.open(A + '/bio_sw_b4.png').convert('RGBA'))[..., 3] > 100
for p, R in runs.items():
    k = ('l' if int(p) < 0 else 'r') + str(abs(int(p))); m = np.zeros((H, W + 2 * PAD), 'f4')
    for x, y, n, u, *_ in R: m[y, x + PAD:x + PAD + n] = solid[y, u:u + n]
    s = np.asarray(Image.open(f'{T}/side_{k}.png').convert('RGBA')).astype('f4'); s = s.copy()
    # contact shadow: deep right at the edge, gone some 12 px out, a little lower than the edge that casts it
    sh = .62 * cv2.GaussianBlur(m, (0, 0), 2.2) + .75 * cv2.GaussianBlur(np.roll(m, 3, 0), (0, 0), 6); s[..., :3] *= (1 - .62 * np.clip(sh, 0, 1))[..., None]
    out = s.clip(0, 255).astype('u1'); Image.fromarray(out).save(f'{A}/side/ossuary_{k}.png'); Image.fromarray(nm.cell_normals(out)).save(f'{A}/side/ossuary_{k}_n.png')
