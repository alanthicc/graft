#!/usr/bin/env python3
"""The Ossuary's three faces as solid heads (Pat, Dec 26: "the faces twist and smear ... would a blender wire frame help with that? in key places?").
Each mask is a real head shape (a skull's ellipse with brow, nose and chin) that carries its painting, cracks included, and is turned WHOLE to every pose at
8 times the size, then shrunk to art pixels. The hull under it is flat there (ossuary_bank.py, PARTS) and moves by the same amount.
usage: after ossuary_bank.py:  python3 tools/godot/ossuary_heads.py [front painting F.png, for finer eyes and noses]
writes godot/art/side/head_{L,R,C}.png: one row a crack step (0 to 3), one column a pose (-20 to 20), cells of CW x CH, placed by "h" in the bank json"""
import json, os, sys
import cv2, numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'godot'); A = R + '/art/'; B = R + '/data/ossuary_bank.json'
S, CW, CH, P = 8, 48, 56, 20
HEADS = {"L": (96.3, 128.8, 13.4, 21.2, 95.2, 137.0), "R": (156.8, 128.8, 13.4, 21.2, 156.6, 137.0), "C": (126.4, 126.0, 12.6, 17.4, 126.2, 133.5)}      # middle, half width and height, nose tip
DEEP = 11.0                   # px from the ears to the cheeks' front
rgba = lambda k: Image.open(A + k + '.png').convert('RGBA')
def clean(im):      # strands of hair painted on the porcelain: they would turn with the skin and read as scars
    a = np.asarray(im).copy(); yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; c = a[..., :3].astype(int); red = c[..., 0] - c[..., 2] > 45; dull = (c.min(2) < 196) & ~red
    C = (((xx - 126.2) / 11.6) ** 2 + ((yy - 126) / 18) ** 2 < 1) & ((yy < 119) | ((yy < 126) & (np.abs(xx - 126.2) > 9.4)))
    m = cv2.dilate((C & dull).astype('u1'), np.ones((2, 2), 'u1')) & C; a[..., :3] = cv2.inpaint(a[..., :3].copy(), m, 2, cv2.INPAINT_TELEA); return Image.fromarray(a)
