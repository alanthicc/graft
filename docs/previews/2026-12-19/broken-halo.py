# Motion study: "The Broken Halo", the Admiral's last stand (note 27). Preview only, not game code.
import math
from PIL import Image, ImageDraw
W, H, FPS, SECS = 360, 640, 20, 14
HX, HY = 180, 200
PX, PY = 180, 560
bul = []   # dict: x y a spd turn kind t hang
ev = []
def at(t, fn): ev.append((t, fn))
def shot(t, a, spd, kind, turn=0.0, hang=None):
    bul.append(dict(x=HX, y=HY, a=a, spd=spd, turn=turn, kind=kind, t=t, hang=hang, last=t))
# 1 BLOOM: 8 petal streams; odd petals curl clockwise, even counter-clockwise, so they weave a lattice of petals
def bloom(t0, rot, k):
    for j in range(16):
        t = t0 + j * 0.07 / k
        for p in range(8):
            a = rot + p * math.pi / 4
            at(t, lambda t=t, a=a, p=p: shot(t, a, 120 * k, 'rice', turn=(0.85 if p % 2 else -0.85)))
# 2 HALO: a ring of 32 seeds flies out, stops as a halo round the heart, then breaks: it falls in two arcs with a gap
def halo(t0, gap, k):
    for i in range(32):
        a = i * math.tau / 32
        at(t0, lambda a=a, t=t0: shot(t, a, 190, 'seed', hang=(1.0, 0.9 / k, gap)))
# 3 the red spear: aimed, slow, it moves you off your line
def spear(t0, k):
    a = math.atan2(PY - HY, PX - HX)
    at(t0, lambda t=t0: shot(t, a, 170 * k, 'red'))
t = 0.4
plan = [(0.0, 0.0, False), (0.4, 0.9, False), (-0.3, -0.8, True), (0.7, 1.2, True)]
for rot, gap, low in plan:
    k = 1.25 if low else 1.0
    bloom(t, rot, k)
    halo(t + 1.3 / k, math.pi / 2 + gap, k)
    spear(t + 2.6 / k, k)
    t += 3.4 / k
ev.sort(key=lambda e: e[0])
frames = []; ei = 0; dt = 1.0 / FPS
for f in range(FPS * SECS):
    tt = f * dt
    while ei < len(ev) and ev[ei][0] <= tt: ev[ei][1](); ei += 1
    im = Image.new('RGB', (W, H), (6, 5, 12)); d = ImageDraw.Draw(im)
    d.ellipse((HX-26, HY-26, HX+26, HY+26), fill=(120, 30, 46), outline=(220, 190, 170))
    d.polygon([(PX, PY-12), (PX-9, PY+10), (PX+9, PY+10)], fill=(210, 214, 224))
    keep = []
    for b in bul:
        if b['t'] > tt: keep.append(b); continue
        age = tt - b['t']
        if b['hang']:
            out_t, hold, gap = b['hang']
            if age < out_t: b['spd'] = 190 * (1 - age / out_t) + 5
            elif age < out_t + hold: b['spd'] = 0
            else:
                if not b.get('broke'):
                    b['broke'] = True
                    dg = (b['a'] - gap + math.pi) % math.tau - math.pi
                    if abs(dg) < 0.5: b['dead'] = True
                    b['a'] = math.pi / 2 + (0.35 if dg > 0 else -0.35) * (1 if abs(dg) < math.pi / 2 else -1)
                    b['spd'] = 85
        if b.get('dead'): continue
        b['a'] += b['turn'] * dt
        b['x'] += math.cos(b['a']) * b['spd'] * dt; b['y'] += math.sin(b['a']) * b['spd'] * dt
        x, y = b['x'], b['y']
        if not (-20 < x < W + 20 and -20 < y < H + 20): continue
        keep.append(b)
        if b['kind'] == 'rice':
            dx, dy = math.cos(b['a']) * 3.5, math.sin(b['a']) * 3.5
            d.line((x-dx, y-dy, x+dx, y+dy), fill=(255, 120, 190), width=3)
        elif b['kind'] == 'seed':
            d.ellipse((x-4, y-4, x+4, y+4), fill=(255, 90, 170), outline=(255, 220, 240))
        else:
            for q in range(4):
                qx = x - math.cos(b['a']) * q * 7; qy = y - math.sin(b['a']) * q * 7
                d.ellipse((qx-3, qy-3, qx+3, qy+3), fill=(255, 50, 50))
    bul[:] = keep
    d.text((8, 8), 'THE BROKEN HALO  (preview, not in game)  t=%.1f' % tt, fill=(200, 190, 180))
    if tt >= 0.4 + 6.8: d.text((8, 22), 'LOW HEALTH: same shapes, faster', fill=(255, 140, 150))
    frames.append(im)
frames[0].save('/tmp/halo/broken-halo.gif', save_all=True, append_images=frames[1:], duration=1000 // FPS, loop=0)
for i, fi in enumerate((24, 40, 52, 62, 74, 92)):
    pass
sheet = Image.new('RGB', (180 * 6, 320))
for i, fi in enumerate((20, 34, 46, 56, 66, 80)): sheet.paste(frames[fi].resize((180, 320)), (i * 180, 0))
sheet.save('/tmp/halo/sheet2.png')
print(len(frames))
