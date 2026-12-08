# Art step 2 (Dec 6, style guide rules 5 and 7): bring painterly pieces down onto the shared ramps.
# Same drawings, fewer colours: every opaque pixel takes the nearest colour (in OKLab, lightness weighted most so the
# form and lighting survive) from the ramps that piece is allowed, then a lone pixel unlike its four agreeing
# neighbours takes theirs, so the painted grain doesn't turn into speckle. Thin lit lines (veins, lights) are kept.
# usage: python3 tools/art/onramps.py [key ...]      (no keys: every job below; files in art/pixel are rewritten)
# Re-run after regenerating any of these sprites (vessel_cut.py, carrier_worn.py / gemini_carrier.py, pustule_cut.py).
import sys, os, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'steel'))
from steellib import RAMPS, hx

R = dict(RAMPS)
# enemy glow and the stage accents, in the same 5-7 step shape as the shared ramps (style guide rule 5)
R['amber'] = [hx(c) for c in ['#2a1404', '#552808', '#8a420c', '#c46a14', '#f29a2a', '#ffc865', '#fff0c8']]
# Dec 6 7:43 PM (Pat: "i want vibrant explosions, if we have to add an expanded ramp within a color family to produce
# this then lets do it"): the amber family's fire, ember red to white-hot. It skips the gold band of pickups (cream sits
# between orange and white) and leans orange where the red darts are, so a blast never reads as a pickup or a shot.
# 8:01 PM Pat said yes to more yellow: #ffcc6e, a butter step as far from pickup gold as the steps beside it.
R['fire'] = [hx(c) for c in ['#2c0f12', '#4e1514', '#7a1e18', '#a8291a', '#e04a16', '#fa6a1e', '#ff8c26', '#ffaa38', '#ffcc6e', '#ffe2a8', '#fff6dc', '#fffef8']]
R['smoke'] = [hx(c) for c in ['#140e12', '#221a20', '#342a32', '#4a3e46', '#625660']]                    # what the fire cools into
R['shell'] = [hx(c) for c in ['#775c55', '#886f65', '#9a8276', '#ac9688', '#bfab9a', '#d2c0ac', '#e5d5bf']]  # eggshell: pale warm mauve-cream (Matriarch eggs, horns, fangs; Dec 7 colour review)
R['olive'] = [hx(c) for c in ['#161406', '#2e2a0c', '#524a16', '#7a6e22', '#a99a34', '#d6c458', '#f4ea9c']]   # Stage 4 bile olive-gold
R['sky'] = [hx(c) for c in ['#0a1624', '#132a40', '#1f4566', '#2f6a94', '#4f96c2', '#8cc6e6']]                  # Stage 1 sky blue
R['violet'] = [hx(c) for c in ['#0c0818', '#1a1132', '#2c1c54', '#44297e', '#6440ac', '#8f6ad6', '#c4b0f4']]   # Stage 5
# Dec 6 (Pat: "im ok having an expanded color pallete, i want it to be visually gorgeous"): the flesh ramp's half-steps,
# taken from the wine shades in his Gemini Moth. Shared like every ramp here: any flesh sprite may use them. flesh keeps
# its own indices (scripts slice it by step); flesh_deep is the two interleaved, the 10 flesh reds below the bullet pinks.
R['wine'] = [hx(c) for c in ['#2e070e', '#4a101a', '#691b28', '#981f31', '#c7414f']]
R['flesh_deep'] = [c for pair in zip(R['flesh'][:5], R['wine']) for c in pair]
# Dec 7 (Pat: "the deeper richer reds could go a long way toward making the flesh darker in the recesses"): two wine
# steps under the darkest flesh, for the deepest folds of the Stage 4 flesh (tools/art/s4/flesh_rich.py)
R['wine_deep'] = [hx(c) for c in ['#0f0305', '#160508']]
# Dec 6 6:14 PM (Pat, on the Gemini Clot: "expand the color families to capture the detail"): the wet highlight on lit
# flesh, one step above flesh_deep, greyer and darker than the bullet pinks so it never reads as a shot
R['flesh_hi'] = [hx('#d4949a')]
# the blue steel of the reference enemies (Drone, Needler, Spore Mine), named so other sprites can share it: the Gemini
# Clot's staples came out in it
# the pale bone-cream of the Pustule's bubbles (Pat's Gemini Pustule, Dec 6), warm, below the gold of pickups in chroma
R['bone'] = [(40, 24, 6), (70, 52, 10), (104, 82, 20), (150, 128, 44), (196, 178, 124), (228, 214, 170), (246, 238, 206)]
# Stage 4 bile green (Pat's Gemini Diver, Dec 6: "i like a greenish color for the diver"), taken from its shading and
# the bile sea's own dark end so the sea can share it; leans olive, not lime (cyan player, mint Mantis trim stay apart)
R['bile'] = [(14, 20, 10), (24, 32, 12), (34, 44, 14), (44, 60, 20), (58, 78, 26), (82, 106, 36), (106, 130, 46), (124, 146, 58), (150, 170, 78), (186, 200, 100), (216, 224, 140)]
R['foam'] = [hx(c) for c in ['#403e2c', '#504e37', '#625f40', '#74704a', '#868259', '#98946e', '#aaa682', '#bcb997', '#d0cda7', '#e2dfb0']]   # Stage 4 sea foam and wet sand (Dec 6, Pat: "add that spread of colors to the green family"), green family beside bile
R['steel_blue'] = [(20, 27, 44), (36, 49, 80), (58, 77, 116), (90, 116, 160), (138, 166, 204), (207, 224, 244)]
R['indigo'] = [hx(c) for c in ['#0c0e24', '#18204a', '#263a7a', '#3c5cae', '#6c8ad8']]                  # Stage 5 cool side (crystals), kept below Halo's lilac
# Dec 7 (Pat, on Stage 2's space: "I miss the rich darkness. we need to expand the appropriate color steps in the ramps
# to achieve darkness"): deep space's blue-black, the game's own void fill (#04050c) at its middle, and the dark
# half-steps of the violet and indigo families below and between their first steps, so a nebula can rise out of near
# black in small steps instead of starting at the old floor
R['void'] = [hx(c) for c in ['#020307', '#04050c', '#070915']]
R['violet_deep'] = [hx(c) for c in ['#07050f', '#100b20', '#221640']]    # below violet[0], then between violet 0-1 and 1-2
R['indigo_deep'] = [hx(c) for c in ['#060816', '#121735', '#1f2c60']]    # below indigo[0], then between indigo 0-1 and 1-2
# Dec 7 (Pat on v161: deep space "much too violet, if we need to go darker so be it on a color ramp"): the nebula's dust,
# barely tinted. Dark, low-chroma greys leaning violet (dusk) and teal (slate), for clouds that read as dust in starlight
# rather than coloured glow; the Stage 2 violet accent survives as a tint, not a fill.
R['dusk'] = [hx(c) for c in ['#08070d', '#0d0b15', '#13101c', '#1a1624', '#221d2e', '#2b2538']]
R['slate_dusk'] = [hx(c) for c in ['#07090d', '#0b0f15', '#10161d', '#161d26', '#1d2630']]

