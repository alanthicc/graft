"""Prepare the approved Spear v06 bank atlas and an isolated cumulative High Orbit preview."""
import base64
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import zipfile

sys.dont_write_bytecode = True
import numpy as np
from PIL import Image
from import_enemy import convert, require

HERE = Path(__file__).resolve().parent
LOCAL = HERE.parents[1] / '.graft-local'
OUT = LOCAL / 'spear-v06'
SOURCE = LOCAL / 'concepts/Spear/v06'
PACKAGE = HERE / 'spear-v06'
REV = '3d6993495a369958b7d55e3a92ef49bd4131d696'
ZIP_SHA = '4037d8c749e9bc4365759500e7120331380a23c3cc1914e33b8120ec416c0673'
MODES = ['classic', 'neo', 'modern']


def sha(data):
    return hashlib.sha256(data).hexdigest()


def load_source():
    archive = SOURCE.parents[1] / 'Spear-v06.zip'
    require(sha(archive.read_bytes()) == ZIP_SHA, 'Approved archive')
    hashes = {}
    with zipfile.ZipFile(archive) as z:
        for line in (SOURCE / 'SHA256SUMS').read_text().splitlines():
            digest, name = line.split('  ', 1)
            path = (SOURCE / name).resolve()
            require(path.is_relative_to(SOURCE.resolve()) and name not in hashes, name)
            entry, = [n for n in z.namelist() if n == name or n.endswith('/' + name)]
            require(sha(path.read_bytes()) == digest == sha(z.read(entry)), name)
            hashes[name] = digest
    reg = json.loads((SOURCE / 'registration.json').read_text())
    require(len(hashes) == 14 and set(hashes) == set(reg['layersBackToFront'] + [
        'approved.png', 'reference.png', 'source.png', 'registration.json', 'notes.txt', 'extras/vane_study.png']), 'Inventory')
    require(reg['canvas'] == [784, 1344] and reg['gameFrame'] == [98, 168] and reg['pivotPx'] == [392, 672]
            and reg['portsPx'] == {'left': [80, 976], 'right': [712, 976], 'center': [384, 1328]}, 'Registration')
    return reg, hashes


def bank_upper(image, bank, fade_start=420, fade_end=670, shift_per_bank=5, compression=.018):
    """Compress the upper hull asymmetrically, tapering to fixed armor above the guns."""
    w, h = image.size
    pivot = w / 2
    # Horizontal mesh rows use inverse source coordinates; all lower gun sockets stay static.
    mesh = []
    for top in range(0, h, 16):
        bottom = min(h, top + 16)
        def edges(y):
            weight = 1 - min(1, max(0, (y - fade_start) / (fade_end - fade_start)))
            shift = bank * shift_per_bank * weight
            scale = 1 - abs(bank) * compression * weight
            return (pivot + (-pivot - shift) / scale, pivot + (pivot - shift) / scale)
        l0, r0 = edges(top)
        l1, r1 = edges(bottom)
        mesh.append(((0, top, w, bottom), (l0, top, l1, bottom, r1, bottom, r0, top)))
    return image.transform((w, h), Image.Transform.MESH, mesh, Image.Resampling.BICUBIC)


