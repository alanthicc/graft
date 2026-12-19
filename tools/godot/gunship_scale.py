#!/usr/bin/env python3
"""Gunship v02 at 1.5x (Pat's play note, Dec 19 08:22: "the Gunship should be about this tall on screen, take a few
more hit points... bigger and badder enemies"). Every bio_mg2 sheet (each look, the core mask and the lit-hull normal
maps) is resampled once from 144x200 cells to 216x300 cells: colour premultiplied so edges don't pick up dark
fringes, alpha kept hard, normals renormalised. stage.gd scales the Gunship's anchors (ports, sockets, muzzles,
engines, hit circles) by the same MG_S. Runs once: sheets already at 300 high are left alone.
  python3 tools/godot/gunship_scale.py
"""
import glob, json, os
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ART = os.path.join(ROOT, 'godot', 'art')
S = 1.5

def up_colour(p):
    im = Image.open(p).convert('RGBA'); w, h = im.size
    a = np.asarray(im).astype(np.float32) / 255
    pm = np.dstack([a[..., :3] * a[..., 3:], a[..., 3:]])
    big = Image.fromarray((pm * 255).astype(np.uint8), 'RGBA').resize((round(w * S), round(h * S)), Image.LANCZOS)
    b = np.asarray(big).astype(np.float32) / 255
    al = b[..., 3:]
    col = np.where(al > 0.01, b[..., :3] / np.maximum(al, 1e-3), 0)
    out = np.dstack([np.clip(col, 0, 1), (al > 0.5).astype(np.float32)])   # hard alpha, as the game's sprites are
    if 'core' in os.path.basename(p): out[..., 3] = np.clip(al[..., 0], 0, 1)   # the core is a soft modulation mask
    Image.fromarray((out * 255).astype(np.uint8), 'RGBA').save(p)
    return round(w * S), round(h * S)

def up_normal(p):
    im = Image.open(p).convert('RGBA'); w, h = im.size
    big = im.resize((round(w * S), round(h * S)), Image.LANCZOS)
    a = np.asarray(big).astype(np.float32)
    n = a[..., :3] / 127.5 - 1.0
    n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-4)
    a[..., :3] = (n + 1.0) * 127.5
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA').save(p)

def main():
    man_p = os.path.join(ART, 'manifest.json'); man = json.load(open(man_p))
    done = 0
    for p in sorted(glob.glob(os.path.join(ART, 'bio_mg2_*.png')) + glob.glob(os.path.join(ART, 'look', '*', 'bio_mg2_*.png'))):
        if Image.open(p).size[1] % 300 == 0: continue
        w, h = up_colour(p); done += 1
        k = os.path.basename(p)[:-4]
        if os.path.dirname(p) == ART: man[k] = {'h': float(h), 'px': 0.0, 'py': 0.0, 'w': float(w)}
    for p in sorted(glob.glob(os.path.join(ART, 'n', 'bio_mg2_*.png'))):
        if Image.open(p).size[1] % 300 == 0: continue
        up_normal(p); done += 1
    json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
    print('resampled', done, 'gunship sheets to', S, 'x')

if __name__ == '__main__': main()
