"""Replace the provisional Hunter roll with the approved side and underside masters."""

import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image

from build import PARTS, PIVOT, SIZE, blank, compose, resize, transform


def checked_layers(root, paths, reference):
    master = Image.open(root / reference).convert('RGBA')
    full = Image.new('RGBA', master.size)
    layers = []
    for path in paths:
        image = Image.open(root / path).convert('RGBA')
        full.alpha_composite(image)
        layers.append(image.resize(blank().size, Image.Resampling.LANCZOS))
    a, b = np.asarray(full, dtype=np.int16), np.asarray(master, dtype=np.int16)
    assert np.array_equal(a[:, :, 3], b[:, :, 3])
    assert np.abs(a-b)[b[:, :, 3] != 0].max() <= 1, reference
    return layers


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('front', type=Path)
    p.add_argument('roll', type=Path)
    p.add_argument('output', type=Path)
    args = p.parse_args()
    front, source, out = args.front, args.roll, args.output
    rows = (source / 'SHA256SUMS').read_text().splitlines()
    for row in rows:
        digest, path = row.split(maxsplit=1)
        assert hashlib.sha256((source / path).read_bytes()).hexdigest() == digest, path
    front_reg = json.loads((front / 'registration.json').read_text())
    roll_reg = json.loads((source / 'registration.json').read_text())
    for key in ('canvas', 'pivotPx', 'pixelsPerUnit', 'gameFrame'):
        assert roll_reg[key] == front_reg[key], key
    neutral = front_reg['poses']['neutral']
    front_layers = checked_layers(front, neutral['layersBackToFront'], neutral['reference'])
    body = compose(layer for part, layer in zip(PARTS, front_layers) if part not in ('sash_left', 'sash_right'))
    views = {0: (body, front_layers[8], front_layers[9])}
    anchors = {0: {'nl': neutral['nozzlesPx'][0], 'nr': neutral['nozzlesPx'][1],
                   'tl': neutral['sashRootsPx'][0], 'tr': neutral['sashRootsPx'][1]}}
    for definition in roll_reg['views'].values():
        angle = definition['rollDegrees'] % 360
        layers = checked_layers(source, definition['layersBackToFront'], definition['reference'])
        if len(layers) == 2:
            views[angle] = (layers[0], layers[1] if angle == 90 else blank(), layers[1] if angle == 270 else blank())
            anchors[angle] = {'nl': definition['nozzlePx'], 'nr': definition['nozzlePx'],
                              'tl': [476, 775], 'tr': [476, 775]}
        else:
            views[angle] = tuple(layers)
            anchors[angle] = {'nl': definition['nozzlesPx'][0], 'nr': definition['nozzlesPx'][1],
                              'tl': definition['sashRootsPx'][0], 'tr': definition['sashRootsPx'][1]}
    views[360], anchors[360] = views[0], anchors[0]
    rig_path = out / 'hunter_rig.json'
    rig = json.loads(rig_path.read_text())
    review = Image.new('RGBA', (SIZE[0]*8, SIZE[1]*3), (15, 20, 28, 255))
    for i, angle in enumerate(range(0, 360, 15)):
        if angle == 0:
            review.alpha_composite(resize(compose(views[0])), (0, 0))
            continue
        side = 90 if angle < 180 else 270
        side_distance = abs(angle-side)
        if side_distance <= 15:
            chosen = side
            # The side painting already has its own thickness. Avoid stretching
            # its narrow feathers across the width of the front or creating ghosts.
            width = 1 + 0.20*side_distance/15
        else:
            chosen = min((0, 180, 360), key=lambda a: abs(angle-a))
            width = math.cos(math.radians(angle-chosen))
        matrix = np.diag([width, 1.0])
        final = views[chosen] if angle == chosen else tuple(transform(layer, matrix, PIVOT, PIVOT) for layer in views[chosen])
        canonical = angle if angle <= 180 else angle-360
        key = f'hr_{"m" if canonical < 0 else "p"}{abs(canonical)}'
        for suffix, layer in zip(('', '_sl', '_sr'), final):
            resize(layer).save(out / 'art' / f'{key}{suffix}.png', optimize=True)
        sockets = {name: (matrix @ (np.array(px)/8-PIVOT)).round(3).tolist() for name, px in anchors[chosen].items()}
        # Chain is drawn only near the front; keep its front attachment semantics.
        for name in ('cl', 'cr'):
            sockets[name] = (matrix @ rig['bank']['0'][name]).round(3).tolist()
        rig['roll'][str(canonical)] = sockets
        review.alpha_composite(resize(compose(final)), ((i%8)*SIZE[0], (i//8)*SIZE[1]))
    assert len(rig['roll']) == 23
    rig_path.write_text(json.dumps(rig, separators=(',', ':'))+'\n')
    review.save(out / 'roll-review.png')
    print(f'PASS {len(rows)} supplementary hashes, 3 exact master reconstructions, 23 updated victory cells')


if __name__ == '__main__':
    main()
