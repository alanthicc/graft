# GRAFT: per-stage colour skins for the Stage 1 jets other stages borrow (Dec 7, one enemy look per stage).
# Pat (Dec 7): Stage 2's own enemies get Gemini redraws; "for the reused enemies through the stage we'll the
# necessary color edits and then come back to them for enhanced skins when Gemini credits permit".
# Each skin is a colour map only: same pixels, same size, same hinges. The game draws key_st2 (and key_st2_glow) in
# place of key on Stage 2 when it exists (stageSkin in 07b-art.js).
# Stage 2, the Matriarch's nest: the fleet's blue-grey steel goes down to her dark gunmetal chitin (the insect drone's
# plate: shared grey and the dark steel blue steps), the copper trim goes to her bone (shared shell), flesh and
# glows stay.
#   python3 tools/art/stage_skin.py 2 [--sheet out.png]
import os, sys, json
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from onramps import FAM, oklab

ROOT = os.path.dirname(os.path.dirname(HERE))
PIX = os.path.join(ROOT, 'art', 'pixel')
INK = (12, 14, 18)
lab = lambda c: oklab(np.array(c, float).reshape(-1, 3))

def _fam(*names):
    out = []
    for n in names: out += [tuple(c) for c in FAM[n]]
    return out

# the borrowed jets in each stage (sprite key prefixes, every frame and part)
BORROWED = {2: ['st_needler', 'st_sower', 'st_bloom', 'st_lens'],
            3: ['st_drone', 'st_needler', 'st_sower', 'st_bloom']}
# Stage 2: sorted by hue, not by family (the Stage 1 jets carry Gemini lights and copper off the families)
S2_GREY = [tuple(c) for c in FAM['grey'][1:15]]
S2_BLUE = [tuple(c) for c in FAM['steel_blue'][:8]]
S2_BONE = [tuple(c) for c in FAM['shell']]
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
S2_EYE = [hx(c) for c in ('#7d1b2b', '#b3243a', '#c7414f', '#d4949a')]     # the insect drone's eye steps
S2_GLOW = [tuple(c) for c in FAM['flesh'][9:]]                               # its glow steps
# chitin: the fleet's plate lightness squeezed into the insect drone's (OKLab L 0.2 to 0.6), so bright steel turns gunmetal
chitin_L = lambda L: 0.2 + (L - 0.17) * 0.55

def _by_L(fam, Lt):
    L = lab(fam)[:, 0]; return fam[int(np.abs(L - Lt).argmin())]

def _lch(c):
    lb = lab(c)[0]; return float(lb[0]), float(np.hypot(lb[1], lb[2])), float(np.degrees(np.arctan2(lb[2], lb[1])) % 360)

def s2_map(c, glow=False):
    if c == INK: return c
    L, C, h = _lch(c)
    red = C > 0.07 and (h < 40 or h > 330)
    if red: return c                                                 # flesh and red eyes stay
    if glow: return _by_L(S2_GLOW, L) if C > 0.03 else c             # blue and amber glows turn to the drone's red
    if L < 0.17 and C < 0.05: return c                               # ink and near-ink
    if L > 0.92 and C < 0.03: return c                               # white glints
    cool = 180 <= h <= 300
    if cool and (L > 0.66 and C > 0.07 or C >= 0.12): return _by_L(S2_EYE, L - 0.2)  # blue lights and the lens iris: red eyes
    if 40 <= h <= 115 and C > 0.05:                                  # copper trim and gold rings
        if C > 0.13 and L > 0.7: return _by_L(S2_EYE, L - 0.25)      # bright orange gem cores: red eyes
        return _by_L(S2_BONE, L)                                     # trim: her bone
    if C < 0.12:                                                     # steel plate: her chitin
        return _by_L(S2_BLUE if C > 0.05 and L < 0.6 else S2_GREY, chitin_L(L))
    return c

# Stage 3, the sun catchers: the Heliostat's own steel, copper and graft flesh already match the fleet's, so the
# plate, trim and flesh stay; the fleet's blue and cyan lights (engines, wing lights, glows) turn to the sun's fire,
# the shared fire ramp, like the lens's new sun eye.
S3_FIRE = [tuple(c) for c in FAM['fire'][3:8]] + [tuple(FAM['fire'][10])]   # skips butter yellow and the step beside it (near pickup gold)

def s3_map(c, glow=False):
    if c == INK: return c
    L, C, h = _lch(c)
    cool = 180 <= h <= 300
    if glow: return _by_L(S3_FIRE, L) if cool and C > 0.03 else c
    if cool and (L > 0.66 and C > 0.07 or C >= 0.12 or L > 0.86 and C > 0.04): return _by_L(S3_FIRE, L)
    return c

MAPS = {2: s2_map, 3: s3_map}

def keys(stage):
    out = []
    for f in sorted(os.listdir(PIX)):
        if not f.endswith('.png') or '_st' in f[3:] or '_s2' in f: continue
        k = f[:-4]
        if any(k.startswith(p) for p in BORROWED[stage]): out.append(k)
    return out

def skin_name(k, stage):
    return (k[:-5] + f'_st{stage}_glow') if k.endswith('_glow') else k + f'_st{stage}'

def run(stage):
    fn = MAPS[stage]; man_p = os.path.join(PIX, 'manifest.json'); man = json.load(open(man_p))
    memo = {}; done = []
    for k in keys(stage):
        g = k.endswith('_glow')
        im = Image.open(os.path.join(PIX, k + '.png')).convert('RGBA'); px = np.asarray(im).copy()
        a = px[..., 3] > 0
        for c in map(tuple, np.unique(px[a][:, :3], axis=0)):
            if (c, g) not in memo: memo[c, g] = fn(c, g)
            if memo[c, g] != c: px[a & np.all(px[..., :3] == c, -1), :3] = memo[c, g]
        n = skin_name(k, stage)
        Image.fromarray(px, 'RGBA').save(os.path.join(PIX, n + '.png'))
        if k in man: man[n] = dict(man[k])
        done.append(n)
    json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
    print('wrote', len(done), 'skins')
    return done

if __name__ == '__main__':
    st = int(sys.argv[1]); run(st)
    if '--sheet' in sys.argv:
        out = sys.argv[sys.argv.index('--sheet') + 1]
        show = ['st_needler', 'st_needler_wL', 'st_sower3_f6', 'st_bloom_r0', 'st_lens', 'st_needler_glow', 'st_lens_glow']
        tiles = []
        for k in show:
            base = Image.open(os.path.join(PIX, k + '.png')).convert('RGBA')
            tiles.append((base, Image.open(os.path.join(PIX, skin_name(k, st) + '.png')).convert('RGBA')))
        K = 3; pad = 16
        W = sum(a.width + b.width for a, b in tiles) * K + pad * (2 * len(tiles) + 1)
        H = max(max(a.height, b.height) for a, b in tiles) * K + 2 * pad
        sh = Image.new('RGBA', (W, H), (40, 44, 52, 255)); x = pad
        for a, b in tiles:
            for im in (a, b):
                im = im.resize((im.width * K, im.height * K), Image.NEAREST); sh.alpha_composite(im, (x, (H - im.height) // 2)); x += im.width + pad
        sh.save(out); print('sheet', out)
