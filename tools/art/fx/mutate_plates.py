"""Mutated plate sprites: each Lancer plate recoloured for the mutation its ring grows into.
Ring 0 (plates 0-5) -> sap (blood red with bright flecks), ring 1 (6-17) -> barb (dark green steel),
ring 2 (18-35) -> mirror (polished chrome with a cold sheen). Writes art/pixel/st_lpm{lv}_{p}.png and
adds manifest entries copied from the plain plates. Run from the repo root: python3 tools/art/fx/mutate_plates.py"""
import json
from PIL import Image

STEEL = [(16, 18, 22), (34, 38, 46), (54, 61, 72), (83, 92, 106), (130, 140, 154), (196, 204, 214)]
RAMP = {
    'sap':    [(30, 6, 10), (66, 14, 22), (108, 24, 34), (156, 40, 48), (210, 76, 78), (255, 150, 138)],
    'barb':   [(12, 20, 10), (30, 46, 22), (52, 76, 34), (86, 118, 52), (132, 172, 82), (200, 238, 150)],
    'mirror': [(22, 30, 40), (50, 70, 88), (84, 118, 138), (126, 166, 184), (176, 212, 226), (236, 250, 255)],
}
def kind_of(p): return 'sap' if p < 6 else 'barb' if p < 18 else 'mirror'

def mutate(im, kind):
    im = im.convert('RGBA'); px = im.load(); w, h = im.size; ramp = RAMP[kind]
    out = Image.new('RGBA', (w, h)); o = out.load()
    for y in range(h):
        for x in range(w):
            c = px[x, y]
            if c[3] == 0: continue
            rgb = c[:3]
            if rgb in STEEL:
                i = STEEL.index(rgb)
                if kind == 'mirror' and i >= 2 and (x + y) % 10 in (0, 1): i = min(5, i + 2)   # diagonal sheen bands
                if kind == 'sap' and i >= 2 and (x * 3 + y * 5) % 11 == 0: o[x, y] = (255, 120, 110, c[3]); continue  # bright blood flecks
                o[x, y] = ramp[i] + (c[3],)
            else:
                o[x, y] = c
    return out

def main():
    man = json.load(open('art/pixel/manifest.json'))
    for lv in range(6):
        for p in range(36):
            k = f'st_lp{lv}_{p}'; im = Image.open(f'art/pixel/{k}.png')
            mutate(im, kind_of(p)).save(f'art/pixel/st_lpm{lv}_{p}.png')
            man[f'st_lpm{lv}_{p}'] = dict(man[k])
    json.dump(man, open('art/pixel/manifest.json', 'w'), indent=1, sort_keys=True)
    print('wrote', 6 * 36, 'mutated plates')

if __name__ == '__main__':
    main()
