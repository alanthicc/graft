#!/usr/bin/env python3
"""The Spear, all three looks Pat approved on Dec 31 (docs/high-orbit-art-lock/spear-approved.png on
chatgpt/high-orbit-art-lock, 03798f13): MILITARY (m), A (a, stretched jaw) and B (b, twisted spine). HO-S01, Claude, Jan 1.
Each ship is cut from the sheet as painted (no repaint), brought to game size once, and its turning frames are the same
pixels laid on a height map and rolled about the flight axis, as roll_bank.py does, but at three times game size so the
plates stay sharp. Writes godot/art/bio_sp{m,a,b}_k0..6.png (k3 is level) and the manifest.
  python3 tools/godot/spear_v2.py SHEET.png [--preview out.png]
Afterwards: normal_maps.py for the new keys, and tools/art/fx/blasts/bake.py points for the explosion."""
import hashlib, json, os, sys
import cv2, numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); ART = os.path.join(ROOT, 'godot', 'art')
SHA = '803b3fabe1b27740cfb83abf60d3dc9bf2644b79ccf5d76c13a25545be7e0a9d'
TALL = 138                 # art px, engine tops to the mouth of the long gun
CW, CH = 82, 226           # the cell. The long gun's mouth sits 66 px under its centre, where the old Spear's did
NOSE = CH // 2 + 66
K = 3                      # worked at three times game size
DEG = 34
LIGHT = np.array([-.42, -.55, .72]); LIGHT /= np.linalg.norm(LIGHT)

def cut(rgb, x0, x1):
    """one ship off the dark card: what the card's own colour can reach from outside is card, and so are the windows"""
    a = rgb[60:1010, x0:x1].astype(np.int32)
    card = np.median(a[:20].reshape(-1, 3), 0)
    near = (np.abs(a - card).max(2) <= 7)
    n, lab, st, _ = cv2.connectedComponentsWithStats(near.astype(np.uint8), connectivity=4)
    bg = np.zeros(near.shape, bool)
    for q in range(1, n):
        x, y, w, h, s = st[q]
        if x == 0 or y == 0 or x + w == near.shape[1] or s > 1200: bg |= lab == q
    m = ~bg
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    m = lab == (1 + np.argmax(st[1:, 4]))
    ys, xs = np.nonzero(m)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1].astype(np.float32), m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def work(a, m):
    """to K times game size on a K times cell"""
    s = TALL * K / a.shape[0]; w = round(a.shape[1] * s); h = TALL * K
    al = cv2.resize(m.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA)
    c = cv2.resize(a * m[..., None], (w, h), interpolation=cv2.INTER_AREA) / np.maximum(al, .02)[..., None]
    C = np.zeros((CH * K, CW * K, 3), np.float32); M = np.zeros((CH * K, CW * K), np.float32)
    # the long gun is the axis it rolls about, so that is what gets centred
    low = np.nonzero(al[-30 * K:].max(0) > .5)[0]; ax = (low.min() + low.max()) / 2
    X = int(round(CW * K / 2 - ax)); Y = NOSE * K - h
    C[Y:Y + h, X:X + w] = np.clip(c, 0, 255); M[Y:Y + h, X:X + w] = al
    return C, M > .5

def height(C, m):
    """a rounded body, its guns, engines and plates standing off it; art px"""
    d = cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5) / K
    xx = (np.arange(CW * K) + .5) / K - CW / 2
    hw = np.array([np.abs(xx[r]).max() if r.any() else 0 for r in m]); hw = cv2.GaussianBlur(hw[:, None].astype(np.float32), (1, 0), 0, sigmaY=6 * K)[:, 0] if False else cv2.blur(hw[:, None].astype(np.float32), (1, 8 * K + 1))[:, 0]
    X = xx[None] / np.maximum(hw[:, None], 1)
    z = np.sqrt(np.clip(1 - X * X, 0, 1)) * np.minimum(hw[:, None] * .5 + 4, 17)
    z = z * .75 + 7 * np.clip(d / 7, 0, 1) ** .6
    lum = C.mean(2); rel = cv2.GaussianBlur(lum, (0, 0), 1.0 * K) - cv2.GaussianBlur(lum, (0, 0), 6 * K)
    z += np.clip(rel / 40, -1, 1) * 1.6 * np.clip((d - 1) / 4, 0, 1)
    f = m.astype(np.float32); z = cv2.GaussianBlur((z * f).astype(np.float32), (0, 0), 1.6 * K) / np.maximum(cv2.GaussianBlur(f, (0, 0), 1.6 * K), .02)
    return z * m

