"""Turn a verified rig package (Name-Rig.json, Name-Banking-Atlas.png, source/*.png, SHA256SUMS) into the small
runtime copy the game embeds: art/rigs/<name>/. Dec 17, Kagura integration (issue #15).

The package itself stays immutable (it lives on lab/reproducible-toolkit under laboratory/<name>/). Here we check
its hashes and its rig contract, keep the hull atlas as it is (it is already drawn at game size), and shrink the
accessory textures (cloth, chain link, bell) to twice their largest drawn size, so the page never uploads or
minifies a 1-2 MB source picture every frame.

usage: python3 tools/art/rig_runtime.py <package dir> <Name> [out dir]
"""
import hashlib, json, shutil, sys
from pathlib import Path
from PIL import Image

# largest drawn size of each accessory at the 220 px hull width, doubled (see src/game/09e-rig.js)
ACCESSORY = {'sash_left': (320, 36), 'sash_right': (320, 36), 'link': (32, 16), 'bell': (28, 48)}

def fail(msg):
    raise SystemExit('rig_runtime: ' + msg)

def check(pkg, name):
    sums = {}
    for line in (pkg / 'SHA256SUMS').read_text().splitlines():
        if not line.strip():
            continue
        sha, path = line.split()
        f = (pkg / path).resolve()
        if not f.is_relative_to(pkg.resolve()):
            fail('path escapes package: ' + path)
        if hashlib.sha256(f.read_bytes()).hexdigest() != sha:
            fail('hash mismatch: ' + path)
        sums[path] = sha
    rig = json.loads((pkg / f'{name}-Rig.json').read_text())
    w, h, c, r = (rig[k] for k in ('frame_width', 'frame_height', 'columns', 'rows'))
    n = c * r
    ang, order, anc, piv = rig['angles'], rig['anchor_order'], rig['anchors_normalized'], rig['pivot']
    if not all(isinstance(v, int) and v > 0 for v in (w, h, c, r)): fail('grid')
    if len(ang) != n or 0 not in ang or any(b <= a for a, b in zip(ang, ang[1:])): fail('angles')
    if len(anc) != n or any(len(f) != len(order) for f in anc): fail('anchor layout')
    if len(piv) != 2 or not all(0 <= v <= 1 for f in anc for p in f for v in p) or not all(0 <= v <= 1 for v in piv): fail('coordinates')
    atlas = Image.open(pkg / f'{name}-Banking-Atlas.png').convert('RGBA')
    if atlas.size != (c * w, r * h): fail('atlas size')
    a = atlas.getchannel('A')
    for i, f in enumerate(anc):
        y, x = divmod(i, c)
        for key, (u, v) in zip(order, f):
            if a.getpixel((x * w + min(int(u * w), w - 1), y * h + min(int(v * h), h - 1))) < 128:
                fail(f'socket {key} uncovered in frame {i}')
    return rig, sums

def main():
    pkg, name = Path(sys.argv[1]), sys.argv[2]
    out = Path(sys.argv[3] if len(sys.argv) > 3 else f'art/rigs/{name.lower()}')
    rig, sums = check(pkg, name)
    out.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(pkg / f'{name}-Banking-Atlas.png', out / 'atlas.png')
    for key, size in ACCESSORY.items():
        src = pkg / 'source' / f'{key}.png'
        if src.exists():
            Image.open(src).convert('RGBA').resize(size, Image.LANCZOS).save(out / f'{key}.png', optimize=True)
    keep = {k: rig[k] for k in ('frame_width', 'frame_height', 'columns', 'rows', 'angles', 'anchor_order', 'anchors_normalized', 'pivot')}
    keep['source'] = {'package': f'laboratory/{name}', 'sha256': sums}
    (out / 'rig.json').write_text(json.dumps(keep, separators=(',', ':')))
    print(f'{name}: {len(rig["angles"])} poses, {sum(len(f) for f in rig["anchors_normalized"])} sockets ->', out)

if __name__ == '__main__':
    main()
