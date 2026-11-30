# Moving preview: plates still blow off when thorns hit, with three vein touches:
# 1 snap shard: one shard hangs on a vein for a beat, stretches it, then it snaps
# 2 writhing stubs: torn veins wriggle from the bleeding socket until it regrows
# 3 veins reach out: grazing a bullet, a vein lashes out, hooks it and reels it in, and the plate regrows
import sys, math, random
sys.path.insert(0, '/home/claude/graft/tools/art/fx/lancer')
import armour5 as A, fold
from possessed import hx
from PIL import Image, ImageDraw, ImageFont
S = '/tmp/claude-0/-home-user/a9add708-c249-5f6e-8542-34356b815e88/scratchpad/armour/'
A.CW, A.CH = 104, 120; A.TRIM = hx('#ff5a6e'); fold.use(0)
src = open(S + 'anim3.py').read(); exec(src[src.index('def flame'):src.index('cache = {}')])
K = 4; W, H = 460, 620; SX, SY = 230, 330; FPS = 15
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
PL = A.PL; CW, CH = A.CW, A.CH
def cen(i): p = PL[i][1]; return sum(x for x, _ in p) / len(p), sum(y for _, y in p) / len(p)
def root(i): return PL[i][2]
HITS = [(0.7, 22), (1.7, 13), (2.6, 32)]
GRAZE = [(3.7, 22), (4.7, 13)]   # time the vein lashes out for that slot
T_END = 6.4
BREAK = 0.12; SNAP = 0.5   # crack lasts BREAK; shard hangs until BREAK+SNAP
VD, VM, VL, VP = (90, 14, 30), (150, 28, 48), (255, 90, 110), (255, 205, 215)
rnd = random.Random(7)
cache = {}
def ship_cv(state):
    key = tuple(sorted(state.items()))
    if key not in cache: cache[key] = A.draw(36, 'gun', state=dict(state))
    return cache[key]
SOLO = {}
for _, i in HITS:
    im = Image.fromarray(A.draw({i}, 'gun', ship=False).px, 'RGBA'); cx, cy = cen(i)
    x0, y0 = int(cx + CW / 2) - 5, int(cy + CH / 2) - 5
    SOLO[i] = im.crop((x0, y0, x0 + 10, y0 + 10))   # the shard that stays hooked
def outdir(i):
    cx, cy = cen(i); dx, dy = cx, cy + 4; d = math.hypot(dx, dy) or 1; return dx / d, dy / d
def bez(p0, p1, p2, n=10):
    return [((1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0], (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1]) for u in (j / (n - 1) for j in range(n))]
def T(p): return (p[0] + CW / 2, p[1] + CH / 2)
def vein(d, pts, core=True, pulse=None):
    q = [T(p) for p in pts]; d.line(q, fill=VM, width=1)
    if core and len(q) > 4: d.line(q[1:-1], fill=VL, width=1)
    if pulse is not None: d.point([q[int(pulse) % len(q)]], fill=VP)
def stubs(d, i, t, grow):
    """torn vein ends wriggling out of the socket"""
    rx, ry = root(i); ox, oy = outdir(i)
    for k, a in enumerate((-0.7, 0.1, 0.8)):
        L = (5.5 + k % 2 * 2.5) * grow; ang = math.atan2(oy, ox) + a
        pts = []
        for j in range(6):
            u = j / 5; w = math.sin(t * 9 + k * 2.1 + i - u * 4) * 1.8 * u
            pts.append((rx + math.cos(ang) * L * u - math.sin(ang) * w, ry + math.sin(ang) * L * u + math.cos(ang) * w))
        vein(d, pts, core=k != 1)
        d.point([T(pts[-1])], fill=VL)
def socket(d, i, a):
    rx, ry = T(root(i)); d.ellipse([rx - 1.6, ry - 1.6, rx + 1.6, ry + 1.6], fill=(58, 13, 22, int(255 * a)))
    d.point([(rx, ry), (rx + 1, ry)], fill=(179, 36, 58)); d.point([(rx, ry - 1)], fill=(255, 90, 110))
def seed_path(i, t0, t):
    """a pink seed flying down past the slot; returns texel pos"""
    rx, ry = root(i); ox, oy = outdir(i); side = 1 if ox >= 0 else -1
    px, py = rx + side * 30, ry - 44   # where it is at t0-0.5
    u = (t - (t0 - 0.5)) / 0.5
    nx, ny = rx + side * 16, ry - 3    # nearest point, reached at t0
    return px + (nx - px) * u, py + (ny - py) * u
