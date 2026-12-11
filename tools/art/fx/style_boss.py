"""Gunship family boss battleship (Dec 11, Pat: "Clean it up").

Pat's Gemini crescent battleship (art/gen/family_boss_gemini_v1.png) is drawn in 4 px blocks:
one block = one art pixel (body 252x210, four separate turret heads 28x30). Same snaps as the gunship
(tools/art/fx/style_gunship.py): steel to grey/steel_blue, flesh to the darker flesh steps, lights and the
eye to amber below pickup gold. Lights + eye go to a glow mask; five stepped blue flames on the rear nozzles.
Usage: python3 tools/art/fx/style_boss.py OUTDIR
"""
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import onramps as o
from style_gunship import snap, flame

SRC = 'art/gen/family_boss_gemini_v1.png'
B = 4
SOCKETS = [(35, 94), (61, 123), (218, 94), (191, 123)]   # body coords, turret dome centre goes here

def blocks():
    a = np.asarray(Image.open(SRC).convert('RGB')).astype(float); n = a.shape[0] // B
    b = np.median(a.reshape(n, B, n, B, 3)[:, 1:3, :, 1:3].transpose(0, 2, 1, 3, 4).reshape(n, n, 4, 3), axis=2)
    bg = (np.minimum(b[..., 0], b[..., 2]) - b[..., 1]) > 100
    return b, bg

def finish(b, bg):
    R, G, Bl = b[..., 0], b[..., 1], b[..., 2]
    warm = (R - Bl > 25) & ~bg
    light = warm & (G > 0.45 * R) & (R > 130) & (G - Bl > 30)    # orange/yellow only: veins stay flesh
    flesh = warm & ~light
    steel = ~bg & ~warm
    out = np.zeros(b.shape[:2] + (4,), np.uint8); out[~bg, 3] = 255
    out[steel, :3] = snap(b[steel], o.FAM['grey'] + o.FAM['steel_blue'])
    if flesh.any(): out[flesh, :3] = snap(b[flesh] * 0.8, o.FAM['flesh'][:10])   # a step darker: Gemini's dusty wine reads loud on this ramp
    if light.any(): out[light, :3] = snap(b[light] * np.array([1.0, 1.05, 0.9]), o.FAM['amber'][2:11])
    # edge pixels left over from the magenta background: drop lone ones, snap the rest dark
    glow = np.zeros_like(out); glow[light] = out[light]
    return out, glow

def crop(m):
    ys, xs = np.nonzero(m[..., 3]); return (ys.min(), ys.max() + 1, xs.min(), xs.max() + 1)

def cut():
    b, bg = blocks()
    body_b, body_bg = b[:222], bg[:222]
    out, glow = finish(body_b, body_bg)
    y0, y1, x0, x1 = crop(out); out, glow = out[y0:y1, x0:x1], glow[y0:y1, x0:x1]
    turrets = []
    tb, tbg = b[222:], bg[222:]
    cols = (~tbg).any(0); x = 0
    while x < len(cols):
        if cols[x]:
            s = x
            while x < len(cols) and cols[x]: x += 1
            t, _ = finish(tb[:, s:x], tbg[:, s:x]); ty0, ty1, _, _ = crop(t); turrets.append(Image.fromarray(t[ty0:ty1], 'RGBA'))
        x += 1
    return Image.fromarray(out, 'RGBA'), Image.fromarray(glow, 'RGBA'), turrets

def nozzles(ship):
    # rear engines: solid runs on the row just below the nozzle tops, between the two horns
    m = np.asarray(ship)[..., 3] > 0; W = m.shape[1]; row = m[27]; runs, x = [], 0
    while x < W:
        if row[x]:
            s = x
            while x < W and row[x]: x += 1
            runs.append((s, x))
        x += 1
    runs = runs[1:-1]                                 # drop the horns
    # the middle runs are one merged band: find nozzle tops column by column instead
    tops = [int(np.argmax(m[:, c])) for c in range(W)]
    x0, x1 = runs[0][0], runs[-1][1]
    peaks, c = [], x0
    while c < x1:
        if tops[c] < 27:
            s = c; t = tops[c]
            while c < x1 and tops[c] < 27: c += 1
            peaks.append(((s + c) // 2, min(tops[s:c])))
        c += 1
    return peaks

def flames(ship):
    peaks = nozzles(ship); frames = []
    for L in (12, 9):
        f = Image.new('RGBA', (ship.width, ship.height + L))
        for cx, top in peaks:
            fl = flame(L + 3, 12); f.alpha_composite(fl, (cx - 6, L + top + 3 - fl.height))
        frames.append(f)
    return frames, peaks

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/bship'; os.makedirs(out, exist_ok=True)
    ship, glow, turrets = cut()
    ship.save(out + '/bship.png'); glow.save(out + '/bship_glow.png')
    for i, t in enumerate(turrets): t.save(out + '/bship_tur%d.png' % i)
    fr, peaks = flames(ship)
    for i, f in enumerate(fr): f.save(out + '/bship_fl%d.png' % i)
    cs = {tuple(p[:3]) for p in np.asarray(ship).reshape(-1, 4) if p[3]}
    print('size', ship.size, 'colours', len(cs), 'turrets', [t.size for t in turrets], 'nozzles', peaks)