R['rust'] = [hx(c) for c in ['#090406', '#140809', '#200c0b', '#2e110d', '#3e1710', '#521e13', '#6a2716', '#9c3e1f']]   # Stage 3 rust-red accent (rule 5), from the scorched planet's own baked ramp (fx/planet.py); orange-brown, apart from flesh's crimson

# Dec 7 player ship touch-up (Pat: "Player ships need a lot of help"): each ship's own trim glow as a shared family, dark
# to its lit seam to near white, so the trims stop sitting between families. Player-only colours (rule 6: cyan is the
# player's; mint, lilac and the Lancer's bright cyan are its sister trims), never used on enemies.
R['cyan_glow'] = [hx(c) for c in ['#0c2a2c', '#12403f', '#1a5a58', '#237a76', '#2fa09a', '#3fc8cc', '#3fdfe3', '#24fcf4', '#85fcfb', '#dcfffe']]   # Lancer and Spire seams
R['mint'] = [hx(c) for c in ['#0c241d', '#123a2f', '#1a5242', '#246e58', '#33946f', '#45bc8c', '#54e0a8', '#80f8b8', '#b2fcd6', '#e4fff0']]       # the Mantis trim
R['lilac'] = [hx(c) for c in ['#1a1226', '#281c3c', '#3a2858', '#503878', '#6a4a9e', '#8160cb', '#9e70e2', '#ba81f2', '#ce91fc', '#ecd8ff']]       # the Halo's lit seams, past violet
R['mauve'] = [hx(c) for c in ['#1a1722', '#24202e', '#2e2a3a', '#3a3548', '#464152', '#51495e', '#5c5270', '#6b5d80', '#7f7394', '#9a90ac']]   # the Halo jet's muted violet-grey steel (its own dark jet colour, Dec 4)

