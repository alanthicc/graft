#!/usr/bin/env python3
"""The pictures of High Orbit's ending (scripts/ending.gd): cut to what the camera sees, lit, and given the menus' print finish.

python3 tools/godot/ending_art.py <folder with the clean paintings> <finish.py>
The folder holds kill-fg, kill-out, kill-wm (cockpit, what is outside, the window), hangar, fleet, wren, maro, floor, all .png.
Writes godot/art/ending/*.webp and godot/audio/sfx/end_room.wav. RECT here and in ending.gd are the same numbers.
"""
import importlib.util
import os
import sys
import wave
import cv2
import numpy as np
from PIL import Image

SRC, FIN = sys.argv[1:3]
spec = importlib.util.spec_from_file_location('finish', FIN)
fin = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fin)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'godot')
OUT = os.path.join(ROOT, 'art', 'ending')
os.makedirs(OUT, exist_ok=True)
INK = np.float32([9, 7, 10])

# what each picture covers of its painting (x, y, w, h in the painting at 2688 x 1512), and how wide it is made
RECT = {'wide': (0, 0, 2688, 1512, 1920), 'near': (950, 138.125, 1500, 843.75, 1920),
        'wide_out': (0, 0, 2748, 1536, 1963), 'near_out': (950, 138.125, 1572, 868.75, 2012),
        'fleet': (290, 78, 2306, 1299, 1963), 'hangar': (0, 0, 2688, 1512, 1997),
        'wren': (785, 215.625, 1900, 1068.75, 1920), 'wren2': (1245, 148.4375, 1250, 703.125, 1920),
        'maro': (935, 227.8125, 1750, 984.375, 1920), 'maro2': (1080, 274.375, 1300, 731.25, 1920),
        'floor': (170, 52.875, 2500, 1406.25, 1920)}


def read(n):
    im = cv2.imread(os.path.join(SRC, n + '.png'), cv2.IMREAD_UNCHANGED)
    if im.ndim == 2: im = cv2.cvtColor(im, cv2.COLOR_GRAY2BGR)
    if im.shape[2] == 4: im = (im[:, :, :3] * (im[:, :, 3:] / 255.0)).astype(np.uint8)
    if im.shape[1] < 2688:
        o = cv2.resize(im, None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4)
        im = cv2.addWeighted(o, 1.4, cv2.GaussianBlur(o, (0, 0), 1.4), -0.4, 0)
    return im


def cut(im, n, edge=(0, 0, 0)):
    x, y, w, h, px = RECT[n]
    k = px / w
    m = np.float32([[k, 0, -x * k], [0, k, -y * k]])
    return cv2.warpAffine(im, m, (px, round(h * k)), flags=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC, borderValue=edge).astype(np.float32)


def save(n, im, cool=False):
    o = fin.finish(np.clip(im, 0, 255).astype(np.uint8), 1.0, 0.8, cool)
    o = np.dstack([o[..., 2::-1], o[..., 3:]])
    Image.fromarray(o).save(os.path.join(OUT, n + '.webp'), quality=90, method=4)
    print(n, o.shape)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


fg, out, win = read('kill-fg'), read('kill-out'), read('kill-wm')
for n in ('wide', 'near'):
    f, g = cut(fg, n, INK.tolist()), cut(win, n)[..., :1] / 255.0
    c = np.where(g < 0.98, (f - INK * g) / np.maximum(1 - g, 0.02), INK)
    save(n, np.dstack([c, (1 - g) * 255]))
    save(n + '_out', cut(out, n + '_out', INK.tolist()), True)

save('fleet', cut(read('fleet'), 'fleet') * np.float32([0.8, 0.8, 0.9]))

# the hangar between two beats and on the beat: only the heart and its glow differ
im = cut(read('hangar'), 'hangar') / 255.0
h, w = im.shape[:2]
Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
r = np.clip((im[..., 2] - im[..., 1] * 1.5 - 0.1) * 2.2, 0, 1) * (np.hypot((X / w - 0.5) * 16 / 9, Y / h - 0.295) < 0.22)
g = cv2.GaussianBlur(r, (0, 0), 38)[..., None] * np.float32([0.05, 0.04, 0.5])
r = r[..., None]
save('hangar_lo', (im * (1 - 0.25 * r) + g * 0.15) * 255)
save('hangar_hi', (im * (1 + 0.40 * r) + g * 0.90) * 255)

wren = read('wren')
wren = (wren * np.clip((2345 - np.arange(wren.shape[1])) / 170.0, 0, 1)[None, :, None]).astype(np.uint8)      # the painting stops hard on the right
for n in ('wren', 'wren2'): save(n, cut(wren, n) * np.float32([0.92, 0.86, 0.82]))

maro = read('maro')
for n in ('maro', 'maro2'):
    im = cut(maro, n)
    g = np.clip((im.min(2) / 255 - 0.74) / 0.2, 0, 1)
    g[:, g.shape[1] // 2:] = 0                         # only the blind lens
    g = cv2.GaussianBlur(g, (0, 0), 45)[..., None]
    im = im * np.float32([1.0, 0.92, 0.9])
    save(n, im + g * (0.25 * 255 if n == 'maro' else 0))
    if n == 'maro2':
        low = im.min(2, keepdims=True) / 255      # as much white as it takes to add g to what is there
        a = np.dstack([np.full(im.shape, 255, np.uint8), (np.clip(g * 0.9 / np.maximum(1 - low, 0.02), 0, 1) * 255).astype(np.uint8)])
        Image.fromarray(a).save(os.path.join(OUT, 'glare.webp'), quality=90, exact=True)

im = cut(read('floor'), 'floor')
h, w = im.shape[:2]
Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
save('floor', im * np.clip(np.clip(1 - np.hypot((X / w - 0.66) * 16 / 9, Y / h - 0.42) / 2.2, 0, 1) ** 0.6 * 1.35, 0, 1)[..., None])

# dark corners and a dark foot under the words
Y, X = np.mgrid[0:270, 0:480].astype(np.float32)
X, Y = (X + 0.5) / 480, (Y + 0.5) / 270
s = (1 - 0.35 * np.clip(np.hypot(X - 0.5, Y - 0.5) * 1.5 - 0.35, 0, 1)) * (1 - 0.6 * step(0.72, 0.96, Y))
a = np.zeros((270, 480, 4), np.uint8)
a[..., 3] = ((1 - s) * 255).round()
Image.fromarray(a).save(os.path.join(OUT, 'shade.webp'), lossless=True, exact=True)

# the room tone: a low rumble, eight seconds that join up end to end
SR, N, F = 44100, 44100 * 8, 44100
z = np.random.default_rng(3).standard_normal(N + F)
f = np.fft.rfftfreq(N + F, 1 / SR)
x = np.fft.irfft(np.fft.rfft(z) / np.maximum(f, 20) / (1 + (f / 140) ** 2) * (f > 25), N + F)
k = np.linspace(0, np.pi / 2, F)
x[:F] = x[:F] * np.sin(k) + x[N:N + F] * np.cos(k)
x = x[:N] / np.abs(x[:N]).max() * 0.9
with wave.open(os.path.join(ROOT, 'audio', 'sfx', 'end_room.wav'), 'w') as o:
    o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR)
    o.writeframes((x * 32767).astype(np.int16).tobytes())
print('room rms %.3f' % np.sqrt((x ** 2).mean()))
