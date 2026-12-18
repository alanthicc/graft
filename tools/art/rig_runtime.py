"""Turn a verified rig package into the runtime copy the game embeds: art/rigs/<name>/.
Dec 17-18, Kagura integration (issue #15). Ported from Codex's lab importer (laboratory/foundry/import_enemy.py at
0634d199) so the game and the lab make byte-for-byte the same pictures; this writes PNG files instead of data URLs.

Inputs: the package dir (Name-Rig.json, Name-Banking-Atlas.png, source/*.png, SHA256SUMS; kept immutable on
lab/reproducible-toolkit under laboratory/<name>/) and the runtime spec tools/art/rigs/<Name>.runtime.json (frame
size in game units, cloth and chain materials, shell ports).
Checks: hashes and path escape, the exact file set, the rig contract, atlas size, angle order, anchor layout,
coordinates, every frame has alpha and every socket sits on the hull.
Outputs, per look (1 Classic at 2x, 2 Neo Arcade, 3 Modern): m<mode>_atlas.png (every pose shrunk to the runtime
frame) and m<mode>_<texture>.png. Classic and Neo snap every pixel to shared FAM steps; Modern keeps its shading
and only moves pixels out of the reserved bands (pink/red, amber/gold, cyan) and away from pickup gold.
rig.json holds the rig contract plus the spec (with each material's socket index).

usage: python3 tools/art/rig_runtime.py <package dir> <Name> [out dir]
"""
from pathlib import Path
import hashlib, json, sys
import numpy as np
from PIL import Image

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from onramps import FAM, GOLD, oklab

def require(ok, message):
    if not ok:
        raise SystemExit('rig_runtime: ' + message)

def reserved(rgb):
    # bright chromatic bands bodies may not use: pink/red through amber/gold, and cyan
    r, g, b = rgb.astype(float).T
    return ((r >= 155) & (r - g >= 40) & (r >= b)) | ((g >= 155) & (b >= 155) & (r + 30 < g))

def palette(stride):
    colors = np.array([c for k in ('grey', 'bone', 'shell', 'rust', 'slate_dusk', 'flesh') for c in FAM[k][::stride]], dtype=np.uint8)
    distance = np.linalg.norm(oklab(colors.astype(float))[:, None] - GOLD, axis=2)
    return colors[(distance.min(1) >= .07) & ~reserved(colors)]

def convert(im, mode):
    a = np.array(im, dtype=np.uint8)
    rgb, visible = a[:, :, :3], a[:, :, 3] > 0
    colors = rgb[visible]
    pal = palette(2 if mode == 1 else 1)
    lab = oklab(pal.astype(float))
    for start in range(0, len(colors), 8192):
        chunk = colors[start:start + 8192]
        x = oklab(chunk.astype(float))
        mask = reserved(chunk) | (np.linalg.norm(x[:, None] - GOLD, axis=2).min(1) < .07)
        if mode != 3:
            mask[:] = True
        d = (x[mask, None] - lab) * [1.3, 1, 1]
        chunk[mask] = pal[np.square(d).sum(2).argmin(1)]
    require(not reserved(colors).any(), 'reserved body tone')
    if mode != 3:
        require(set(map(tuple, np.unique(colors, axis=0))) <= set(map(tuple, pal)), 'ramp mismatch')
    rgb[visible] = colors
    rgb[~visible] = 0
    return Image.fromarray(a)

def main(root, name, out):
    spec = json.loads((Path(__file__).parent / 'rigs' / (name + '.runtime.json')).read_text())
    files = {}
    for line in (root / 'SHA256SUMS').read_text().splitlines():
        sha, path = line.split()
        file = (root / path).resolve()
        require(file.is_relative_to(root.resolve()) and path not in files, 'path ' + path)
        data = file.read_bytes()
        require(hashlib.sha256(data).hexdigest() == sha, 'hash mismatch ' + path)
        files[path] = file
    require(set(files) == {spec['rig'], spec['atlas'], *spec['masters'], *(t[0] for t in spec['textures'].values())}, 'manifest entries')
    def png(path):
        im = Image.open(files[path])
        require(im.format == 'PNG' and 'A' in im.getbands(), path)
        return im.convert('RGBA')
    rig = json.loads(files[spec['rig']].read_text())
    require(all(rig[k] == v for k, v in spec['contract'].items()), 'rig contract')
    w, h, c, r = [rig[k] for k in ('frame_width', 'frame_height', 'columns', 'rows')]
    atlas = png(spec['atlas'])
    require(atlas.size == (w * c, h * r), 'atlas size')
    angles, order = rig['angles'], rig['anchor_order']
    require(len(angles) == r * c and 0 in angles and np.all(np.diff(angles) > 0), 'angles')
    sockets = np.asarray(rig['anchors_normalized'], float)
    require(sockets.shape == (r * c, len(order), 2) and len(set(order)) == len(order), 'anchor layout')
    for points in (sockets, np.asarray(rig['pivot'])):
        require(np.all((points >= 0) & (points <= 1)), 'invalid coordinates')
    for m in spec['materials']:
        m['index'] = order.index(m['socket'])
    frames = []
    for i, frame in enumerate(sockets):
        y, x = divmod(i, c)
        cell = atlas.crop((x * w, y * h, (x + 1) * w, (y + 1) * h))
        require(cell.getchannel('A').getextrema() == (0, 255), f'alpha frame {i}')
        for key, (u, v) in zip(order, frame):
            require(cell.getpixel((min(int(u * w), w - 1), min(int(v * h), h - 1)))[3] >= 128, f'uncovered socket {key} in frame {i}')
        frames.append(cell)
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob('*.png'):
        old.unlink()
    for mode, scale in [(1, 2), (2, 1), (3, 1)]:
        W, H = spec['runtime']
        require(W % scale == H % scale == 0, 'non-integer scale')
        W, H = W // scale, H // scale
        sheet = Image.new('RGBA', (c * W, r * H))
        for i, cell in enumerate(frames):
            sheet.paste(cell.resize((W, H), Image.Resampling.LANCZOS), (i % c * W, i // c * H))
        convert(sheet, mode).save(out / f'm{mode}_atlas.png', optimize=True)
        for key, (path, tw, th) in spec['textures'].items():
            im = png(path)
            im = im.crop(im.getchannel('A').point(lambda a: 255 if a >= 32 else 0).getbbox())
            convert(im.resize((tw, th), Image.Resampling.LANCZOS), mode).save(out / f'm{mode}_{key}.png', optimize=True)
    keep = {k: rig[k] for k in ('frame_width', 'frame_height', 'columns', 'rows', 'angles', 'anchor_order', 'anchors_normalized', 'pivot')}
    keep['spec'] = {k: spec[k] for k in ('runtime', 'materials', 'shell')}
    keep['source'] = {'package': name, 'sha256': {p: hashlib.sha256(f.read_bytes()).hexdigest() for p, f in sorted(files.items())}}
    (out / 'rig.json').write_text(json.dumps(keep, separators=(',', ':')))
    print(name, len(frames), 'poses,', sockets.size // 2, 'sockets, 3 palettes checked ->', out)

if __name__ == '__main__':
    a = sys.argv[1:]
    require(len(a) in (2, 3), 'usage: rig_runtime.py <package dir> <Name> [out dir]')
    main(Path(a[0]), a[1], Path(a[2]) if len(a) == 3 else Path(__file__).resolve().parents[2] / 'art' / 'rigs' / a[1].lower())
