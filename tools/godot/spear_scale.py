#!/usr/bin/env python3
"""The Spear (bio_r4) at 0.8x (Pat's play note, Dec 19 08:25, on a row of five: "How do you feel about the size of
these enemies? Should they look smaller?"; Claude's suggestion, so the Gunship and bosses read bigger than the
regulars). Every bio_r4 frame (each look and the lit-hull normals) is resampled once from 98x168 to 78x134, with
gunship_scale.py's premultiplied colour and renormalised normals; stage.gd scales the Spear's anchors by SP_S.
Runs once: frames already 134 high are left alone.
  python3 tools/godot/spear_scale.py
"""
import glob, json, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gunship_scale as gs
gs.S = 0.8
ART = gs.ART

def main():
    man_p = os.path.join(ART, 'manifest.json'); man = json.load(open(man_p))
    n = 0
    for p in sorted(glob.glob(os.path.join(ART, 'bio_r4*.png')) + glob.glob(os.path.join(ART, 'look', '*', 'bio_r4*.png'))):
        if Image.open(p).size[1] != 168: continue
        w, h = gs.up_colour(p); n += 1
        if os.path.dirname(p) == ART: man[os.path.basename(p)[:-4]] = {'h': float(h), 'px': 0.0, 'py': 0.0, 'w': float(w)}
    for p in sorted(glob.glob(os.path.join(ART, 'n', 'bio_r4*.png'))):
        if Image.open(p).size[1] != 168: continue
        gs.up_normal(p); n += 1
    json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
    print('resampled', n, 'spear frames to', gs.S, 'x')

if __name__ == '__main__': main()