base = clean(rgba('bio_sw_b4'))
def up(a, x0, y0): return cv2.resize(a[y0:y0 + CH, x0:x0 + CW], (CW * S, CH * S), interpolation=cv2.INTER_CUBIC)
def main():
    J = json.load(open(B)); J["h"] = {}; hi = cv2.imread(sys.argv[1])[..., ::-1].astype('f4') if len(sys.argv) > 1 else None
    for k, (cx, cy, rx, ry, nx, ny) in HEADS.items():
        x0, y0 = int(round(cx)) - CW // 2, int(round(cy)) - CH // 2; yy, xx = np.mgrid[0:CH * S, 0:CW * S].astype('f4'); X = (xx + .5) / S + x0; Y = (yy + .5) / S + y0
        b = np.asarray(base).astype('f4'); lum = b[..., :3].min(2)
        # the mask's outline: what is porcelain, closed and smoothed, inside the head's ellipse
        e = ((X - cx) / (rx + 1)) ** 2 + ((Y - cy) / (ry + 1)) ** 2; m = (up(lum, x0, y0) > 92) & (e < 1); m = cv2.morphologyEx(m.astype('u1'), cv2.MORPH_CLOSE, cv2.getStructuringElement(2, (61, 61)))
        n, l, st, _ = cv2.connectedComponentsWithStats(m); m = (l == 1 + np.argmax(st[1:, 4])).astype('u1')
        c, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m = np.zeros_like(m); cv2.drawContours(m, c, -1, 1, -1); m = cv2.GaussianBlur(m.astype('f4'), (0, 0), 5) > .5
        # the head: how far out each point stands. The row's own half width sets the round, so the outline is always the edge
        w = np.array([np.ptp(np.nonzero(q)[0]) / 2 + 1 if q.any() else 1 for q in m]) / S; mid = np.array([np.nonzero(q)[0].mean() if q.any() else 0 for q in m]) / S + x0
        w = np.convolve(np.pad(w, 12, 'edge'), np.ones(25) / 25, 'valid'); mid = np.where(m.any(1), mid, cx); mid = np.convolve(np.pad(mid, 20, 'edge'), np.ones(41) / 41, 'valid')
        rho = np.clip(np.abs(X - mid[:, None]) / np.maximum(w[:, None], .5), 0, 1); z = DEEP * np.sqrt(np.clip(1 - rho ** 2.2, 0, 1)) * np.sqrt(np.clip(1 - ((Y - cy) / (ry + 4)) ** 4, 0, 1))
        ridge = np.clip((Y - (ny - 11)) / 11, 0, 1) * np.clip((ny + 1.6 - Y) / 1.6, 0, 1); z += 2.6 * ridge * np.exp(-((X - nx) / 1.5) ** 2)
        z += .9 * np.exp(-((X - nx) / 3) ** 2 - ((Y - ny - 4.2) / 2) ** 2); z = cv2.GaussianBlur(z.astype('f4'), (0, 0), 3)
        sheet = np.zeros((4 * CH, (2 * P + 1) * CW, 4), 'u1'); fine = 0
        if hi is not None:
            q = cv2.GaussianBlur(cv2.remap(hi, (X + 43) / .264, Y / .264, cv2.INTER_CUBIC), (0, 0), 1.0); q = q.mean(2); low = up(cv2.resize(q, (CW, CH), interpolation=cv2.INTER_AREA), 0, 0); fine = np.clip((q - low), -45, 45)[..., None]
        for lv in range(4):
            im = base.copy()
            if lv: im.alpha_composite(rgba(f'bio_os_face_{k}{lv}'))
            g = np.asarray(im).astype('f4'); same = (np.abs(g - b).max(2) < 1).astype('f4'); same *= (np.abs(b - np.asarray(rgba('bio_sw_b4')).astype('f4')).max(2) < 1); t = up(g[..., :3], x0, y0) + fine * up(same, x0, y0).clip(0, 1)[..., None]
            for p in range(-P, P + 1):
                a = np.radians(p); d = J["f"][k][str(p)] if p else 0.0
                x = mid[:, None] + (X - mid[:, None]) * np.cos(a) + z * np.sin(a) + d; sx = (x - x0) * S - .5; nl = np.clip(1 + .22 * np.sin(a) * (-(X - cx) / rx), .8, 1.1)
                O = np.zeros((CH * S, CW * S, 4), 'f4'); col = np.arange(CW * S)
                for r in np.nonzero(m.any(1))[0]:
                    q = np.nonzero(m[r])[0]; v = sx[r, q]
                    # nearest surface first: walk the strip, keep only what is not behind something already in front
                    keep = v >= np.maximum.accumulate(v) - 1e-3 if p >= 0 else v <= np.minimum.accumulate(v[::-1])[::-1] + 1e-3
                    vv, qq = v[keep], q[keep]; o = np.argsort(vv); s = np.interp(col, vv[o], qq[o], left=-1, right=-1); g2 = s >= 0
                    i = s[g2].astype(int); f = (s[g2] - i)[:, None]; j = np.minimum(i + 1, CW * S - 1); O[r, g2, :3] = (t[r, i] * (1 - f) + t[r, j] * f) * nl[r, i][:, None]; O[r, g2, 3] = 1
                O[..., :3] *= O[..., 3:]; o = cv2.resize(O, (CW, CH), interpolation=cv2.INTER_AREA); al = o[..., 3]; rgb = o[..., :3] / np.maximum(al[..., None], 1e-3)
                sheet[lv * CH:(lv + 1) * CH, (p + P) * CW:(p + P + 1) * CW] = np.dstack([rgb.clip(0, 255), np.where(al > .5, 255, 0)]).astype('u1')
        Image.fromarray(sheet).save(A + f'side/head_{k}.png'); J["h"][k] = [x0, y0]
    json.dump(J, open(B, 'w'), separators=(',', ':'))
main()
