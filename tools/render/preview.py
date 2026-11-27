"""Lay rendered sprites over a sky-coloured backdrop, enlarged, for a quick look."""
import sys, os
from PIL import Image
out, names, k = sys.argv[1], sys.argv[2:], 3
ims = [Image.open(os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'sprites', n + '.png')) for n in names]
W = sum(i.width for i in ims) * k + 20 * (len(ims) + 1); H = max(i.height for i in ims) * k + 40
bg = Image.new('RGBA', (W, H), (34, 52, 76, 255)); x = 20
for i in ims:
    bg.alpha_composite(i.resize((i.width * k, i.height * k), Image.LANCZOS), (x, 20)); x += i.width * k + 20
bg.save(out)