def generate(dest):
    reg, hashes = load_source()
    layers = {name: Image.open(SOURCE / name).convert('RGBA') for name in reg['layersBackToFront']}
    size = tuple(reg['canvas'])
    require(all(layer.size == size for layer in layers.values()), 'Layer registration')
    poses = []
    frames = []
    for bank in range(-3, 4):
        vane_scales = []
        composite = Image.new('RGBA', size)
        for name, layer in layers.items():
            if bank and name.startswith('parts/vane_'):
                side = int(name.endswith('right.png'))
                pivot = reg['suggestedVanePivotsPx'][side]
                scale = 1 - abs(bank) * (.055 if (bank > 0) == (side == 0) else .012)
                vane_scales.append(scale)
                layer = layer.transform(size, Image.Transform.AFFINE,
                                        (1/scale, 0, pivot[0]*(1-1/scale), 0, 1, 0), Image.Resampling.BICUBIC)
                layer = bank_upper(layer, bank)
            elif bank and name in ('hull.png', 'parts/lamp.png'):
                layer = bank_upper(layer, bank)
            composite.alpha_composite(layer)
        if not bank:
            reference = np.asarray(Image.open(SOURCE / 'reference.png').convert('RGBA'), dtype=int)
            delta = np.abs(np.asarray(composite, dtype=int) - reference)
            # Independent composites can round color and alpha by one level.
            require(delta.max() <= 1, 'Neutral reconstruction')
            vane_scales = [1, 1]
        alpha = np.asarray(composite)[:, :, 3]
        require(not alpha[[0, -1], :].any() and not alpha[:, [0, -1]].any(), f'Clipped bank {bank}')
        for name, (x, y) in reg['portsPx'].items():
            require(alpha[y-2:y+3, x-2:x+3].min() >= 200, f'Uncovered {name} bank {bank}')
        # Both vane roots retain opaque coverage after banking.
        for x, y in reg['suggestedVanePivotsPx']:
            require(alpha[y-5:y+6, x-5:x+6].min() >= 230, f'Uncovered root bank {bank}')
        frame = composite.resize((98, 168), Image.Resampling.LANCZOS)
        for x, y in [(10, 122), (89, 122), (48, 166)]:
            require(frame.getpixel((x, y))[3] >= 150, f'Port resampling bank {bank}')
        frames.append(frame)
        poses.append({'bank': bank, 'vaneScaleX': vane_scales, 'upperShiftPx': bank * 5})

    # Every production treatment is on one art-pixel grid, including Classic.
    for mode, key in enumerate(MODES, 1):
        sheet = Image.new('RGBA', (7*98, 168))
        for i, frame in enumerate(frames):
            sheet.paste(frame, (i*98, 0))
        (dest / f'{key}.png').write_bytes(base64.b64decode(convert(sheet, mode).split(',')[1]))
    rig = dict(registration=reg, sourceSHA256=hashes, approvedArchiveSHA256=ZIP_SHA, revision=REV,
               poses=poses, columns=7, frame=[98, 168], bankIndexOffset=3, collision=[[0,-12,30],[0,-56,16],[0,30,18]])
    (dest / 'Spear.rig.json').write_text(json.dumps(rig, indent=2) + '\n')
    print('PASS archive + 14 files, neutral composite, seven banks, three ports, two vane roots, bounds and 1x grid')


def patch(text, old, new):
    require(text.count(old) == 1, old)
    return text.replace(old, new)


def build(out=OUT, with_audit=None):
    out.mkdir(exist_ok=True)
    archive = out / 'base.tar'
    subprocess.run(['git', 'archive', REV, 'godot', '-o', str(archive)], cwd=HERE.parents[1], check=True)
    with tarfile.open(archive) as tar:
        tar.extractall(out, filter='data')
    project = out / 'godot'
    dest = project / 'spear'
    dest.mkdir(exist_ok=True)
    if '--source' in sys.argv:
        generate(dest)
    else:
        for name in [*(f'{mode}.png' for mode in MODES), 'Spear.rig.json']:
            shutil.copy(PACKAGE / name, dest)
    pod = project / 'pod'
    pod.mkdir(exist_ok=True)
    for mode in MODES:
        shutil.copy(HERE / 'pod-v04' / f'{mode}.png', pod)
    scripts = project / 'scripts'
    stage = (scripts / 'stage.gd').read_text(encoding='utf8')
    marker = 'var f = g.new_foe("bio_pod_k", x0, -45.0, 3.0, 150)'
    stage = patch(stage, marker, marker + '\n\tf.set_meta("pod_v04", Vector2(burst_y,vy))')
    (scripts / 'stage.gd').write_text(stage, encoding='utf8')
    game = (scripts / 'game.gd').read_text(encoding='utf8')
    game = patch(game, '\t_load_art()','\t_load_art()\n\tspear_init()\n\tpod_init()')
    game = patch(game, 'func _unhandled_input(ev: InputEvent) -> void:',
                 'func _unhandled_input(ev: InputEvent) -> void:\n\tspear_input(ev)')
    game = patch(game, '\t\telif f.banked:', '\t\telif f.key == "bio_r4_k": spear_draw(f,c3)\n'
                 '\t\telif f.has_meta("pod_v04") and diver_mode != 0: pod_draw(f,c3)\n\t\telif f.banked:')
    (scripts / 'game.gd').write_text(game + '\n' + (HERE / 'spear.gd').read_text() + '\n' + (HERE / 'pod.gd').read_text(), encoding='utf8')
    if with_audit is None:
        with_audit = '--audit' in sys.argv
    if with_audit:
        audit(project, out)
    return project


def audit(project, out=OUT):
    dst = out / 'audit'
    shutil.copytree(project, dst, dirs_exist_ok=True, ignore=shutil.ignore_patterns('.godot'))
    game = dst / 'scripts/game.gd'
    code = game.read_text(encoding='utf8').replace('func _process(delta:', 'func original_process(delta:').replace('func _draw() -> void:', 'func audit_draw() -> void:')
    game.write_text(code + '\n' + (HERE / 'spear_audit.gd').read_text(), encoding='utf8')


if __name__ == '__main__':
    if '--generate' in sys.argv:
        PACKAGE.mkdir(exist_ok=True)
        generate(PACKAGE)
    else:
        build()
