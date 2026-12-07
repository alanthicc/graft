# Colour check (Dec 6, Pat: "make sure the pipeline process is in place so we dont overlook stuff like this").
# Lists every sprite family the game draws that is over the colour budget (rule 7, painterly art not yet cut down),
# with how much of it sits on the shared ramps (rule 5), worst first. Glow layers (*_glow, drawn as light) and art the
# code never names are skipped. screencheck.py is the other half: it checks the frames the player sees.
# A family is one key with its frame numbers dropped (st_rotor_0..11 -> st_rotor). Run after every art step; nothing
# in a step is done until every piece on screen with it either passes or is listed as left on purpose in ALLOW below.
# usage: python3 tools/art/palcheck.py [prefix ...]   (e.g. s4 to see Stage 4 only)
import sys, os, re, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from onramps import R, FAM, oklab
from steel.steellib import OUTLINE
from reshade import budget, doubled

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'pixel')
TOL = 0.035        # OKLab distance that counts as "on a ramp step" (about one just-visible step)
PASS = 0.90        # share of opaque pixels that must sit on a ramp step
MAXC = 32          # colours for a small sprite; bigger ones get more (rule 7, size-based since Dec 6 9:41 PM, reshade.budget)
# left off the ramps on purpose, with the reason; anything else that fails is a miss
ALLOW = {
    's4flesh': 'tissue panel is on the ramps; the vein-light and glint panels beside it are glow',
    'ne_eyelid': 'not drawn while EYE_STYLE is stars', 'ne_iris': 'not drawn while EYE_STYLE is stars',
    'ne_eyeball': 'not drawn while EYE_STYLE is stars',
    'sg_focus': 'the old Gull Focus form: not drawn while GULL_FORM is false (the Pike replaced the Gull)',
}
pal = oklab(np.array([c for cs in list(R.values()) + list(FAM.values()) for c in cs] + [OUTLINE], float))

def family(k): return re.sub(r'(_r?\d+|\d+)$', '', k)

def score(p):
    a = np.asarray(Image.open(p).convert('RGBA')); c = a[a[..., 3] >= 128][:, :3]
    if not len(c): return None
    h, w = a.shape[:2]
    if doubled(a): h, w = h // 2, w // 2
    u, n = np.unique(c, axis=0, return_counts=True)
    d = np.sqrt(((oklab(u.astype(float))[:, None, :] - pal[None]) ** 2).sum(-1)).min(1)
    return len(u), float(n[d <= TOL].sum() / n.sum()), budget(w, h)

if __name__ == '__main__':
    want = sys.argv[1:]
    fams = {}
    for f in sorted(os.listdir(ROOT)):
        if not f.endswith('.png'): continue
        k = f[:-4]
        if want and not any(k.startswith(w) for w in want): continue
        fams.setdefault(family(k), []).append(k)
    rows = []
    for fam, ks in fams.items():
        s = score(os.path.join(ROOT, ks[0] + '.png'))          # first frame stands for the family
        if s: rows.append((fam, len(ks), *s))      # fam, frames, colours, on-ramp share, budget
    import glob
    src = ''.join(open(f).read() for f in glob.glob(os.path.join(ROOT, '..', '..', 'src', 'game', '*.js')))
    drawn = lambda fam: not fam.endswith('_glow') and re.sub(r'\d+$', '', fam) in src
    bad = [r for r in rows if r[2] > r[4] and r[0] not in ALLOW and drawn(r[0])]
    bad.sort(key=lambda r: -r[2])
    print(f'{len(rows)} families, {len(bad)} drawn by the game and over their colour budget (32 small, 48 mid, 64 big)')
    for fam, n, nc, on, lim in bad: print(f'  {fam:24s} frames {n:4d}  colours {nc:5d}/{lim}  on ramps {on:5.0%}')
    # Dec 6 backgrounds pass: a few-colour tile can still be all off the ramps (the Stage 5 nerve backdrop had 6 colours,
    # 10% on), so backdrops and set dressing drawn under the on-ramp share are listed too, whatever their count. Only
    # backdrops: bullets, medals and flames sit off the body ramps on purpose (rule 6), and hand-coloured sprites match
    # the reference look (58-85% on, Dec 7) rather than this bar.
    BACK = re.compile(r'^(sky_|space_|bg_|planet|ne_|s4|st_bg_|st_m3_drift)')
    off = [r for r in rows if r[2] <= r[4] and r[3] < PASS and BACK.match(r[0]) and r[0] not in ALLOW and drawn(r[0])]
    off.sort(key=lambda r: r[3])
    print(f'{len(off)} backdrops within budget but under {PASS:.0%} on the shared ramps')
    for fam, n, nc, on, lim in off: print(f'  {fam:24s} frames {n:4d}  colours {nc:5d}  on ramps {on:5.0%}')
    for fam, why in ALLOW.items():
        if fam in fams: print(f'  (left on purpose) {fam}: {why}')
