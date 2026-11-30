"""The rival grafter (Pat, v35: "Let's try black"). A black mirror of the player's ship and its level-0 plates:
steel goes to near-black blue, the red graft flesh to magenta, the cyan canopy and engines stay cold cyan.
The game flips it nose down. Writes art/pixel/st_rival.png and st_lpr_{p}.png (p 0..35) with manifest
entries copied from st_ship and st_lp0_{p}. Run from the repo root: python3 tools/art/fx/rival.py"""
import colorsys, json
from PIL import Image

BODY = [(4, 4, 8), (12, 12, 22), (24, 26, 42), (44, 48, 74), (84, 92, 130), (170, 180, 230)]
ACCENT = [(30, 4, 20), (110, 10, 70), (230, 40, 140), (255, 170, 220)]
GLOW = [(10, 30, 40), (40, 170, 200), (200, 250, 255)]

def lerp(ramp, u):
    u = max(0, min(1, u)) * (len(ramp) - 1); i = min(int(u), len(ramp) - 2); f = u - i
    return tuple(int(ramp[i][k] + (ramp[i + 1][k] - ramp[i][k]) * f) for k in range(3))

def recolor(im):
    im = im.convert('RGBA'); px = im.load(); out = Image.new('RGBA', im.size); o = out.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if v < 0.09: c = (r, g, b)                              # the black outline stays
            elif s < 0.3: c = lerp(BODY, min(1, v * 1.08))          # steel
            elif h > 0.85 or h < 0.05: c = lerp(ACCENT, v)          # red graft flesh
            else: c = lerp(GLOW, v)                                 # cyan canopy and engines
            o[x, y] = c + (a,)
    return out

def main():
    man = json.load(open('art/pixel/manifest.json'))
    recolor(Image.open('art/pixel/st_ship.png')).save('art/pixel/st_rival.png'); man['st_rival'] = dict(man['st_ship'])
    for p in range(36):
        recolor(Image.open(f'art/pixel/st_lp0_{p}.png')).save(f'art/pixel/st_lpr_{p}.png'); man[f'st_lpr_{p}'] = dict(man[f'st_lp0_{p}'])
    json.dump(man, open('art/pixel/manifest.json', 'w'), indent=1, sort_keys=True)
    print('wrote the rival ship and 36 plates')

if __name__ == '__main__':
    main()
