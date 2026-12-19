"""Rebuild the Hunter's seam-pulse paths for the Hunter v03 art (Pat, Dec 19: the cyan energy no longer ran through the body seams).

The v03 package only carried a short nose line, so the pulse never reached the body. Here the wine-red seam lines of
each bank/Focus frame are found in the art itself (red clearly above green and blue, inside the body, off the heart)
and written to data/hunter_rig.json as seam[key] = [dx, dy, dist, ...] around the heart pivot (59.5, 79).
Usage: python3 tools/godot/hunter_v03_seams.py godot
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

PX, PY = 59.5, 79.0

def seam(path):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(int)
    out = []
    H, W = a.shape[:2]
    for y in range(H):
        for x in range(W):
            r, g, b, al = a[y, x]
            if al < 200: continue
            dx, dy = x - PX, y - PY
            if abs(dx) > 26 or dy < -18 or dy > 14: continue
            if r - max(g, b) <= 14: continue
            d = (dx * dx + dy * dy) ** 0.5
            if d < 4.5: continue        # the heart has its own pulse
            out += [dx, dy, round(d, 2)]
    return out

def main():
    root = Path(sys.argv[1])
    rf = root / 'data/hunter_rig.json'
    rig = json.loads(rf.read_text())
    keep_nose = {}
    for k in rig['frames']:
        p = root / 'art' / (k + '.png')
        s = seam(p)
        rig['seam'][k] = s
        print(k, len(s) // 3)
    rf.write_text(json.dumps(rig, separators=(',', ':')) + '\n')

if __name__ == '__main__':
    main()
