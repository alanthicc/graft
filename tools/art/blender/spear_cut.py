import numpy as np, glob
from PIL import Image, ImageFilter
fs = sorted(glob.glob('out/b_*.png'), key=lambda f: int(f.split('_')[1][:-4]))
ref = np.array(Image.open('out/b_+00.png')); ys, xs = np.where(ref[..., 3] > 128)
f = 96 / (xs.max() - xs.min() + 1)
out = []
for fn in fs:
    a = Image.open(fn); W, H = a.size; nw, nh = round(W * f), round(H * f)
    s = np.array(a.resize((nw, nh), Image.LANCZOS)).astype(np.float32) / 255
    rgb = Image.fromarray((np.clip(s[..., :3], 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(radius=1.2, percent=70, threshold=2))
    rgb = np.array(rgb).astype(np.float32) / 255
    al = np.array(a.split()[3].resize((nw, nh), Image.BOX)) > 127
    m = np.zeros((nh, nw, 4), np.uint8); m[al, :3] = (rgb[al] * 255 + 0.5).astype(np.uint8); m[al, 3] = 255
    p = np.pad(al, 1); ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~al; m[ring] = [12, 14, 18, 255]
    out.append(m)
# crop all to the union box
U = np.zeros(out[0].shape[:2], bool)
for m in out: U |= m[..., 3] > 0
ys, xs = np.where(U); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
for fn, m in zip(fs, out):
    Image.fromarray(m[y0:y1, x0:x1]).save(fn.replace('out/b_', 'out/px_'))
print('size', x1 - x0, y1 - y0)