FLAKES = []
frames = []
for fr in range(int(T_END * FPS)):
    t = fr / FPS; bob = math.sin(t * 2.2) * 3; sxo = math.sin(t * 1.1) * 26
    im = Image.new('RGB', (W, H), (10, 12, 22)); dd = ImageDraw.Draw(im)
    random.seed(fr)
    for x, y, s, v in [(rnd2.uniform(0, W), rnd2.uniform(0, H), rnd2.choice([1, 1, 2]), rnd2.uniform(30, 90)) for rnd2 in [random.Random(9)] for _ in range(70)]:
        yy = (y + t * v) % H; c = 60 + s * 40; dd.rectangle([x, yy, x + s, yy + s], fill=(c, c, c + 20))
    state = {}; shake = 0
    lay = Image.new('RGBA', (CW, CH)); ld = ImageDraw.Draw(lay)
    top = Image.new('RGBA', (CW, CH)); td = ImageDraw.Draw(top)
    regrown = {i: g for g, i in GRAZE}
    for th, i in HITS:
        if t < th: continue
        u = t - th; g = regrown.get(i)
        reel_end = g + 0.45 if g else 99
        if t >= reel_end:
            v = t - reel_end
            if v < 0.25: state[i] = 'flash'
            continue
        if u < BREAK: state[i] = 'crack'; shake = 4; continue
        state[i] = 'gone'
        if fr == int((th + BREAK) * FPS + 0.999):   # the blast: flakes fly
            cx, cy = cen(i); ox, oy = outdir(i)
            for k in range(14):
                a = math.atan2(oy, ox) + rnd.uniform(-1.4, 1.4); s = rnd.uniform(18, 45)
                FLAKES.append([cx, cy, math.cos(a) * s, math.sin(a) * s, t, rnd.uniform(0.35, 0.7), rnd.choice([(196, 204, 214), (130, 140, 154), (83, 92, 106), (240, 96, 90), (184, 40, 48), (255, 242, 234)])])
        socket(ld, i, 1)
        # the snap shard
        cx, cy = cen(i); ox, oy = outdir(i); rx, ry = root(i)
        v = u - BREAK
        if v < SNAP:
            ease = 1 - (1 - v / SNAP) ** 3; dist = 3 + 13 * ease
            sx, sy = cx + ox * dist, cy + oy * dist + 1.5 * ease
            mx, my = (rx + sx) / 2 + oy * 0.6, (ry + sy) / 2 - ox * 0.6
            vein(ld, bez((rx, ry), (mx, my), (sx, sy)), core=True, pulse=t * 20)
            vein(ld, bez((rx + 0.6, ry + 0.4), (mx - oy, my + ox), (sx - 0.5, sy + 0.5)), core=False)
            ang = (v / SNAP) * (40 if i % 2 == 0 else -40)
            sh = SOLO[i].rotate(ang, resample=Image.NEAREST, expand=False)
            top.alpha_composite(sh, (int(round(sx + CW / 2 - 5)), int(round(sy + CH / 2 - 5))))
        else:
            w = v - SNAP
            if w < 0.45:   # snapped: shard flies off, the broken ends recoil
                sx, sy = cx + ox * (16 + 80 * w), cy + oy * (16 + 80 * w) + 1.5 + 30 * w * w
                sh = SOLO[i].rotate(w * 900 * (1 if i % 2 == 0 else -1), resample=Image.NEAREST)
                a = int(255 * (1 - w / 0.45)); sh.putalpha(sh.getchannel('A').point(lambda p: min(p, a)))
                top.alpha_composite(sh, (int(round(sx + CW / 2 - 5)), int(round(sy + CH / 2 - 5))))
                if w < 0.12:   # the snapped end on the shard, whipping
                    vein(td, [(sx - ox * 3, sy - oy * 3 + 1.5), (sx, sy)], core=False)
            grow = min(1, 0.5 + w * 3)
            if g is None or t < g: stubs(ld, i, t, grow)
        # 3: graze, the vein reaches out
        if g and g - 0.5 <= t < reel_end:
            if t < g:
                p = seed_path(i, g, t); td.ellipse([T(p)[0] - 1.5, T(p)[1] - 1.5, T(p)[0] + 1.5, T(p)[1] + 1.5], fill=(255, 150, 200), outline=(110, 20, 60))
                # the stubs strain toward it as it nears
                if t > g - 0.2:
                    k = (t - (g - 0.2)) / 0.2; tip = (rx + (p[0] - rx) * k * 0.4, ry + (p[1] - ry) * k * 0.4)
                    vein(ld, bez((rx, ry), ((rx + tip[0]) / 2, (ry + tip[1]) / 2 + 1), tip), core=False)
            else:
                v2 = t - g; tgt = seed_path(i, g, g)
                if v2 < 0.12:   # lash out
                    k = v2 / 0.12; tip = (rx + (tgt[0] - rx) * k, ry + (tgt[1] - ry) * k); sp = tgt
                else:           # reel in
                    k = min(1, (v2 - 0.12) / 0.33); k = k * k
                    sp = (tgt[0] + (rx - tgt[0]) * k, tgt[1] + (ry - tgt[1]) * k); tip = sp
                mx, my = (rx + tip[0]) / 2, (ry + tip[1]) / 2 + math.sin(t * 40) * 1.2
                vein(ld, bez((rx, ry), (mx, my), tip), core=True, pulse=t * 30)
                vein(ld, bez((rx, ry + 0.6), (mx + 1, my - 1), tip), core=False)
                td.ellipse([T(sp)[0] - 1.5, T(sp)[1] - 1.5, T(sp)[0] + 1.5, T(sp)[1] + 1.5], fill=(255, 150, 200), outline=(110, 20, 60))
                if v2 < 0.2: td.ellipse([T(tgt)[0] - 3, T(tgt)[1] - 3, T(tgt)[0] + 3, T(tgt)[1] + 3], outline=(255, 120, 170))
    for f in FLAKES:
        a = t - f[4]
        if 0 <= a < f[5]:
            x, y = f[0] + f[2] * a, f[1] + f[3] * a + 20 * a * a; td.point([T((x, y))], fill=f[6])
    cv = ship_cv(state); base = Image.fromarray(cv.px.copy(), 'RGBA')
    comp = base.copy(); comp.alpha_composite(lay); comp.alpha_composite(top)
    big = comp.resize((CW * K, CH * K), Image.NEAREST)
    ox = int(SX + sxo - big.width / 2) + random.randint(-shake, shake); oy = int(SY - big.height / 2 + bob) + random.randint(-shake, shake)
    flame(im, ox, oy, K, t, 1); im.paste(big, (ox, oy), big)
    d = ImageDraw.Draw(im)
    for th, i in HITS:   # the thorn coming in
        if th - 0.4 <= t < th:
            u = (t - (th - 0.4)) / 0.4; cx, cy = cen(i); tx, ty = ox + (cx + CW / 2) * K, oy + (cy + CH / 2) * K
            x0, y0 = (W + 20, 30) if i % 2 == 0 else (-20, 30); x, y = x0 + (tx - x0) * u, y0 + (ty - y0) * u; a = math.atan2(ty - y0, tx - x0)
            d.polygon([(x + math.cos(a) * 12, y + math.sin(a) * 12), (x + math.cos(a + 2.7) * 7, y + math.sin(a + 2.7) * 7), (x + math.cos(a - 2.7) * 7, y + math.sin(a - 2.7) * 7)], fill=(230, 40, 50), outline=(60, 0, 8))
        if th + BREAK <= t < th + BREAK + 0.15:
            cx, cy = cen(i); x, y = ox + (cx + CW / 2) * K, oy + (cy + CH / 2) * K; r = 6 + 160 * (t - th - BREAK)
            d.ellipse([x - r, y - r, x + r, y + r], outline=(255, 140, 120), width=2)
    cap = 'thorn hits: the plate blows off, one shard hangs on a vein' if t < 3.0 else 'torn veins writhe in the empty sockets' if t < 3.2 else 'graze a seed: a vein lashes out and reels it in'
    d.text((16, H - 30), cap, font=F, fill=(200, 205, 220))
    frames.append(im.convert('P', palette=Image.ADAPTIVE, colors=128))
frames[0].save(S + 'graft-lancer-veins2.gif', save_all=True, append_images=frames[1:], duration=int(1000 / FPS), loop=0, optimize=True)
pick = [int((0.7 + 0.12 + 0.3) * FPS), int(3.3 * FPS), int((3.7 + 0.08) * FPS), int((3.7 + 0.3) * FPS)]
cs = Image.new('RGB', (360 * len(pick), 430))
for j, p in enumerate(pick): cs.paste(frames[p].convert('RGB').crop((50, 90, 410, 520)), (j * 360, 0))
cs.save(S + 'veins2_contact.png'); print(len(frames), pick)
