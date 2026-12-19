"""Build Hunter v03 game-pixel presentation assets from the approved private layers."""

import argparse
import hashlib
import json
import math
from pathlib import Path

from PIL import Image, ImageChops
import numpy as np

SIZE = (119, 170)
PIVOT = np.array([59.5, 79.0])
WORK = 4
PARTS = ('hull', 'wing_left', 'wing_right', 'engine_left', 'engine_right',
         'nose_left', 'nose_right', 'heart', 'sash_left', 'sash_right', 'sash_wrap')
ANGLES = range(-6, 7)


def blank():
    return Image.new('RGBA', tuple(n * WORK for n in SIZE))


def compose(images):
    out = blank()
    for image in images:
        out.alpha_composite(image)
    return out


def resize(image):
    return image.resize(SIZE, Image.Resampling.LANCZOS)


def transform(image, matrix, anchor, target):
    inverse = np.linalg.inv(matrix)
    offset = (anchor - inverse @ target) * WORK
    coefficients = (*inverse[0], offset[0], *inverse[1], offset[1])
    return image.transform(blank().size, Image.Transform.AFFINE, coefficients,
                           Image.Resampling.BICUBIC)


def rotation(degrees):
    angle = math.radians(degrees)
    return np.array([[math.cos(angle), -math.sin(angle)],
                     [math.sin(angle), math.cos(angle)]])


