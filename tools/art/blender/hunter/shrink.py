import sys, glob, os, numpy as np
from PIL import Image, ImageFilter
F = (112 / 1032) / (600 / 864)    # render px -> art px (same scale as hv_ship frames)
os.makedirs('/home/user/pship/art', exist_ok=True)
def shrink(path):
    img = Image.open(path).convert('RGBA'); nw, nh = round(img.width * F), round(img.height * F)
    rgb = np.array(img.convert('RGB').resize((nw, nh), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.2, percent=70, threshold=2)))
    al = np.array(img.split()[3].resize((nw, nh), Image.BOX)) > 127
    o = np.zeros((nh + 2, nw + 2, 4), np.uint8); o[1:-1, 1:-1][al, :3] = rgb[al]; o[1:-1, 1:-1][al, 3] = 255
    from scipy.ndimage import distance_transform_edt
    near = distance_transform_edt(o[..., 3] > 0) <= 4
    R, G, B = [o[..., i].astype(int) for i in range(3)]
    fr = near & (R > G + 25) & (B > G + 12) & (G > 0.5 * R)          # magenta fringe left on the edges (wine seams have far less green)
    gy = (0.35 * R + 0.5 * G + 0.15 * B)[fr]; o[fr, 0] = gy * 0.97; o[fr, 1] = gy; o[fr, 2] = np.minimum(255, gy * 1.04)
    p = o[..., 3] > 0; q = np.pad(p, 1); ring = (q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]) & ~p; o[ring] = [12, 14, 18, 255]
    return Image.fromarray(o)
for f in sorted(glob.glob('/home/user/pship/raw/*.png')):
    shrink(f).save('/home/user/pship/art/' + os.path.basename(f))
print(Image.open(f).size, shrink(f).size)