def oklab(rgb):
    c = rgb / 255.0; c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    l = c @ [[0.4122214708, 0.2119034982, 0.0883024619], [0.5363325363, 0.6806995451, 0.2817188376], [0.0514459929, 0.1073969566, 0.6299787005]]
    l = np.cbrt(l)
    return l @ [[0.2104542553, 1.9779984951, 0.0259040371], [0.7936177850, -2.4285922050, 0.7827717662], [-0.0040720468, 0.4505937099, -0.8086757660]]

def oklab_inv(lab):
    lab = np.asarray(lab, float)
    l = lab @ np.linalg.inv([[0.2104542553, 1.9779984951, 0.0259040371], [0.7936177850, -2.4285922050, 0.7827717662], [-0.0040720468, 0.4505937099, -0.8086757660]])
    c = (l ** 3) @ np.linalg.inv([[0.4122214708, 0.2119034982, 0.0883024619], [0.5363325363, 0.6806995451, 0.2817188376], [0.0514459929, 0.1073969566, 0.6299787005]])
    c = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055)
    return np.clip(np.round(c * 255), 0, 255).astype(int)

# Dec 7 9:24 PM (Pat: "expand the 24 families to have the same number of steps per family. Widen them to the amount of
# the biggest family"): the colour families, every one at least 12 steps, as many as the biggest single ramp (fire).
# The 24 lists above are 17 families: gunmetal and steel are one grey (16 steps already), flesh with its wine half-steps
# and its wet highlight is one red (13), and the deep-space darks belong to violet, indigo and slate dusk. Every colour
# already in use stays exactly as it is (so no sprite changes by this alone); the new steps are midpoints, in OKLab, of
# the widest gaps in each family, so a family covers the same range in finer steps. Nothing reaches past a family's own
# ends, so the reserved colours (rule 6: bullet pinks, player cyan, pickup gold) gain no new neighbours from other
# families: cyan's new steps are cyan, for the player only, and flesh still stops below the bullet pinks.
# R keeps its lists unchanged (the art scripts slice them by step); FAM is the widened families.
# rule 6: a new step never lands near pickup gold (the medals' gold, the sunfall's gold streaks); a gap whose midpoint
# would is left as it was and the next widest is split instead
GOLD = oklab(np.array([hx('#ffcc22'), hx('#ffc85a'), hx('#ffd27a')], float))
def _widen(cs, n=12):
    cs = sorted({tuple(int(v) for v in c) for c in cs}, key=lambda c: float(oklab(np.array([c], float))[0, 0]))
    lab = [oklab(np.array([c], float))[0] for c in cs]; shut = set()
    while len(lab) < n:
        gaps = [i for i in range(len(lab) - 1) if (tuple(lab[i]), tuple(lab[i + 1])) not in shut]
        g = max(gaps, key=lambda i: np.linalg.norm(lab[i + 1] - lab[i]))
        m = (lab[g] + lab[g + 1]) / 2
        if np.sqrt(((GOLD - m) ** 2).sum(1)).min() < 0.07: shut.add((tuple(lab[g]), tuple(lab[g + 1]))); continue
        lab.insert(g + 1, m)
    out = []
    for i, L in enumerate(lab):
        c = tuple(int(v) for v in oklab_inv(L[None])[0])
        out.append(cs[[tuple(x) for x in cs].index(c)] if c in cs else c)
    return out
