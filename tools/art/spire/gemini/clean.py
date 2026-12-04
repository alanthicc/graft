import numpy as np
from PIL import Image
def clean(a, flames=True):
    """drop the JPEG's magenta fringe and (flames) the drawn engine flames, which the game draws itself; then close
    the outline with the game's ink"""
    a = a.copy(); r, g, b = [a[..., k].astype(int) for k in range(3)]; op = a[..., 3] > 0
    for _ in range(2):   # magenta-ish pixels on the edge only (the pink core is inside)
        p = np.pad(a[..., 3] > 0, 1); edge = ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])
        r, g, b = [a[..., k].astype(int) for k in range(3)]
        a[(a[..., 3] > 0) & edge & (r - g > 35) & (b - g > 35)] = 0
    if flames:
        H = a.shape[0]; yy = np.mgrid[0:H, 0:a.shape[1]][0]
        r, g, b = [a[..., k].astype(int) for k in range(3)]
        bl = (a[..., 3] > 0) & ((b - r > 40) | ((r > 200) & (g > 200) & (b > 200))) & (yy > H * 0.85); a[bl] = 0
    op = a[..., 3] > 0; p = np.pad(op, 1)
    ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~op
    # only where the edge pixel isn't already dark ink
    a[ring] = (14, 18, 26, 255)
    return a
def shrink(a, k):
    """box shrink then snap colours back to the picture's own palette, so the result stays crisp"""
    im = Image.fromarray(a); W, H = round(a.shape[1] * k), round(a.shape[0] * k)
    pre = np.array(im.resize((W, H), Image.BOX)).astype(float)
    src = a[a[..., 3] > 0][:, :3].astype(int); pal = np.unique(src // 4 * 4, axis=0)
    out = np.zeros((H, W, 4), np.uint8); m = pre[..., 3] > 128
    q = pre[m][:, :3]; d = ((q[:, None, :] - pal[None, :, :]) ** 2).sum(-1); out[m, :3] = pal[d.argmin(1)]; out[m, 3] = 255
    return out
if __name__ == '__main__':
    a = clean(np.array(Image.open('shell_nat.png'))); Image.fromarray(a).save('shell_clean.png')
    s1 = shrink(a, 0.85)
    an = np.array(Image.open('shell_nat.png').resize((round(150 * .85), round(191 * .85)), Image.NEAREST))
    ims = [Image.fromarray(a), Image.fromarray(s1), Image.fromarray(clean(an))]
    c = Image.new('RGBA', (sum(i.width for i in ims) + 40, 195), (11, 14, 26, 255)); x = 0
    for i in ims: c.alpha_composite(i, (x, 0)); x += i.width + 20
    c.resize((c.width * 3, c.height * 3), Image.NEAREST).save('shrink.png')
