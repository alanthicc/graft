# GRAFT v42 preview (second pass, after Pat's shape guides): the Stage 1 rework. An art sheet (the trio, the Dreadnought's three phases, the shots) and a
# storyboard of five game frames (the trio weaving, the Dreadnought's entrance and its three phases).
#   python3 tools/art/fx/stage1_preview.py BACKDROP.png OUTDIR
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(__file__))
import fleet, dread, bullets as BL

BG = (12, 14, 24, 255)
def font(n):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(p): return ImageFont.truetype(p, n)
    return ImageFont.load_default()
def im(cv): return Image.fromarray(cv.px, 'RGBA')
def big(img, k): return img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.NEAREST)
def arr(a): return Image.fromarray(a, 'RGBA')

# ---- shots ----
def seed(pal, f=0): return arr(BL.sphere(11, 4.4, f, 4, pal))
def orb(pal, f=0): return arr(BL.sphere(15, 6.2, f, 4, pal, ring=True))
def rice(pal, a, f=0): return arr(BL.rotated(15, [(6.4, 0), (3.5, -2.2), (-4.5, -2.0), (-6.2, 0), (-4.5, 2.0), (3.5, 2.2)], a, pal, f, [3.5, 1.8]))
def shell(a, f=0): return arr(BL.rotated(17, BL.SHELL, a, BL.TINTS['fr'], f, [6, 4.5]))
def dia(pal, a, f=0): return arr(BL.rotated(15, BL.DIA, a, pal, f, [3.5, 1.5]))
def ndl(pal, a, f=0): return arr(BL.rotated(17, BL.NDL, a, pal, f, [5.5, 3]))
def ring(pal, f=0): return arr(BL.ring_img(15, 4.4, 6.6, f, 4, pal))
FR, PINK, PY = BL.TINTS['fr'], BL.SEED, BL.TINTS['py']

