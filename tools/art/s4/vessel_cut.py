# Cut the Stage 4 vessel's textures out of Pat's Gemini concept (Dec 5, "glow veins").
# usage: python3 vessel_cut.py art/gen/s4_vessel_concept.png art/pixel
# At game scale (360 wide) the concept's left and right walls are traced by hand below (rows 300-640, clear of the
# valves). Each wall gives a wall-top strip (96 across, from the lip outward) and an inner-face strip (48 across, from
# the lip down to the floor), rows running along the flight. Every strip is saved twice side by side: veins dimmed on
# the left half, veins lit on the right half, so the game can pulse them. Plus a 128 floor tile and the valve flap.
import sys
import numpy as np
from PIL import Image, ImageFilter

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB').resize((360, 645), Image.LANCZOS)
A = np.asarray(im).astype(np.float32)
Y0, Y1 = 300, 640
def path(pts):
    ys, xs = zip(*pts); return np.interp(np.arange(Y0, Y1), ys, xs)
LS = path([(300, 48), (350, 42), (400, 40), (450, 42), (500, 45), (550, 50), (600, 55), (640, 60)])
LF = path([(300, 125), (350, 125), (400, 112), (450, 108), (500, 104), (550, 100), (600, 96), (640, 92)])
RS = path([(300, 300), (350, 305), (400, 308), (450, 310), (500, 305), (550, 300), (600, 300), (640, 298)])
RF = path([(300, 228), (350, 240), (400, 245), (450, 252), (500, 258), (550, 262), (600, 265), (640, 268)])

def sample(y, x):
    x = np.clip(x, 0, 359); x0 = np.floor(x).astype(int); f = (x - x0)[:, None]; x1 = np.minimum(x0 + 1, 359)
    return A[y, x0] * (1 - f) + A[y, x1] * f

def reflect(x, lo, hi):   # bounce x into [lo, hi]
    span = hi - lo; t = np.mod(x - lo, 2 * span); return lo + np.where(t > span, 2 * span - t, t)

def strips():
    n = Y1 - Y0
    topL = np.zeros((n, 96, 3), np.float32); topR = np.zeros_like(topL); faceL = np.zeros((n, 48, 3), np.float32); faceR = np.zeros_like(faceL)
    d = np.arange(96, dtype=np.float32); v = (np.arange(48) + 0.5) / 48
    for i in range(n):
        y = Y0 + i
        # past the concept's own wall the top bounces back on itself, darkening as if it curves away out of the light
        fade = (1 - 0.65 * np.clip((d - LS[i] * 0.8) / 50, 0, 1))[:, None]
        topL[i] = sample(y, reflect(LS[i] - 1 - d, 0, LS[i] - 1)) * fade
        fade = (1 - 0.65 * np.clip((d - (359 - RS[i]) * 0.8) / 50, 0, 1))[:, None]
        topR[i] = sample(y, reflect(RS[i] + 1 + d, RS[i] + 1, 359)) * fade
        faceL[i] = sample(y, LS[i] + (LF[i] - LS[i]) * v)
        faceR[i] = sample(y, RS[i] + (RF[i] - RS[i]) * v)
    return topL, topR, faceL, faceR

def tile_v(a, k=36):   # fold the last k rows into the first so the strip repeats without a seam
    n = a.shape[0] - k; b = a[:n].copy(); w = (np.arange(k) / k)[:, None, None]
    b[:k] = a[n:] * (1 - w) + a[:k] * w
    return b

def split(a):   # veins: the pale gold lines. 'off' half: dimmed into the flesh; 'on' half: ivory-gold cores with a warm halo
    lum = a[..., 1] * 0.6 + a[..., 0] * 0.3 + a[..., 2] * 0.1   # veins: thin lines lighter than the flesh around them, tan not red
    loc = np.asarray(Image.fromarray(np.clip(lum, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4))).astype(np.float32)
    r1 = np.maximum(a[..., 0], 1); tan = np.clip((a[..., 1] / r1 - 0.42) / 0.2, 0, 1) * np.clip(((a[..., 0] - a[..., 2]) / r1 - 0.3) / 0.15, 0, 1)   # warm tan, not grey metal
    m = (np.clip((lum - loc - 8) / 22, 0, 1) * tan)[..., None]
    blur = np.asarray(Image.fromarray(np.clip(a * (1 - m) + 0, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32)
    wsum = np.asarray(Image.fromarray((255 * (1 - m[..., 0])).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32)[..., None] / 255
    bg = blur / np.maximum(wsum, 0.05)
    off = a * (1 - m * 0.7) + bg * m * 0.7
    halo = np.asarray(Image.fromarray((255 * m[..., 0]).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.5))).astype(np.float32)[..., None] / 255
    core = np.array([255, 222, 160], np.float32); warm = np.array([150, 70, 30], np.float32)
    on = a * (1 - m) + core * m + warm * np.clip(halo * 1.6 - m, 0, 1) * 0.8
    return np.concatenate([off, on], 1)

def save(a, name):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'{out}/{name}.png', optimize=True)

topL, topR, faceL, faceR = strips()
for a, nm in [(topL, 's4vtopL'), (topR, 's4vtopR'), (faceL, 's4vfaceL'), (faceR, 's4vfaceR')]:
    save(split(tile_v(a)), nm)
# the floor: a dark patch between the walls, mirrored into a tile both ways
fl = A[320:448, 140:204]
fl = np.concatenate([fl, fl[:, ::-1]], 1); fl = np.concatenate([fl, fl[::-1]], 0)
fl = np.asarray(Image.fromarray(fl.astype(np.uint8)).resize((128, 128), Image.LANCZOS)).astype(np.float32)
save(fl, 's4vfloor')
# the left valve flap: hinge at the wall on the left, free edge on the right, the plating teeth left off (the game adds them)
fp = A[186:282, 96:166]
save(fp, 's4vflap')
print('ok', topL.shape, faceL.shape)