FAM = {
    'grey': _widen(R['gun'] + R['steel']),
    'flesh': _widen(R['wine_deep'] + R['flesh_deep'] + R['flesh'][5:] + R['flesh_hi']),
    'violet': _widen(R['violet'] + R['violet_deep']),
    'indigo': _widen(R['indigo'] + R['indigo_deep']),
    'slate_dusk': _widen(R['void'] + R['slate_dusk']),
    **{k: _widen(R[k]) for k in ['dusk', 'cyan', 'cyan_glow', 'mint', 'lilac', 'mauve', 'amber', 'fire', 'smoke', 'olive', 'sky', 'bone', 'bile', 'foam', 'steel_blue', 'rust', 'shell']},
}
# Dec 7: one gold step for the Stage 4 veins at full light, between amber's orange and pickup gold (0.089 from it, rule 6),
# so the lit veins read gold, not orange or green (tools/art/s4/flesh_rich.py). Added after widening, so no step moves.
FAM['amber'] = sorted(FAM['amber'] + [hx('#e8a83c')], key=lambda c: float(oklab(np.array([c], float))[0, 0]))
# Dec 8: arc, an electric blue for the tech pods' light strips (Pat: "an intense glowing blue effect with a white
# core"). Deeper and more violet than the player's cyan (pale steps 0.07+ OKLab from it; only the white core meets it).
FAM['arc'] = [hx(c) for c in ('#060b2a', '#0a1444', '#0f1f66', '#142c8c', '#1a3cb4', '#2150dc', '#2c66f4', '#4580ff',
                              '#6a92ff', '#8fa9ff', '#c0cdff', '#f4f6ff')]

def flatten(rgb, op, n, r=4, sr=14.0):
    """n passes of an edge-keeping blur (bilateral, radius r, range sr in 0-255 lightness), inside the sprite only"""
    f = rgb.astype(float)
    for _ in range(n):
        L = f.mean(-1); acc = np.zeros_like(f); wsum = np.zeros(L.shape)
        P = np.pad(f, ((r, r), (r, r), (0, 0)), mode='edge'); PL = np.pad(L, r, mode='edge'); PO = np.pad(op, r)
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                sh = (slice(r + dy, r + dy + L.shape[0]), slice(r + dx, r + dx + L.shape[1]))
                w = np.exp(-(dx * dx + dy * dy) / (2 * (r / 2) ** 2) - (PL[sh] - L) ** 2 / (2 * sr * sr)) * PO[sh]
                acc += P[sh] * w[..., None]; wsum += w
        f = acc / np.maximum(wsum, 1e-6)[..., None]
    return np.clip(f, 0, 255).astype(np.uint8)

def tidy(q, op, keep):
    """a pixel unlike all four neighbours, where three of them agree, takes their colour; `keep` pixels (lit lines) stay"""
    H, W = q.shape; o = q.copy()
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            if not op[y, x] or keep[q[y, x]]: continue
            nb = [q[y - 1, x], q[y + 1, x], q[y, x - 1], q[y, x + 1]]
            if q[y, x] in nb or not all(op[y + dy, x + dx] for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1))): continue
            for c in set(nb):
                if nb.count(c) >= 3: o[y, x] = c; break
    return o

def ramp(spec):
    """'flesh' or 'flesh:0-5' (steps 0 to 5 only, e.g. to keep the reserved bullet pink out of a body)"""
    n, _, r = spec.partition(':'); c = R[n]
    if r: lo, hi = map(int, r.split('-')); c = c[lo:hi + 1]
    return n, c