def glow(canvas, x, y, r, col, a=0.5):
    g = Image.new('RGBA', canvas.size, (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    for k in range(6, 0, -1):
        rr = r * k / 6; d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=col + (int(255 * a * (1 - k / 7) / 2.2),))
    canvas.alpha_composite(g)
def paste(canvas, img, x, y): canvas.alpha_composite(img, (int(round(x - img.width / 2)), int(round(y - img.height / 2))))
def tracer(canvas, x, y, a, L=22):
    d = ImageDraw.Draw(canvas, 'RGBA')
    for k in range(8):
        u0, u1 = k / 8, (k + 1) / 8
        d.line([(x - math.cos(a) * L * u0, y - math.sin(a) * L * u0), (x - math.cos(a) * L * u1, y - math.sin(a) * L * u1)],
               fill=(255, 150 - k * 12, 40, int(200 * (1 - u0))), width=max(1, 4 - k // 2))

def label(d, x, y, t, n=22, col=(235, 238, 255)): d.text((x, y), t, font=font(n), fill=col)

def art_sheet(out):
    trio = [im(fleet.fleet_ship(v)) for v in range(3)]
    dn = {s: im(dread.dread(s)) for s in ('armour', 'gristle', 'eye')}
    W = 1600; pad = 40
    k_t = 2.0; k_d = 2.0
    th = int(trio[0].height * k_t); dh = int(dn['armour'].height * k_d)
    H = 90 + th + 110 + 3 * (dh + 70) + 320
    o = Image.new('RGBA', (W, H), BG); d = ImageDraw.Draw(o)
    label(d, pad, 24, 'STAGE 1 REWORK', 34)
    y = 90; label(d, pad, y, 'MID-BOSS: THE HALBERD FLEET, three halberd-nosed gunships that spin and weave round each other', 22, (255, 210, 150))
    y += 40; x = pad + 40
    names = ['Lead: clean steel', 'Second: one engine swallowed', 'Third: blades burst, gem turned eye']
    for i, t in enumerate(trio):
        b = big(t, k_t); o.alpha_composite(b, (x, y)); label(d, x, y + b.height + 6, names[i], 18, (190, 200, 230)); x += b.width + 150
    y += th + 70
    label(d, pad, y, 'STAGE BOSS: THE HOLLOW DREADNOUGHT, a giant bomber wider than the screen, armour first', 22, (255, 210, 150)); y += 40
    caps = {'armour': 'Phase 1, armour: wing slabs and a canopy shield held by glowing locks. Only released seeds crack them.',
            'gristle': 'Phase 2, guns and gristle: the slabs blow off. Six dome turrets grown into raw flesh, shoot them off.',
            'eye': 'Phase 3, the eye: turrets torn out, the canopy bursts and the eye opens.'}
    for s in ('armour', 'gristle', 'eye'):
        b = big(dn[s], k_d); o.alpha_composite(b, ((W - b.width) // 2, y)); label(d, pad, y + b.height + 4, caps[s], 18, (190, 200, 230)); y += b.height + 70
    # shots
    label(d, pad, y, 'SHOTS', 22, (255, 210, 150)); y += 40
    def row(x, y, items, k=4):
        for it in items:
            b = big(it, k); o.alpha_composite(b, (x, y)); x += b.width + 18
        return x
    label(d, pad, y + 10, 'Fleet: plain pink', 18, (190, 200, 230))
    row(pad + 230, y, [seed(PINK), seed(PINK, 2), rice(PINK, math.pi / 2), rice(PINK, math.pi / 3), orb(PINK)])
    y += 90
    label(d, pad, y + 10, 'Dreadnought: furnace', 18, (190, 200, 230))
    x = row(pad + 230, y, [shell(math.pi / 2), shell(math.pi / 2 + 0.4, 1), dia(FR, math.pi / 2), ndl(FR, math.pi / 2), ring(FR), orb(FR), seed(FR)])
    label(d, pad + 230, y + 80, 'Cannon shells with a hot tracer, shrapnel diamonds, needles and halos, all in its own colour. The old gold goes.', 16, (160, 170, 200))
    o.save(out)

BY, BK = 160, 1.1
def exhaust(c, rng):
    g = Image.new('RGBA', c.size, (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    for sx in (-1, 1):
        for (ex, ey, r) in dread.ENGINES:
            x = 180 + sx * ex * BK; y0 = BY + (ey + 2) * BK
            for k in range(26):
                yy = y0 + 40 + k * 18 + rng.uniform(-3, 3); rr = r * BK * (0.8 + k * 0.09)
                a = int(70 * (1 - k / 26))
                d.ellipse([x - rr + rng.uniform(-2, 2), yy - rr, x + rr, yy + rr], fill=(120, 128, 146, int(a * 1.3)))
            for j, (col, L, w) in enumerate((((47, 98, 232), 70, r * BK), ((106, 168, 255), 52, r * BK * 0.7), ((230, 245, 255), 30, r * BK * 0.38))):
                d.polygon([(x - w, y0), (x + w, y0), (x, y0 + L)], fill=col + (200,))
    c.alpha_composite(g)

def frame(bg, draw):
    f = bg.copy().convert('RGBA'); draw(f); return f

def storyboard(bgp, out):
    bg = Image.open(bgp).convert('RGBA').resize((360, 640), Image.LANCZOS)
    rng = np.random.default_rng(3)
    frames, caps = [], []
    # 1: the trio weaving, plain shots
    def f1(c):
        ships = [im(fleet.fleet_ship(v)) for v in range(3)]
        d = ImageDraw.Draw(c, 'RGBA')
        pts = [(180 + 95 * math.sin(t), 150 + 48 * math.sin(2 * t)) for t in np.linspace(0, 2 * math.pi, 120)]
        d.line(pts + [pts[0]], fill=(255, 255, 255, 50), width=1)
        for i, t0 in enumerate((0.3, 2.4, 4.5)):
            x, y = 180 + 95 * math.sin(t0), 150 + 48 * math.sin(2 * t0)
            s = big(ships[i], 0.8).rotate(math.degrees(t0 * 1.6 + i), resample=Image.NEAREST, expand=True)
            paste(c, s, x, y)
            for k in range(-2, 3):
                a = math.atan2(560 - y, 180 - x) + k * 0.22
                for r in (40, 75):
                    paste(c, seed(PINK, k & 3) if r == 40 else rice(PINK, a), x + math.cos(a) * r, y + math.sin(a) * r)
    frames.append(frame(bg, f1)); caps.append('1. Midway: the fleet weaves a figure eight, plain pink shots')
    # 2: the entrance, a huge shadow sliding up under you
    arm = im(dread.dread('armour'))
    def f2(c):
        sh = big(arm, 1.35); a = np.array(sh); a[..., :3] = (6, 8, 14); a[..., 3] = (a[..., 3] > 0) * 150
        paste(c, Image.fromarray(a, 'RGBA'), 180, 470)
        d = ImageDraw.Draw(c, 'RGBA'); label(d, 112, 120, 'WARNING', 30, (255, 107, 126))
    frames.append(frame(bg, f2)); caps.append('2. Its shadow slides up under you, wider than the screen')
    # 3: it rises to fill the top, armoured, firing the furnace shells and the wing combs
    def f3(c):
        exhaust(c, np.random.default_rng(5)); paste(c, big(arm, BK), 180, BY)
        for sx in (-1, 1):
            ox, oy = 180 + sx * 52 * BK, BY + 100 * BK
            for k in range(4):
                a = math.atan2(560 - oy, 180 - ox) + (k - 1.5) * 0.16; r = 40 + k * 26
                tracer(c, ox + math.cos(a) * r, oy + math.sin(a) * r, a); paste(c, shell(a, k & 1), ox + math.cos(a) * r, oy + math.sin(a) * r)
            for i in range(6):
                x = 180 + sx * (100 + i * 12); y = BY + 30 + i * 16
                if 0 < x < 360: paste(c, seed(FR, i & 3), x, y)
    frames.append(frame(bg, f3)); caps.append('3. Phase 1: it overtakes you and flies on ahead, armour locked. Release seeds to crack the locks')
    def f4(c):
        exhaust(c, np.random.default_rng(6)); paste(c, big(im(dread.dread('gristle')), BK), 180, BY)
        for sx in (-1, 1):
            for (tx, ty) in dread.TURRETS:
                x, y = 180 + sx * tx * BK, BY + ty * BK + 18
                if not 0 < x < 360: continue
                for k in range(3):
                    a = math.atan2(560 - y, 180 - x) + (k - 1) * 0.12; r = 60 + k * 14
                    paste(c, dia(FR, a, k & 1), x + math.cos(a) * r, y + math.sin(a) * r)
    frames.append(frame(bg, f4)); caps.append('4. Phase 2: slabs blown off. Six dome turrets in the gristle, shoot them out')
    def f5(c):
        exhaust(c, np.random.default_rng(7)); paste(c, big(im(dread.dread('eye')), BK), 180, BY)
        ey = BY + dread.EYE[1] * BK
        glow(c, 180, ey, 40, (255, 64, 72), 0.6)
        for k in range(16):
            a = k * 2 * math.pi / 16 + 0.1
            paste(c, ring(FR, k & 3) if k % 2 else ndl(FR, a), 180 + math.cos(a) * 92, ey + 30 + math.sin(a) * 80)
    frames.append(frame(bg, f5)); caps.append('5. Phase 3: the canopy bursts and the eye opens for the finish')
    W = 360 * 5 + 20 * 6; H = 640 + 130
    o = Image.new('RGBA', (W, H), BG); d = ImageDraw.Draw(o)
    for i, (f, cpt) in enumerate(zip(frames, caps)):
        x = 20 + i * 380; o.alpha_composite(f, (x, 20))
        words = cpt.split(' '); lines, cur = [], ''
        for w in words:
            if len(cur) + len(w) > 33: lines.append(cur); cur = w
            else: cur = (cur + ' ' + w).strip()
        lines.append(cur)
        for j, ln in enumerate(lines): label(d, x, 672 + j * 22, ln, 17, (215, 220, 240))
    o.save(out)

if __name__ == '__main__':
    bgp, outd = sys.argv[1], sys.argv[2]
    art_sheet(os.path.join(outd, 'graft-stage1-rework-art.png'))
    storyboard(bgp, os.path.join(outd, 'graft-stage1-rework-storyboard.png'))
    print('ok')
