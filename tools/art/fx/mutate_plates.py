"""Mutated plate sprites: a plate held long enough calcifies into bone (Pat, v35). Every kind is the same bone;
what it became shows in the game's overlays (barb thorns, the mirror glint, the red sap drip). The game fades a
held plate from steel into this art over its 14 seconds, so a mutation is seen coming. Writes art/pixel/st_lpm{lv}_{p}.png and
adds manifest entries copied from the plain plates. Run from the repo root: python3 tools/art/fx/mutate_plates.py"""
import json
from PIL import Image

STEEL = [(16, 18, 22), (34, 38, 46), (54, 61, 72), (83, 92, 106), (130, 140, 154), (196, 204, 214)]
RAMP = {
    'sap':    [(30, 26, 20), (64, 56, 44), (108, 96, 78), (158, 146, 122), (208, 198, 174), (246, 240, 222)],
    'barb':   [(30, 26, 20), (64, 56, 44), (108, 96, 78), (158, 146, 122), (208, 198, 174), (246, 240, 222)],
    'mirror': [(30, 26, 20), (64, 56, 44), (108, 96, 78), (158, 146, 122), (208, 198, 174), (246, 240, 222)],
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