def angle_key(angle):
    return str(int(abs(angle))) if angle % 1 == 0 else f'{int(abs(angle))}_5'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    source, out = args.source, args.output
    art = out / 'art'
    art.mkdir(parents=True, exist_ok=True)
    entries = (source / 'SHA256SUMS').read_text().splitlines()
    for entry in entries:
        digest, path = entry.split(maxsplit=1)
        assert hashlib.sha256((source / path).read_bytes()).hexdigest() == digest, path
    registration = json.loads((source / 'registration.json').read_text())
    poses = registration['poses']
    layers, masks = {}, {}
    for name, pose in poses.items():
        original = Image.open(source / pose['reference']).convert('RGBA')
        full = Image.new('RGBA', original.size)
        layers[name] = {}
        masks[name] = {}
        for part, path in zip(PARTS, pose['layersBackToFront']):
            image = Image.open(source / path).convert('RGBA')
            full.alpha_composite(image)
            layers[name][part] = image.resize(blank().size, Image.Resampling.LANCZOS)
        difference = np.abs(np.asarray(full, dtype=np.int16) - np.asarray(original, dtype=np.int16))
        visible = np.asarray(original)[:, :, 3] != 0
        assert difference[visible].max() <= 1 and np.array_equal(np.asarray(full)[:, :, 3], np.asarray(original)[:, :, 3])
        for path in pose['lightMasks']:
            part = Path(path).stem.removesuffix('_light_mask')
            masks[name][part] = Image.open(source / path).convert('RGBA').resize(blank().size, Image.Resampling.LANCZOS)

    manifest = {}
    rig = {'bank': {}, 'roll': {}, 'tail': {}, 'tips': {}, 'seam': {}, 'spear': {}, 'heart': {}, 'frames': {}}
    review = Image.new('RGBA', (SIZE[0] * 7, SIZE[1] * 4), (15, 20, 28, 255))

    def save(key, image):
        image.save(art / f'{key}.png', optimize=True)
        manifest[key] = {'w': image.width, 'h': image.height, 'px': PIVOT[0] - image.width / 2,
                         'py': PIVOT[1] - image.height / 2}

    def anchors(name, part, index):
        return np.array(poses[name][part][index], dtype=float) / 8

    def points(image, origin=PIVOT):
        ys, xs = np.where(np.asarray(image)[:, :, 3] >= 100)
        return [[float(x - origin[0]), float(y - origin[1]), round(math.hypot(x-origin[0], y-origin[1]), 2)]
                for x, y in zip(xs, ys)]

    for pose in range(4):
        focus = pose / 3
        name = 'neutral' if pose < 2 else 'focus'
        for bank in ANGLES:
            b = bank / 6
            angle = bank * 7.5
            angle_name = ('-' if bank < 0 else '') + angle_key(angle)
            key = f'hb{pose}_{"m" if bank < 0 else "p"}{angle_key(angle)}'
            frames, lights, sockets = {}, [], {}
            # Keep heart and central torso at their approved registration. The near wing
            # extends as a rigid assembly; the inside wing folds about its own hinge.
            torso = np.diag([1 - 0.14 * abs(b), 1.0])
            for part in PARTS:
                source_name = name
                matrix = torso.copy()
                anchor = target = PIVOT
                side = -1 if part.endswith('_left') else 1
                index = 0 if side == -1 else 1
                if part.startswith('wing_'):
                    anchor = anchors(name, 'wingPivotsPx', index)
                    target = (1-focus)*anchors('neutral', 'wingPivotsPx', index) + focus*anchors('focus', 'wingPivotsPx', index)
                    target = PIVOT + torso @ (target-PIVOT)
                    # Intermediate folds are rigid rotations from their nearest authored endpoint.
                    fold = (focus - (0 if name == 'neutral' else 1)) * side * 48
                    inside = side * b
                    matrix = rotation(fold - side * inside * 16) @ np.diag([1 - 0.30*inside - 0.10*abs(b), 1 + 0.05*inside])
                elif part.startswith('engine_'):
                    anchor = anchors(name, 'enginePivotsPx', index)
                    target = PIVOT + torso @ (anchor-PIVOT)
                    matrix = np.diag([1 + 0.10*side*b, 1 - 0.04*side*b])
                    nozzle = target + matrix @ (anchors(name, 'nozzlesPx', index)-anchor)
                    sockets['nl' if side == -1 else 'nr'] = (nozzle-PIVOT).round(3).tolist()
                elif part.startswith('sash_') and part != 'sash_wrap':
                    anchor = anchors(name, 'sashRootsPx', index)
                    target = PIVOT + torso @ (anchor-PIVOT)
                    matrix = np.diag([1 - 0.10*abs(b), 1])
                    sockets['tl' if side == -1 else 'tr'] = (target-PIVOT).round(3).tolist()
                elif part.startswith('nose_'):
                    anchor = anchors(name, 'noseHingesPx', index)
                    target = PIVOT + torso @ (anchor-PIVOT)
                    matrix = torso
                image = layers[source_name][part]
                frames[part] = transform(image, matrix, anchor, target)
                if part in masks[source_name]:
                    mask = transform(masks[source_name][part], matrix, anchor, target)
                    lights.append(mask)
                    if part == 'heart':
                        rig['heart'][key] = [v for p in points(resize(mask)) for v in p[:2]]

            # Body and sash remain separate so the runtime can deform the cloth without
            # re-sampling the armor. The wrap covers the pinned roots.
            body = resize(compose(frames[p] for p in PARTS if p not in ('sash_left', 'sash_right')))
            save(key, body)
            for side in ('left', 'right'):
                part = f'sash_{side}'
                cloth = frames[part]
                if pose >= 2:
                    index = 0 if side == 'left' else 1
                    origin = anchors('neutral', 'sashRootsPx', index)
                    target = PIVOT + np.array(sockets['t'+side[0]])
                    # The approved Focus cutout is occluded. Fill only the concealed
                    # strip from the full neutral sash; drawing it behind the armor
                    # exposes continuity when the moving cloth swings out.
                    under = transform(layers['neutral'][part], np.diag([0.80*(1-0.10*abs(b)), 1]), origin, target)
                    cover = compose(frames[p] for p in PARTS if p not in ('sash_left', 'sash_right')).getchannel('A')
                    under.putalpha(ImageChops.multiply(under.getchannel('A'), cover))
                    under.alpha_composite(cloth)
                    cloth = under
                save(f'{key}_s{side[0]}', resize(cloth))
            full = resize(compose(frames[p] for p in PARTS))
            if bank % 2 == 0:
                review.alpha_composite(full, ((bank+6)//2*SIZE[0], pose*SIZE[1]))
            if bank == 0 and pose in (0, 3):
                endpoint = Image.open(source / poses[name]['reference']).convert('RGBA').resize(SIZE, Image.Resampling.LANCZOS)
                endpoint.save(out / f'{name}-approved.png')
                full.save(out / f'{name}-assembled.png')
            sockets['cl'] = (torso @ np.array([-8.56, 10.16])).round(3).tolist()
            sockets['cr'] = (torso @ np.array([9.5, 21.44])).round(3).tolist()
            # The former chain attachment coordinates were on the old torso. Snap
            # visual cloth/chain anchors to the nearest opaque point of the new armor.
            ys, xs = np.where(np.asarray(body)[:, :, 3] >= 160)
            candidates = np.column_stack((xs, ys)) - PIVOT
            for socket in ('tl', 'tr', 'cl', 'cr'):
                distances = np.linalg.norm(candidates - sockets[socket], axis=1)
                best = int(distances.argmin())
                if distances[best] > 1.0:
                    assert distances[best] <= 5.0, (key, socket, distances[best])
                    sockets[socket] = candidates[best].tolist()
            rig['frames'][key] = sockets
            if pose == 0:
                rig['bank'][angle_name] = sockets
            tips = []
            for part in ('nose_left', 'nose_right'):
                ys, xs = np.where(np.asarray(resize(frames[part]))[:, :, 3] >= 96)
                y = int(ys.min()); x = float(np.mean(xs[ys == y]))
                tips.append([x-PIVOT[0], y-PIVOT[1]])
            rig['tips'][key] = tips if pose < 3 else [[sum(p[0] for p in tips)/2, min(p[1] for p in tips)]]
            light_pixels = resize(compose(lights))
            rig['seam'][key] = [v for p in points(light_pixels) if p[2] < 40 for v in p]
            rig['spear'][key] = [v for p in points(light_pixels) if p[1] < -10 for v in p]

    # A projected 2D victory roll uses the approved neutral front and back-side
    # silhouette proxy. No invented backside surface or gameplay change.
    neutral_body = Image.open(art / 'hb0_p0.png').resize(blank().size, Image.Resampling.NEAREST)
    neutral_sashes = [Image.open(art / ('hb0_p0_s'+s+'.png')).resize(blank().size, Image.Resampling.NEAREST) for s in ('l', 'r')]
    for angle in range(-165, 181, 15):
        if angle == 0:
            continue
        key = f'hr_{"m" if angle < 0 else "p"}{abs(angle)}'
        factor = math.cos(math.radians(angle))
        factor = math.copysign(max(0.14, abs(factor)), factor)
        matrix = np.diag([factor, 1])
        save(key, resize(transform(neutral_body, matrix, PIVOT, PIVOT)))
        for side, sash in zip(('l', 'r'), neutral_sashes):
            save(key+'_s'+side, resize(transform(sash, matrix, PIVOT, PIVOT)))
        rig['roll'][str(angle)] = {k: (matrix @ v).round(3).tolist() for k,v in rig['bank']['0'].items()}

    # Preserve the existing torn-cloth path with real v03 full-master cutouts.
    for side in ('l', 'r'):
        image = Image.open(art / f'hb0_p0_s{side}.png')
        bounds = image.getbbox()
        root = rig['bank']['0']['t'+side]
        cropped = image.crop(bounds)
        cropped.save(art / f'hv_t{side}.png')
        manifest[f'hv_t{side}'] = {'w': cropped.width, 'h': cropped.height, 'px': 0, 'py': 0}
        rig['tail'][side] = [bounds[0]-PIVOT[0]-root[0], bounds[1]-PIVOT[1]-root[1]]

    assert len(rig['frames']) == 52 and len(rig['roll']) == 23
    for frame in rig['frames'].values():
        assert set(frame) == {'nl', 'nr', 'tl', 'tr', 'cl', 'cr'}
        for x, y in frame.values():
            assert 0 <= x+PIVOT[0] < SIZE[0] and 0 <= y+PIVOT[1] < SIZE[1]
    (out / 'manifest.json').write_text(json.dumps(manifest, separators=(',', ':'))+'\n')
    (out / 'hunter_rig.json').write_text(json.dumps(rig, separators=(',', ':'))+'\n')
    review.save(out / 'review.png')
    print(f'PASS {len(entries)} source hashes, both registered reconstructions, 52 bank/Focus frames, 23 roll frames, {len(manifest)} textures')


if __name__ == '__main__':
    main()
