# Backgrounds pass (Dec 6, Pat: "backgrounds"): every stage backdrop tile onto the shared ramps (rules 5, 7, 8).
# The tiles are already on the 2 px grid, so each is mapped at art size (one art px = 2x2 device px) and doubled back,
# which keeps the grid exact. Same drawings: only the colours snap (onramps.to_ramps: nearest lightness step, then hue).
# usage: python3 tools/art/bgpass.py [key ...]   (originals are overwritten in art/pixel; re-run after regenerating a tile)
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from onramps import to_ramps, R, oklab

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'pixel')
JOBS = {
    # Stage 2 deep space: the violet nebula is the stage accent; its teal swirls (cyan is the player's, rule 6) go to
    # the cool indigo and steel blue, stars to steel. Kept to the dark steps (rule 8) except the stars.
    # Mapped by space() below, not by colour: snapping soft nebula to the nearest step turns it to flat blotches and
    # eats the one-pixel stars.
    'space_far': {'custom': 'space'},
    # Stage 2 opening: the world falling away below (its sea, land, cloud and the air war's lights)
    'planet_px': {'ramps': ['sky', 'steel_blue', 'steel', 'olive:0-4', 'bile:0-6', 'flesh_deep:0-7', 'amber'], 'lit': ()},
    # Stage 3 scorched planet: its own rust ramp is now the shared S3 accent (onramps R['rust']), the hive's steel is gun
    'bg_planet': {'ramps': ['rust', 'gun', 'steel', 'amber'], 'lit': ('amber',)},
    # Stage 5 nerve forest: the stage's violet, with indigo for the coolest strands
    # The game used to quiet this stage at run time (calmBg: a quarter of the saturation out, 8% toward a grey-violet),
    # which pushed every strand off the ramps on screen; the same calming is baked in here (calm) before the snap, and
    # Stage 5 no longer calms at run time (CALM[5] in 16b-deep-bg.js), so what the player sees is the shared ramps.
    # Dec 7 (Pat: "same on Stage 5, its missing its rich darkness in the background. expand the ramp to include dark
    # tones"): the deep space blacks and the violet's dark half-steps join the ramps, so the near-black sky and the dim
    # strands keep their own steps instead of rising to violet's first one, and the calming's lift toward the midtone
    # no longer touches the darks (calm_dark)
    **{k: {'ramps': ['void', 'violet_deep', 'violet', 'gun'], 'lit': (), 'calm': (0.25, (0x2a, 0x28, 0x32), 0.08), 'calm_dark': True} for k in ['ne_back', 'ne_ret', 'ne_mid', 'ne_far', 'ne_near']},
    # Stage 4 wreckage grown into the flesh (Pat's Gemini sheet, s4/bits_cut.py): it came off the grid when cut, so it is
    # resampled to art size first (bits()), then its steel takes the shared steel and gunmetal and its flesh the deep reds
    **{f's4_bit{i}': {'custom': 'bits', 'grid': True} for i in (0, 1, 2, 3, 4, 5, 7)},
    # wrecks of the swallowed fleet half sunk in the bile (Stage 4) and burning below the clouds (Stage 1): their last
    # few off-ramp colours snap to the ramps they already mostly use
    **{f's4_wreck{i}': {'ramps': ['steel', 'gun', 'olive:0-4', 'bile:0-7', 'amber'], 'native': True, 'lit': ('amber',)} for i in range(4)},
    **{f'st_bg_wreck{i}': {'ramps': ['steel', 'gun', 'sky', 'amber', 'flesh_deep:0-7'], 'native': True, 'lit': ('amber',)} for i in range(3)},
}

