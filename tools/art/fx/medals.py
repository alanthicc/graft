# GRAFT v35: the medals as hand-shaded pixel sprites: a thick hexagonal coin on a ribbon, turning on its axis in
# 16 frames. Each pixel is worked out from the coin's real shape (front face, back face and the rim between them),
# so the rim shows as a band of metal as it turns edge-on. The face has a bevelled edge, a groove and a raised
# star, lit from the upper left and cut to a few flat tones per metal with a dark ink outline; a hot white streak
# sweeps across the face as it turns toward you.
# 36 x 48 pixels (half a game unit each, so 18 x 24 units like the old baked medal), three metals.
#   python3 tools/art/fx/medals.py [outdir]     (default: art/pixel, md_<tier>_<k>.png + manifest)
import json, math, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
W, H, SPIN = 36, 48, 16
CX, CY = 18, 25

def hx(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
INK = hx('#0c0e12')
# per metal: deep, dark, mid, light, bright, the ribbon and its stripe
METAL = [  # bronze, silver, gold (the game's MEDAL colours, widened into ramps)
    dict(ramp=['#3e1a08', '#6e3210', '#a8521c', '#e07e34', '#f8b070', '#ffe0b8'], rib='#2f9a52', ribL='#7fd29a', ribD='#1a5a30'),
    dict(ramp=['#2a323e', '#4c5868', '#7c8a9c', '#b4c2d2', '#e4edf6', '#ffffff'], rib='#2f74d8', ribL='#8ab4f0', ribD='#1a4280'),
    dict(ramp=['#4a2a04', '#8a5208', '#c88a10', '#f4bc1c', '#ffe060', '#fffbd8'], rib='#e0283e', ribL='#f88a98', ribD='#82141e'),
]
L = np.array([-0.55, -0.62, 0.56]); L /= np.linalg.norm(L)
BAYER = np.array([[0, 2], [3, 1]]) / 4.0

def hex_hw(y, R):
    ay = abs(y)
    if ay > R: return -1
    return 0.866 * R if ay <= R / 2 else 0.866 * R * (R - ay) / (R / 2)

def edge_dist(u, y, R):
    """distance in from the hexagon's edge (pointy top), and the outward normal of the nearest side"""
    best, bn = 1e9, (0, -1)
    for i in range(6):
        a = math.radians(-60 + i * 60)  # side normals of a pointy-top hexagon: +-30, +-90, +-150 degrees
        a = math.radians(30 + i * 60)
        nx, ny = math.cos(a), math.sin(a)
        d = 0.866 * R - (u * nx + y * ny)
        if d < best: best, bn = d, (nx, ny)
    return best, bn

def star(u, y, r0, r1, n=5, rot=-math.pi / 2):
    """signed distance-ish inside a five-point star: >0 inside"""
    a = math.atan2(y, u) - rot; r = math.hypot(u, y)
    seg = math.pi / n; k = (a % (2 * seg)) - seg
    # radius of the star's outline at this angle, straight lines between tips and notches
    t = abs(k) / seg
    edge = r0 * r1 / (r1 * (1 - t) + r0 * t) if False else r0 + (r1 - r0) * t
    return edge - r

def face_light(u, y, R, front, tier):
    """normal of the coin face at local (u, y): bevel, groove, star"""
    d, (nx, ny) = edge_dist(u, y, R)
    hn = np.array([0.0, 0.0, 1.0]); tone_bias = 0
    if d < 2.0:            # bevel sloping out to the rim
        hn = np.array([nx * 0.8, ny * 0.8, 0.6])
    elif 2.9 < d < 3.9:    # a cut groove: one pixel of shadow inside the bevel
        tone_bias = -0.3
    if front:
        sr = star(u, y + 0.3, 0.24 * R, 0.6 * R)
        if sr > 0:
            # raised star: each point's two facets lean away from its ridge
            a = math.atan2(y + 0.3, u) + math.pi / 2; seg = math.pi / 5; k = (a % (2 * seg)) - seg
            ang = math.atan2(y + 0.3, u) + (0.9 if k > 0 else -0.9)
            hn = np.array([math.cos(ang) * 0.55, math.sin(ang) * 0.55, 0.75]); tone_bias = 0.05
        elif sr > -0.9: hn = np.array([0.0, 0.0, 1.0]); tone_bias = -0.3  # the shadow line around the star
    else:
        r = math.hypot(u, y)
        if abs(r - 0.36 * R) < 0.8: hn = np.array([-u / (r + 1e-6) * 0.5, -y / (r + 1e-6) * 0.5, 0.8])
        if r < 1.6: hn = np.array([u / 2, y / 2, 0.8])
    return hn / np.linalg.norm(hn), tone_bias

def frame(tier, k):
    M = METAL[tier]; ramp = [hx(c) for c in M['ramp']]
    R = (5.4 + tier * 0.7) * 2; T = 4.0
    a = k / SPIN * 2 * math.pi; c, s = math.cos(a), math.sin(a)
    img = np.zeros((H, W, 4), np.uint8); mat = np.zeros((H, W), np.int8)
    def put(x, y, col): img[y, x, :3] = col; img[y, x, 3] = 255
    # ribbon: always face on, two tails meeting at a little loop above the top point
    rt = int(round(CY - R - 1)); top = rt - 8
    for y in range(top, rt + 1):
        for x in range(CX - 6, CX + 6):
            dx = x - CX + 0.5
            if y >= rt - 1 and abs(dx) > 2: continue
            if abs(dx) <= 0.5: col = hx(M['ribD'])
            else:
                lx = abs(dx) - 0.5
                col = hx(M['ribL']) if lx < 1.2 else hx(M['rib'])
                if lx > 4.0: col = hx(M['ribD'])
            # the tails fold slightly toward the knot
            if y > top + 5 and abs(dx) > 6 - (y - top - 5) * 1.5: continue
            put(x, y, col); mat[y, x] = 3
    # the loop and knot
    for y in range(rt - 2, rt + 2):
        for x in range(CX - 2, CX + 2):
            put(x, y, ramp[3] if (x - CX) < 0 and y < rt else ramp[2]); mat[y, x] = 3
    put(CX - 2, rt - 2, ramp[4])
    # the coin
    for y in range(H):
        for x in range(W):
            px, py = x + 0.5 - CX, y + 0.5 - CY
            hw = hex_hw(py, R)
            if hw < 0: continue
            ac = abs(c)
            fx0 = T / 2 * s  # where the front face's centre lands
            bx0 = -T / 2 * s
            inF = abs(px - fx0) <= hw * ac
            inB = abs(px - bx0) <= hw * ac
            if c >= 0 and inF and ac > 0.06:
                u = (px - fx0) / c; front = True
            elif c < 0 and inB and ac > 0.06:
                u = (px - bx0) / c; front = False
            else:
                lo = min(fx0, bx0) - hw * ac; hi_ = max(fx0, bx0) + hw * ac
                if lo - 0.01 <= px <= hi_ + 0.01:
                    # the rim: a band of metal; lit on the side that faces left
                    side = -1 if px < (fx0 + bx0) / 2 else 1
                    v = 0.55 - 0.35 * side * (1 if abs(s) > 0.1 else 0) - 0.18 * (py / R)
                    v += (BAYER[y % 2, x % 2] - 0.4) * 0.12
                    ti = int(np.clip(round(v * 4), 0, 4))
                    put(x, y, ramp[ti]); mat[y, x] = 2
                continue
            n, bias = face_light(u, py, R, front, tier)
            # rotate the face normal into view (turning about the vertical axis)
            nx, ny, nz = n
            if not front: nx = -nx
            sn = np.array([nx * c + nz * s if front else nx * abs(c) - nz * s, ny, abs(-nx * s + nz * c)])
            lam = max(0.0, float(sn @ L))
            v = 0.12 + 0.9 * lam + bias - (0 if front else 0.12) - 0.1 * (py / R)
            # the hot streak that sweeps across the face as it turns toward you
            streak = u * 0.7 + py * 0.7 + s * R * 2.2
            spec = front and abs(streak + R * 0.55) < 0.8 and edge_dist(u, py, R)[0] > 2.0 and star(u, py + 0.3, 0.24 * R, 0.6 * R) < -0.9
            ti = int(np.clip(round(v * 4.6), 0, 5))
            col = ramp[ti]
            if spec: col = ramp[5] if ti >= 3 else ramp[4]
            put(x, y, col); mat[y, x] = 1
    # the line where the face meets the rim reads as a dark crease
    for y in range(H):
        for x in range(W):
            if mat[y, x] == 1:
                for dx in (-1, 1):
                    if 0 <= x + dx < W and mat[y, x + dx] == 2 and abs(c) < 0.97: img[y, x, :3] = ramp[1]; break
    # the ink outline round everything
    a_ = img[:, :, 3] > 0
    edge = np.zeros_like(a_)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        edge |= ~a_ & np.roll(np.roll(a_, dy, 0), dx, 1)
    img[edge, :3] = INK; img[edge, 3] = 255
    # a tiny twinkle on the bevel's upper-left corner when face on
    if c > 0.85:
        tx, ty = int(CX - R * 0.45 * c + T / 2 * s), int(CY - R * 0.62)
        if img[ty, tx, 3]: img[ty, tx, :3] = (255, 255, 255)
    return img

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'art', 'pixel')
    man_p = os.path.join(ROOT, 'art', 'pixel', 'manifest.json'); man = json.load(open(man_p)) if out.endswith('pixel') else None
    for tier in range(3):
        for k in range(SPIN):
            Image.fromarray(frame(tier, k), 'RGBA').save(os.path.join(out, f'md_{tier}_{k}.png'))
            if man is not None: man[f'md_{tier}_{k}'] = {'w': W / 2, 'h': H / 2, 'px': 0, 'py': 0}
    if man is not None: json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
    print('wrote medals to', out)