def roll(C, m, z, deg):
    a = np.radians(deg); ca, sa = np.cos(a), np.sin(a); S = 2; P = CW * K * S
    gy, gx = np.gradient(cv2.GaussianBlur(z, (0, 0), 1.2 * K) * K); n = np.dstack([-gx, -gy, np.ones_like(z)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    n2 = np.dstack([n[..., 0] * ca + n[..., 2] * sa, n[..., 1], -n[..., 0] * sa + n[..., 2] * ca])
    sh = np.clip(1 + .8 * (np.clip(n2 @ LIGHT, 0, 1) - np.clip(n @ LIGHT, 0, 1)), .55, 1.25)
    H = CH * K; x = (np.arange(CW * K) + .5) / K - CW / 2
    up = lambda q, i: cv2.resize(q, (P, H), interpolation=i)
    Z = up(z.astype(np.float32), 1); Mm = up(m.astype(np.uint8), 0) > 0; Cc = up((C * sh[..., None]).astype(np.float32), 1)
    X = np.broadcast_to((np.arange(P) + .5) / (K * S) - CW / 2, (H, P))
    X2 = X * ca + (Z - 8) * sa; D = -X * sa + Z * ca; X2 = X2 * (1 + D / 420)
    px = np.round((X2 + CW / 2) * K * S - .5).astype(int)
    YY, XX = np.nonzero(Mm); o = np.argsort(D[YY, XX]); YY, XX = YY[o], XX[o]
    buf = np.zeros((H, P, 3), np.float32); cov = np.zeros((H, P), np.uint8)
    for dx in (1, 0):
        q = np.clip(px[YY, XX] + dx, 0, P - 1); buf[YY, q] = Cc[YY, XX]; cov[YY, q] = 1
    full = cv2.morphologyEx(cov, cv2.MORPH_CLOSE, np.ones((3, 9), np.uint8)); hole = (full > 0) & (cov == 0)
    nb = cv2.blur(cov.astype(np.float32), (9, 3)); fill = cv2.blur(buf * cov[..., None], (9, 3)) / np.maximum(nb, .01)[..., None]
    buf[hole] = fill[hole] * .8
    c = cv2.resize(full.astype(np.float32), (CW * K, H), interpolation=cv2.INTER_AREA)
    b = cv2.resize(buf * full[..., None], (CW * K, H), interpolation=cv2.INTER_AREA) / np.maximum(c, .02)[..., None]
    return b, c > .5

def finish(C, m):
    """down to game pixels: hard edge, a dark rim one pixel wide like the fleet's, and the plate lines kept crisp"""
    f = m.astype(np.float32); al = cv2.resize(f, (CW, CH), interpolation=cv2.INTER_AREA)
    c = cv2.resize(C * f[..., None], (CW, CH), interpolation=cv2.INTER_AREA) / np.maximum(al, .02)[..., None]
    a = al >= .5
    soft = cv2.GaussianBlur(c * a[..., None], (0, 0), 1.1) / np.maximum(cv2.GaussianBlur(a.astype(np.float32), (0, 0), 1.1), .05)[..., None]
    c = c + .75 * (c - soft)
    c = 255 * np.clip(c / 255, 0, 1) ** .84 * 1.08      # the painting is lit for a dark page: up to where the fleet sits in space
    n, lab, st, _ = cv2.connectedComponentsWithStats(a.astype(np.uint8), connectivity=8)
    for q in range(1, n):
        if st[q, 4] < 12: a[lab == q] = False
    edge = a & ~(cv2.erode(a.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0)
    c[edge] = c[edge] * .5 + 6
    return np.dstack([np.clip(c, 0, 255), a * 255.]).astype(np.uint8)

def main():
    raw = open(sys.argv[1], 'rb').read()
    assert hashlib.sha256(raw).hexdigest() == SHA, 'not the sheet Pat approved'
    rgb = np.asarray(Image.open(sys.argv[1]).convert('RGB'))
    mp = os.path.join(ART, 'manifest.json'); man = json.load(open(mp)); rows = []
    for v, x0, x1 in (('m', 20, 505), ('a', 520, 1015), ('b', 1030, 1520)):
        C, m = work(*cut(rgb, x0, x1)); z = height(C, m); row = []
        for i, k in enumerate((-1, -.66, -.33, 0, .33, .66, 1)):
            im = finish(C, m) if k == 0 else finish(*roll(C, m, z, DEG * k))
            Image.fromarray(im).save(os.path.join(ART, f'bio_sp{v}_k{i}.png')); row.append(im)
            man[f'bio_sp{v}_k{i}'] = {'h': float(CH), 'px': 0.0, 'py': 0.0, 'w': float(CW)}
        rows.append(np.hstack(row))
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True) if open(mp).read(3) == '{\n ' else json.dump(man, open(mp, 'w'), separators=(',', ':'), sort_keys=True)
    if '--preview' in sys.argv:
        s = np.vstack([r[28:184] for r in rows]); p = Image.new('RGBA', (s.shape[1], s.shape[0]), (18, 24, 44, 255)); p.alpha_composite(Image.fromarray(s)); p.resize((p.width * 2, p.height * 2), 0).save(sys.argv[sys.argv.index('--preview') + 1])
main()