B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
def space(a):
    """deep space at art size. Dec 7 (Pat: "I miss the rich darkness"): the void is the shared blue-black (R['void'],
    the game's own fill at its middle, its darkest step in the emptiest pockets); nebula glow rises out of it through the
    dark half-steps of the violet ramp (its teal swirls the indigo one, cyan being the player's) by how far it rises
    above the void, with a 4x4 ordered dither between neighbouring steps (pixel-art shading, not a gradient); most of the
    sky stays void, as in the painting; stars, pixels well above their neighbourhood, take steel by brightness"""
    from scipy import ndimage as nd
    f = a[..., :3].astype(float); L = f.mean(-1); med = nd.median_filter(L, 5)
    h, w = L.shape; th = np.tile(B4, (h // 4 + 1, w // 4 + 1))[:h, :w]
    g = nd.gaussian_filter(med, 1.5)
    # Dec 7 (Pat on v161: "much too violet, if we need to go darker so be it on a color ramp"): the cloud is dust, the
    # dark low-chroma dusk greys (slate for the teal swirls); Stage 2's violet (rule 5) is kept as a tint in only the
    # brightest cores (violet_deep's top step), never in the black
    vchain = R['dusk'] + [R['violet_deep'][2]]
    ichain = R['slate_dusk'] + [R['dusk'][5]]
    lv = np.clip((g - 7) / 42, 0, 1) ** 1.1 * (len(vchain) + 1)      # 0 deepest void, 1 void, 2.. the cloud chain (dark steps only, rule 8)
    k = np.clip(np.floor(lv + th - 0.5), 0, len(vchain) + 1).astype(int)
    cool = nd.gaussian_filter(f[..., 1] - f[..., 0], 2) > 0                  # teal-leaning cloud, smoothed so it comes in patches
    vi = np.array(R['void'][:2] + vchain); ind = np.array(R['void'][:2] + ichain)
    out = np.where(cool[..., None], ind[np.maximum(k - 1, 0)], vi[k])   # the teal swirls sat a step dimmer than the violet in the painting
    st = L - med; sv = np.array(R['steel'][5:10])
    star = st > 14
    out[star] = sv[np.clip(((st[star] - 14) / 30).astype(int), 0, 4)]
    o = np.zeros(a.shape, np.uint8); o[..., :3] = out; o[..., 3] = 255
    return o

def bits(a):
    """wreckage in flesh, by material (as the Stage 2 drift scraps): red flesh -> the deep flesh reds, everything else
    (the sheet's mauve-brown metal) -> steel plate (rule 2), each by its own lightness so the shading survives without
    hue-snapping into red and blue speckle; kept to the darker steps and dimmed a little (rule 8)"""
    from scipy import ndimage as nd
    op = a[..., 3] >= 128; f = a[..., :3].astype(float)
    lab = oklab(f.reshape(-1, 3)).reshape(a.shape[:2] + (3,)); L, A, Bc = lab[..., 0], lab[..., 1], lab[..., 2]
    flesh = (np.hypot(A, Bc) / (L + 0.02) > 0.15) & (A > 0)          # relative chroma: the flesh is redder for its lightness than the metal
    flesh = nd.binary_opening(flesh, iterations=1) | (nd.binary_closing(flesh, iterations=1) & flesh)
    out = np.zeros(a.shape, np.uint8)
    # each material's own light-to-dark spread over its ramp's steps by quantile (the sheet's shading is too narrow to
    # survive a nearest-lightness snap: the hatch rim, plate bevels and rib shading would merge into one step)
    for m, ramp in ((flesh & op, R['flesh_deep'][0:7]), (~flesh & op, R['steel'][0:6])):   # darker halves (rule 8)
        if not m.any(): continue
        q = np.quantile(L[m], np.linspace(0, 1, len(ramp) + 1)[1:-1] ** 0.9)
        out[m, :3] = np.array(ramp)[np.searchsorted(q, L[m])]
    out[..., 3] = np.where(op, 255, 0)
    from onramps import tidy
    pal = np.unique(out[op][:, :3], axis=0); idx = np.zeros(op.shape, int)
    for i, c in enumerate(pal): idx[np.all(out[..., :3] == c, -1) & op] = i
    q = tidy(idx, op, np.zeros(len(pal), bool)); out[op, :3] = pal[q[op]]
    return out

def run(k):
    p = os.path.join(ROOT, k + '.png'); im = Image.open(p); a = np.asarray(im.convert('RGBA'))
    job = JOBS[k]
    if job.get('grid'):   # off the grid: area-average down to art size (premultiplied, so edges don't darken), hard alpha
        h, w = (a.shape[0] + 1) // 2, (a.shape[1] + 1) // 2
        f = a.astype(float); f[..., :3] *= f[..., 3:] / 255
        pm = np.asarray(Image.fromarray(np.clip(f, 0, 255).astype(np.uint8), 'RGBA').resize((w, h), Image.BOX)).astype(float)
        small = pm.copy(); small[..., :3] = np.clip(pm[..., :3] * 255 / np.maximum(pm[..., 3:], 1), 0, 255)
        small[..., 3] = np.where(pm[..., 3] >= 110, 255, 0); small = small.astype(np.uint8)
        a = np.zeros((h * 2, w * 2, 4), np.uint8); a[:, :] = 0
    elif job.get('native'):   # already art size (or turned by gridDraw): colours only, no resampling
        small = a.copy()
    else:
        small = a[::2, ::2].copy()
    if im.mode in ('RGB',): small[..., 3] = 255
    if job.get('calm'):   # the run-time calming, baked: saturation out (toward luminance), then a step toward the midtone
        sat, mid, kk = job['calm']; f = small[..., :3].astype(float)
        lum = (f * [0.3, 0.59, 0.11]).sum(-1, keepdims=True); f = f + (lum - f) * sat
        if job.get('calm_dark'): kk = kk * np.clip(lum / 60, 0, 1)    # the lift fades out toward black
        f = f * (1 - kk) + np.array(mid) * kk
        small[..., :3] = np.clip(np.round(f), 0, 255).astype(np.uint8)
    if job.get('custom'): out = globals()[job['custom']](small)
    elif job.get('dither'):   # 4x4 Bayer: nudge each pixel's brightness up or down before it snaps to a step
        B = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - 0.47
        h, w = small.shape[:2]; m = 1 + job['dither'] * np.tile(B, (h // 4 + 1, w // 4 + 1))[:h, :w]
        small[..., :3] = np.clip(small[..., :3] * m[..., None], 0, 255).astype(np.uint8)
    if not job.get('custom'): out, _ = to_ramps(small, job['ramps'], lit=job.get('lit', ()), smooth=job.get('smooth', 0))
    if not job.get('native'): out = out.repeat(2, 0).repeat(2, 1)[:a.shape[0], :a.shape[1]]
    if im.mode == 'RGB': Image.fromarray(out[..., :3], 'RGB').save(p)
    else: Image.fromarray(out, 'RGBA').save(p)
    n0 = len(np.unique(a[a[..., 3] >= 128][:, :3], axis=0)); n1 = len(np.unique(out[out[..., 3] >= 128][:, :3], axis=0))
    print(k, n0, '->', n1, 'colours')

if __name__ == '__main__':
    for k in sys.argv[1:] or list(JOBS): run(k)
