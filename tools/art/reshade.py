# Colour review re-shade (Dec 6 9:28 PM Pat: "I want all art to take advantage of the colors available maximum richness
# and depth"; 9:41 PM "Yes" to the size-based budget in graft-guide.md rule 7).
# Where two shades of the same hue touch with a big jump in lightness, the darker pixel of the pair takes the shared family
# colour (FAM) that sits halfway between them, so one hard band becomes two softer ones and forms read rounder. The
# halfway colour must match the pair's hue (it is the family colour nearest their OKLab midpoint, and close to it), so a
# sprite's hue never drifts: an earlier try that went by family steps greyed the Dreadnought's blue steel. The lighter pixel
# never changes, so highlights and the lit shape keep their size; only where both shades are two or more pixels deep, so
# panel lines, seams, glints and one-pixel details keep their contrast; ink, and pairs of different hues (flesh on steel, a glow
# on its housing), are never touched. A sprite stored doubled (2x2 blocks) is re-shaded in art pixels, so it stays on the
# grid (rule 1). Reserved colours (pickup gold, bullet pink, player cyan) are never picked as the halfway colour.
# Budget by size, in art pixels on the longer side: small (<48) up to 32 colours, mid (<112) up to 48, bosses and
# backgrounds up to 64. A family of frames (turn or flap frames) is changed only if every frame stays within it, so frames
# never disagree.
# Run it after the script that writes a sprite (it reads and writes art/pixel/<key>.png in place):
#   python3 tools/art/reshade.py [--dry] [--snap] key_or_prefix ...      e.g. st_drone st_bloom_r st_dn_
# --snap first moves near-miss shades (within 0.06 OKLab, same hue) onto the family colour, for script sprites off the families.
import sys, os, re
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from onramps import FAM, oklab
from steel.steellib import OUTLINE

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'pixel')
RESERVED = [(0xff, 0xcc, 0x22), (0xff, 0xc8, 0x5a), (0xff, 0xd2, 0x7a), (0xff, 0x5a, 0x6e), (0xff, 0xb0, 0xb8)]   # pickup gold, bullet pink
PAL = np.array(sorted({tuple(c) for v in FAM.values() for c in v} - set(RESERVED)), float); PALK = oklab(PAL)
DL = 0.075     # a lightness jump (OKLab L) this big or more is a hard band worth splitting (about two family steps)
HUE = 0.035    # pairs whose colour (a, b) differ by more than this are different materials; leave them
MID = 0.03     # the halfway family colour must be this close to the true midpoint

def budget(w, h):
    m = max(w, h)
    return 32 if m < 48 else 48 if m < 112 else 64

def doubled(a):
    h, w = a.shape[:2]
    if h % 2 or w % 2: return False
    same = (a[0::2, 0::2] == a[1::2, 0::2]).all(-1) & (a[0::2, 0::2] == a[0::2, 1::2]).all(-1) & (a[0::2, 0::2] == a[1::2, 1::2]).all(-1)
    return same.mean() >= 0.85    # mostly 2x2 blocks (the Dreadnought has 6 stray device pixels, the carrier and sky some
                                  # fine detail): re-shade on the art grid and leave every unchanged block exactly as it was

def halfway(k1, k2):
    """Index into PAL of the family colour between OKLab colours k1 (lighter) and k2 (darker), or -1."""
    m = (k1 + k2) / 2
    d = np.sqrt(((PALK - m) ** 2).sum(-1))
    ok = (PALK[:, 0] > k2[0] + 0.015) & (PALK[:, 0] < k1[0] - 0.015) & (d <= MID)
    if not ok.any(): return -1
    d[~ok] = 9
    return int(d.argmin())

