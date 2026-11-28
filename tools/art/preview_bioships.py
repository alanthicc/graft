import sys, math, numpy as np
from PIL import Image
sys.path.insert(0, '/home/claude/graft/tools/art'); from monlib import *
import wetlib
exec(open('/tmp/claude-0/-home-user/a9add708-c249-5f6e-8542-34356b815e88/scratchpad/pv/mon_preview.py').read().split('def sky')[0].split("A = '/home/claude/graft/art/pixel/'")[1].replace('def load', 'def _unused_load'))
A = '/home/claude/graft/art/pixel/'
def Lp(n): return Image.open(A + n + '.png').convert('RGBA')
def addg(bg, n, x0u, y0u, a):
    g = np.array(Lp(n)).astype(float); x0, y0 = int(x0u * 2), int(y0u * 2)
    B = np.array(bg).astype(float); h, w = g.shape[:2]
    sl = B[y0:y0 + h, x0:x0 + w]; al = g[..., 3:4] / 255 * a
    sl[..., :3] = np.minimum(255, sl[..., :3] + g[..., :3] * al * 0.8); bg.paste(Image.fromarray(B.astype(np.uint8)))
def flame(bg, x, y, t):
    B = np.array(bg).astype(float); H, W = B.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]
    L_ = 7 + 2 * math.sin(t * 40) ** 2
    d = np.hypot((xx - x * 2) / 2.6, np.clip((y * 2 - yy), 0, None) / L_ - 0.0) 
    m = (yy <= y * 2) & (d < 1)
    B[m, 0] = np.minimum(255, B[m, 0] + 200 * (1 - d[m])); B[m, 1] = np.minimum(255, B[m, 1] + 70 * (1 - d[m])); B[m, 2] = np.minimum(255, B[m, 2] + 140 * (1 - d[m]))
    bg.paste(Image.fromarray(B.astype(np.uint8)))
def slime(bg, x0, y0, L, t, ph, w=0.55):
    # a strand of slime trailing behind, swaying, with a drop swelling at its end
    B = np.array(bg); H_, W_ = B.shape[:2]; yy, xx = np.mgrid[0:H_, 0:W_]
    m = np.zeros((H_, W_), bool); hi = np.zeros_like(m)
    stretch = 0.75 + 0.25 * math.sin(t * 2.2 + ph)
    x, y = x0, y0
    for i in range(22):
        k = i / 21; x = x0 + math.sin(t * 2.6 + ph + k * 2.4) * 2.2 * k; y = y0 - L * stretch * k
        r = (w * (1 - 0.55 * k)) * 2
        d = np.hypot(xx - x * 2, yy - y * 2); m |= d <= r; hi |= d <= r * 0.4
    dr = (0.9 + 0.35 * math.sin(t * 2.2 + ph)) * 2
    d = np.hypot(xx - x * 2, yy - (y - 0.5) * 2); drop = d <= dr; m |= drop
    o = (np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)) & ~m
    B[o] = wetlib.OUT; B[m] = wetlib.FLESH[2]; B[m & np.roll(np.roll(m, 1, 0), 1, 1) & ~np.roll(np.roll(m, -1, 0), -1, 1)] = wetlib.FLESH[1]
    B[hi & (np.roll(hi, 1, 1) ^ hi)] = wetlib.FLESH[4]
    B[drop & (np.hypot(xx - (x - 0.35) * 2, yy - (y - 0.85) * 2) < 0.8)] = wetlib.SPEC['flesh']
    bg.paste(Image.fromarray(B))
