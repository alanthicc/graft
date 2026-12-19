# Motion study: "Crossing Lanes", the Admiral's broadside (notes 26/27, Muse's draft on #17).
# Preview only, not game code. The decision is which lane, not how dense: the two gun rows of the
# flank section alternate diagonal pink streams that interleave into one travelling corridor, and
# one slow telegraphed red lance per phrase forces a lane change. Mirrors when he crosses.
import math, os
from PIL import Image, ImageDraw
W, H, FPS, SECS = 360, 640, 20, 12
PY_ = 560
bul = []   # dict: x y a spd kind t
ev = []
def at(t, fn): ev.append((t, fn))
def shot(t, x, y, a, spd, kind):
    bul.append(dict(x=x, y=y, a=a, spd=spd, kind=kind, t=t))
# one phrase from one flank: side=-1 port guns on the left firing down-right, +1 mirrored.
# Rows alternate every 0.38 s; each burst is 7 rice fanned 0.07 apart around a base angle that
# walks across the phrase, so successive bursts interleave and the clear corridor travels with it.
def phrase(t0, side):
    gx = 62 if side < 0 else W - 62
    for burst in range(11):
        t = t0 + burst * 0.38
        row_y = 150 if burst % 2 == 0 else 292
        walk = -0.36 + 0.072 * burst          # base angle walks toward vertical, then past it
        base = math.pi / 2 + side * (0.62 + walk)
        for j in range(-3, 4):
            a = base + j * 0.07
            at(t, lambda t=t, x=gx, y=row_y, a=a: shot(t, x, y, a, 122, 'rice'))
    # the red lance: 0.7 s telegraph (drawn), then one slow aimed spear at the player's lane
    lt = t0 + 2.0
    px = player_x(lt + 0.7)
    a = math.atan2(PY_ - 220, px - gx)
    at(lt + 0.7, lambda t=lt + 0.7, x=gx, a=a: shot(t, x, 220, a, 215, 'red'))
    return lt
def player_x(t):
    # the preview pilot rides the travelling corridor, then changes lane for the lance
    ph = t % 6.0
    side = -1 if t < 6.0 else 1
    base = 180 + side * (-95 + 31 * min(ph, 4.05))
    if 2.7 < ph < 3.6: base += side * 62 * math.sin((ph - 2.7) / 0.9 * math.pi)
    return max(36, min(W - 36, base))
lances = [phrase(0.4, -1), phrase(6.4, 1)]
ev.sort(key=lambda e: e[0])
frames = []; ei = 0; dt = 1.0 / FPS
for f in range(FPS * SECS):
    tt = f * dt
    while ei < len(ev) and ev[ei][0] <= tt: ev[ei][1](); ei += 1
    im = Image.new('RGB', (W, H), (6, 5, 12)); d = ImageDraw.Draw(im)
    side = -1 if tt < 6.0 else 1
    gx = 62 if side < 0 else W - 62
    # the flank section: a hull slab with the bay (upper) and battery (lower) gun rows
    d.rectangle((0 if side < 0 else W - 118, 60, 118 if side < 0 else W, 380), fill=(52, 48, 58), outline=(150, 140, 130))
    for gy in (150, 292):
        d.ellipse((gx - 13, gy - 13, gx + 13, gy + 13), fill=(120, 30, 46), outline=(220, 190, 170))
    d.ellipse((gx - 9, 211, gx + 9, 229), fill=(90, 24, 38), outline=(220, 190, 170))
    px = player_x(tt)
    for lt in lances:   # lance telegraph
        if lt <= tt < lt + 0.7:
            d.line((gx, 220, player_x(lt + 0.7), PY_), fill=(120, 30, 30), width=1)
    d.polygon([(px, PY_ - 12), (px - 9, PY_ + 10), (px + 9, PY_ + 10)], fill=(210, 214, 224))
    keep = []
    for b in bul:
        if b['t'] > tt: keep.append(b); continue
        b['x'] += math.cos(b['a']) * b['spd'] * dt; b['y'] += math.sin(b['a']) * b['spd'] * dt
        x, y = b['x'], b['y']
        if not (-20 < x < W + 20 and -20 < y < H + 20): continue
        keep.append(b)
        if b['kind'] == 'rice':
            dx, dy = math.cos(b['a']) * 3.5, math.sin(b['a']) * 3.5
            d.line((x - dx, y - dy, x + dx, y + dy), fill=(255, 120, 190), width=3)
        else:
            for q in range(4):
                qx = x - math.cos(b['a']) * q * 7; qy = y - math.sin(b['a']) * q * 7
                d.ellipse((qx - 3, qy - 3, qx + 3, qy + 3), fill=(255, 50, 50))
    bul[:] = keep
    d.text((8, 8), 'CROSSING LANES  (preview, not in game)  t=%.1f' % tt, fill=(200, 190, 180))
    d.text((8, 22), 'PORT BROADSIDE' if side < 0 else 'STARBOARD BROADSIDE (mirrored)', fill=(255, 170, 200))
    frames.append(im)
os.makedirs('/tmp/crossing-lanes', exist_ok=True)
frames[0].save('/tmp/crossing-lanes/crossing-lanes.gif', save_all=True, append_images=frames[1:], duration=1000 // FPS, loop=0)
sheet = Image.new('RGB', (180 * 6, 320))
for i, fi in enumerate((30, 58, 86, 130, 168, 210)): sheet.paste(frames[fi].resize((180, 320)), (i * 180, 0))
sheet.save('/tmp/crossing-lanes/crossing-lanes-sheet.png')
print(len(frames))