def to_ramps(a, ramps, chroma=1.0, neutral=0.12, smooth=0, lit=('amber', 'olive', 'cyan', 'violet')):
    """a: HxWx4 uint8. ramps: specs as in ramp(). Each pixel first takes, in every allowed ramp, the step nearest its
    lightness; then the ramp whose step is nearest in colour. So shading keeps its lightness and only the hue snaps."""
    rs = [ramp(s) for s in ramps]
    pal = np.array([c for _, cs in rs for c in cs], float)
    keep = np.array([n in lit and i >= len(cs) - 3 for n, cs in rs for i in range(len(cs))])   # the top steps of a glow ramp
    start = np.cumsum([0] + [len(cs) for _, cs in rs])
    op = a[..., 3] >= 128
    if smooth:   # painted grime and noise: flatten it first, keeping edges, so it doesn't snap into blotches
        a = a.copy(); a[..., :3] = np.where(op[..., None], flatten(a[..., :3], op, smooth), a[..., :3])
    lab = oklab(a[..., :3].reshape(-1, 3).astype(float))
    best = np.full(len(lab), np.inf); idx = np.zeros(len(lab), int)
    C = np.hypot(lab[:, 1], lab[:, 2])
    for j, (n, cs) in enumerate(rs):
        pl = oklab(np.array(cs, float))
        st = np.abs(lab[:, None, 0] - pl[None, :, 0]).argmin(1)                  # nearest lightness step in this ramp
        d = (lab[:, 0] - pl[st, 0]) ** 2 + chroma * ((lab[:, 1:] - pl[st, 1:]) ** 2).sum(1)
        if n in ("gun", "steel"): d = np.where(C / (lab[:, 0] + 0.02) > neutral, np.inf, d)   # grey ramps take greyish pixels only (relative chroma, so dark warm shadows stay flesh)
        m = d < best; best[m] = d[m]; idx[m] = start[j] + st[m]
    q = tidy(idx.reshape(op.shape), op, keep)
    out = np.zeros_like(a); out[..., :3] = pal[q].astype(np.uint8); out[..., 3] = np.where(op, 255, 0)
    return out, pal

# key -> ramps it may use. Backgrounds and set pieces get no added outline (rule 8); the Pustule is a target and
# already has a dark rim from its cut.
JOBS = {
    # Stage 4 vessel walls, floors and flesh ground: mapped by tools/art/s4/flesh_rich.py since Dec 7 (deeper wine
    # recesses, gold veins with no olive), straight from the cutters, so not here
    # Stage 1 carrier: gunmetal and steel hull, its player-side cyan lights, amber running lights
    'st_carrier': {'ramps': ['gun', 'steel:5-9', 'cyan', 'amber'], 'smooth': 2},
    **{f'st_rotor_{i}': ['steel', 'gun'] for i in range(12)},
    # Stage 4 Pustule: drawn on the shared ramps by tools/art/s4/family.py since art step 5 (not mapped here)
}

def own(a, n):
    """no shared ramp fits (the Pustule's dulled ivory, Dec 5 Pat's pick; its family redraw is step 5): cut it to n of
    its own colours, no dither, so the painted grain becomes flat steps"""
    op = a[..., 3] >= 128; im = Image.fromarray(np.where(op[..., None], a[..., :3], 0).astype(np.uint8), 'RGB')
    q = im.quantize(n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal = np.array(q.getpalette()[:3 * n], float).reshape(-1, 3); idx = tidy(np.asarray(q).astype(int), op, np.zeros(n, bool))
    out = np.zeros_like(a); out[..., :3] = pal[idx].astype(np.uint8); out[..., 3] = np.where(op, 255, 0)
    return out

def run(a, job):
    if isinstance(job, str): return own(a, int(job.split(':')[1]))
    if isinstance(job, dict):
        kw = {k: v for k, v in job.items() if k not in ('ramps', 'part')}
        if job.get('part'):   # only the first of `part` side-by-side panels
            w = a.shape[1] // job['part']; out = a.copy(); out[:, :w] = to_ramps(a[:, :w], job['ramps'], **kw)[0]; return out
        return to_ramps(a, job['ramps'], **kw)[0]
    return to_ramps(a, job)[0]

if __name__ == '__main__':
    root = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'pixel')
    keys = sys.argv[1:] or list(JOBS)
    for k in keys:
        p = os.path.join(root, k + '.png'); a = np.asarray(Image.open(p).convert('RGBA'))
        before = len(np.unique(a[a[..., 3] > 0][:, :3], axis=0))
        out = run(a, JOBS[k])
        Image.fromarray(out, 'RGBA').save(p)
        print(k, before, '->', len(np.unique(out[out[..., 3] > 0][:, :3], axis=0)), 'colours')
