# Motion study: "Scissor Bloom", the Admiral's armour break (notes 26/27, Muse's draft on #17).
# Preview only, not game code. Mirrored curving fans unfurl from the bared chest and weave through
# each other while two pink lasers sweep shut like scissors; the escape window is centre-bottom,
# guaranteed before they close. Pink = graze the fan edges for plates while the scissors herd you.
import math, os
from PIL import Image, ImageDraw
W, H, FPS, SECS = 360, 640, 20, 12
FX, FY = 180, 168          # the mask face
PY_ = 560
bul = []   # dict: x y a spd turn t
ev = []
def at(t, fn): ev.append((t, fn))
def shot(t, x, y, a, spd, turn):
    bul.append(dict(x=x, y=y, a=a, spd=spd, turn=turn, t=t))
# one phrase: fans from both chest roots curl toward centre and weave; lasers preview, then sweep
def phrase(t0, curl):
    for j in range(22):
        t = t0 + j * 0.11
        sway = math.sin(j * 0.55) * 0.30
        for s in (-1, 1):
            a = math.pi / 2 + s * (0.55 + sway)
            at(t, lambda t=t, s=s, a=a: shot(t, FX + s * 58, FY + 62, a, 104, -s * 0.62 * curl))
    return t0
phrases = [phrase(0.4, 1), phrase(6.4, -1)]   # second phrase curls the other way
ev.sort(key=lambda e: e[0])
def laser_angles(tt):
    # returns (left, right, state) beam angles from the face, or None; sweep shut over 2.2 s,
    # hold 0.8 s with the centre-bottom window open, then release. Preview lines 0.8 s before.
    ph = tt % 6.0
    if ph < 1.2: return None
    if ph < 2.0: k, state = 0.0, 'preview'
    elif ph < 4.2: k, state = (ph - 2.0) / 2.2, 'sweep'
    elif ph < 5.0: k, state = 1.0, 'hold'
    else: return None
    spread = 0.95 - 0.62 * (k * k * (3 - 2 * k))   # beams close from +-0.95 to +-0.33 rad off vertical
    return (math.pi / 2 - spread, math.pi / 2 + spread, state)
def player_x(tt):
    ph = tt % 6.0
    side = -1 if tt < 6.0 else 1
    if ph < 1.2: return 180 + side * 105
    if ph < 3.4: return 180 + side * 105 * (1 - (ph - 1.2) / 2.2)   # herded to centre-bottom
    return 180
frames = []; ei = 0; dt = 1.0 / FPS
for f in range(FPS * SECS):
    tt = f * dt
    while ei < len(ev) and ev[ei][0] <= tt: ev[ei][1](); ei += 1
    im = Image.new('RGB', (W, H), (6, 5, 12)); d = ImageDraw.Draw(im)
    # chest slab, bared roots, mask face
    d.rectangle((58, 84, W - 58, 268), fill=(52, 48, 58), outline=(150, 140, 130))
    for s in (-1, 1):
        d.ellipse((FX + s * 58 - 14, FY + 48, FX + s * 58 + 14, FY + 76), fill=(120, 30, 46), outline=(220, 190, 170))
    d.ellipse((FX - 30, FY - 38, FX + 30, FY + 38), fill=(196, 188, 172), outline=(120, 30, 46))
    d.ellipse((FX - 16, FY - 8, FX - 6, FY + 2), fill=(30, 26, 34))
    d.ellipse((FX + 6, FY - 8, FX + 16, FY + 2), fill=(30, 26, 34))
    la = laser_angles(tt)
    if la:
        for a in la[:2]:
            ex, ey = FX + math.cos(a) * 560, FY + math.sin(a) * 560
            if la[2] == 'preview':
                d.line((FX, FY, ex, ey), fill=(140, 70, 110), width=1)
            else:
                d.line((FX, FY, ex, ey), fill=(255, 90, 170), width=7)
                d.line((FX, FY, ex, ey), fill=(255, 235, 245), width=2)
    px = player_x(tt)
    d.polygon([(px, PY_ - 12), (px - 9, PY_ + 10), (px + 9, PY_ + 10)], fill=(210, 214, 224))
    keep = []
    for b in bul:
        if b['t'] > tt: keep.append(b); continue
        b['a'] += b['turn'] * dt
        b['x'] += math.cos(b['a']) * b['spd'] * dt; b['y'] += math.sin(b['a']) * b['spd'] * dt
        x, y = b['x'], b['y']
        if not (-20 < x < W + 20 and -20 < y < H + 20): continue
        keep.append(b)
        dx, dy = math.cos(b['a']) * 3.5, math.sin(b['a']) * 3.5
        d.line((x - dx, y - dy, x + dx, y + dy), fill=(255, 120, 190), width=3)
    bul[:] = keep
    d.text((8, 8), 'SCISSOR BLOOM  (preview, not in game)  t=%.1f' % tt, fill=(200, 190, 180))
    if la: d.text((8, 22), 'LASERS: ' + la[2].upper(), fill=(255, 170, 200))
    frames.append(im)
os.makedirs('/tmp/scissor-bloom', exist_ok=True)
frames[0].save('/tmp/scissor-bloom/scissor-bloom.gif', save_all=True, append_images=frames[1:], duration=1000 // FPS, loop=0)
sheet = Image.new('RGB', (180 * 6, 320))
for i, fi in enumerate((30, 52, 74, 96, 150, 196)): sheet.paste(frames[fi].resize((180, 320)), (i * 180, 0))
sheet.save('/tmp/scissor-bloom/scissor-bloom-sheet.png')
print(len(frames))