def blend(a):
    """a: HxWx4 uint8 in art pixels. Returns the re-shaded copy and how many pixels changed."""
    h, w = a.shape[:2]
    op = a[..., 3] >= 128
    cols, inv = np.unique(a[..., :3].reshape(-1, 3), axis=0, return_inverse=True)
    inv = inv.reshape(h, w)
    K = oklab(cols.astype(float))
    lum = cols @ np.array([0.2126, 0.7152, 0.0722])
    usable = (lum >= 24) & ~(cols == np.array(OUTLINE)).all(1)
    for c in RESERVED: usable &= ~(cols == np.array(c)).all(1)
    ci = np.where(op, inv, -1)
    target = np.full((h, w), -1, int); memo = {}
    for dy, dx in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        # p is the lighter pixel, q its neighbour, which may take the halfway colour
        ys, xs = slice(max(0, dy), h + min(0, dy)), slice(max(0, dx), w + min(0, dx))
        yq, xq = slice(max(0, -dy), h + min(0, -dy)), slice(max(0, -dx), w + min(0, -dx))
        P, Q = ci[ys, xs], ci[yq, xq]
        good = (P >= 0) & (Q >= 0) & (P != Q)
        good &= usable[np.maximum(P, 0)] & usable[np.maximum(Q, 0)]
        kp, kq = K[np.maximum(P, 0)], K[np.maximum(Q, 0)]
        good &= (kp[..., 0] - kq[..., 0] >= DL) & (np.sqrt(((kp[..., 1:] - kq[..., 1:]) ** 2).sum(-1)) <= HUE)
        # q must be part of a band at least two pixels deep (the pixel beyond it the same colour), so engraved panel
        # lines, seams and one-pixel details keep their full contrast; only broad bands soften
        beyond = np.full_like(Q, -2)
        y2, x2 = slice(max(0, -2 * dy), h + min(0, -2 * dy)), slice(max(0, -2 * dx), w + min(0, -2 * dx))
        by, bx = slice(max(0, dy), max(0, dy) + (y2.stop - y2.start)), slice(max(0, dx), max(0, dx) + (x2.stop - x2.start))
        beyond[by, bx] = ci[y2, x2]
        good &= beyond == Q
        # and p must be broad too (the pixel behind it the same colour), so a one-pixel glint or star stays a point
        # instead of growing a soft cross around it
        behind = np.full_like(P, -2)
        y3, x3 = slice(max(0, 2 * dy), h + min(0, 2 * dy)), slice(max(0, 2 * dx), w + min(0, 2 * dx))
        cy, cx = slice(max(0, -dy), max(0, -dy) + (y3.stop - y3.start)), slice(max(0, -dx), max(0, -dx) + (x3.stop - x3.start))
        behind[cy, cx] = ci[y3, x3]
        good &= behind == P
        tq = target[yq, xq]
        for y, x in np.argwhere(good & (tq < 0)):
            pair = (P[y, x], Q[y, x])
            if pair not in memo: memo[pair] = halfway(K[pair[0]], K[pair[1]])
            tq[y, x] = memo[pair]
        target[yq, xq] = tq
    o = a.copy(); ch = np.argwhere(target >= 0)
    for y, x in ch: o[y, x, :3] = PAL[target[y, x]]
    return o, len(ch)

SNAP = 0.06   # --snap: a colour this close to a family colour, and of the same hue, moves onto it

def snap(a):
    """--snap: move each near-family colour onto the family colour nearest it, when the two share a hue, so script
    sprites drawn in their own near-miss shades join the shared families before re-shading. Ink and reserved colours
    stay. Returns the snapped copy and how many pixels moved."""
    op = a[..., 3] >= 128
    cols, inv = np.unique(a[..., :3].reshape(-1, 3), axis=0, return_inverse=True)
    K = oklab(cols.astype(float)); d = np.sqrt(((K[:, None] - PALK[None]) ** 2).sum(-1))
    ab = np.sqrt(((K[:, None, 1:] - PALK[None, :, 1:]) ** 2).sum(-1))
    d[ab > HUE] = 9; j = d.argmin(1); ok = d.min(1) <= SNAP
    lum = cols @ np.array([0.2126, 0.7152, 0.0722])
    ok &= (lum >= 24) & ~(cols == np.array(OUTLINE)).all(1)
    for c in RESERVED: ok &= ~(cols == np.array(c)).all(1)
    new = np.where(ok[:, None], PAL[j], cols).astype(np.uint8)
    o = a.copy(); o[..., :3] = np.where(op[..., None], new[inv.reshape(a.shape[:2])], a[..., :3])
    return o, int((op & ok[inv.reshape(a.shape[:2])] & (o[..., :3] != a[..., :3]).any(-1)).sum())

def ncol(a): return len(np.unique(a[a[..., 3] >= 128][:, :3], axis=0))

def family(k): return re.sub(r'(_r?\d+|\d+)$', '', k)

def plan(key, snapping=False):
    p = os.path.join(ROOT, key + '.png')
    a = np.array(Image.open(p).convert('RGBA'))
    d = doubled(a)
    art = a[0::2, 0::2] if d else a
    s, ns = snap(art) if snapping else (art, 0)
    b, n = blend(s); n += ns
    return dict(key=key, path=p, d=d, a=a, b=b, n=n, c0=ncol(art), c1=ncol(b), lim=budget(*art.shape[1::-1]))

if __name__ == '__main__':
    args = sys.argv[1:]; dry = '--dry' in args; sn = '--snap' in args; args = [x for x in args if x not in ('--dry', '--snap')]
    keys = sorted(f[:-4] for f in os.listdir(ROOT) if f.endswith('.png') and not f.endswith('_glow.png')
                  and not f[:-4].endswith('_shadow') and any(f.startswith(w) for w in args))
    fams = {}
    for k in keys: fams.setdefault(family(k), []).append(plan(k, sn))
    for fam, rs in fams.items():
        over = [r for r in rs if r['c1'] > r['lim'] and r['c1'] > r['c0']]
        for r in rs:
            note = ('over budget %d (%s), family kept' % (r['lim'], over[0]['key'])) if over else ''
            if not over and not dry and r['n']:
                if r['d']:
                    out = r['a'].copy(); hit = (r['b'] != r['a'][0::2, 0::2]).any(-1)
                    for oy in (0, 1):
                        for ox in (0, 1): out[oy::2, ox::2][hit] = r['b'][hit]
                else: out = r['b']
                Image.fromarray(out, 'RGBA').save(r['path'], optimize=True)
            print('%-24s colours %3d -> %3d  pixels %5d  %s' % (r['key'], r['c0'], r['c1'], r['n'], note))