def drone(bg, cx, cy, t, k=1.0):
    
    bg.alpha_composite(Lp('b_drone_body'), (int((cx - 23) * 2), int((cy - 28) * 2)))
    addg(bg, 'b_drone_body_glow', cx - 23, cy - 28, 0.55 + 0.45 * math.sin(t * 7))
    op = 0.1 + 0.5 * max(0, math.sin(t * 6)) ** 3
    j = Lp('b_drone_jaw')
    for s in (1, -1):
        im = j if s > 0 else j.transpose(Image.FLIP_LEFT_RIGHT); hx = 3 if s > 0 else 6
        im = im.rotate(math.degrees(op) * s, resample=Image.NEAREST, center=(hx * 2, 3 * 2))
        bg.alpha_composite(im, (int((cx + s * 6.4 - hx) * 2), int((cy + 6 - 3) * 2)))
    for i, (sx_, sy_, L_) in enumerate(((-5, -19.5, 10), (5.5, -19, 8), (-17, -24.5, 5), (17, -24.5, 6), (-16, -10, 5), (16, -10, 4))):
        slime(bg, cx + sx_, cy + sy_, L_, t, i * 1.7)
def sower(bg, cx, cy, t):
    for i in range(4):
        x = -7.5 + i * 5
        tentacle(bg, cx + x, cy - 30, -1.57 + x / 30, 20, 1.6, t, i * 1.4, wetlib.FLESH[1:6])
    flex = 0.22 * math.sin(t * 4)
    g = Lp('b_sower_gill')
    for s in (1, -1):
        im = g if s > 0 else g.transpose(Image.FLIP_LEFT_RIGHT); hx = 3 if s > 0 else 17
        im = im.rotate(math.degrees(flex) * s, resample=Image.NEAREST, center=(hx * 2, 6 * 2))
        bg.alpha_composite(im, (int((cx + s * 13 - hx) * 2), int((cy - 15) * 2)))
    pulse = 1 + 0.05 * math.sin(t * 3)
    sac = Lp('b_sower_sac'); w, h = int(sac.width * pulse), int(sac.height / pulse); sac = sac.resize((w, h), Image.NEAREST)
    bg.alpha_composite(sac, (int(cx * 2 - w / 2), int((cy + 3) * 2 - h)))
    addg(bg, 'b_sower_sac_glow', cx - 20, cy - 37, 0.5 + 0.5 * math.sin(t * 3))
    bg.alpha_composite(Lp('b_sower_body'), (int((cx - 24) * 2), int((cy - 19) * 2)))
    addg(bg, 'b_sower_body_glow', cx - 24, cy - 19, 0.35 + 0.65 * ((t * 2.5) % 1 < 0.25))
    for i, (sx_, sy_, L_) in enumerate(((-12, -23, 8), (12.5, -22, 9), (-21, -18, 6), (21, -18, 5), (-28, -11, 5), (28, -11, 6), (-16, 14, 4), (16, 14, 5))):
        slime(bg, cx + sx_, cy + sy_, L_, t, i * 1.3 + 0.5)
W, H = 330, 120
def frame(t):
    a = np.zeros((H * 2, W * 2, 4), np.uint8); a[...] = (13, 31, 61, 255); bg = Image.fromarray(a)
    od = Lp('drone'); bg.alpha_composite(od, (int(28 * 2 - od.width / 2), int(40 * 2 - od.height / 2)))
    os_ = Lp('sower'); bg.alpha_composite(os_, (int(28 * 2 - os_.width / 2), int(88 * 2 - os_.height / 2)))
    drone(bg, 90, 60, t)
    sower(bg, 170, 70, t)
    sh = Lp('ship_hull'); bg.alpha_composite(sh, (int(270 * 2 - sh.width / 2), int(80 * 2 - sh.height / 2)))
    return bg
TS = [i * 2.42 / 24 for i in range(24)]
f0 = frame(0.3)
f0.resize((W * 4, H * 4), Image.NEAREST).save(sys.argv[1])
fr = [frame(t) for t in TS]
g = [f.crop((110, 30, 420, 230)).resize((310 * 3, 200 * 3), Image.NEAREST).convert('P', palette=Image.ADAPTIVE, colors=128) for f in fr]
g[0].save(sys.argv[2], save_all=True, append_images=g[1:], duration=105, loop=0, disposal=2)
