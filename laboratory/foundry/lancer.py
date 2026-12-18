"""Build Lancer v01 on the same isolated High Orbit baseline as Spear v06."""
import base64
import json
from pathlib import Path
import shutil
import sys
import zipfile

sys.dont_write_bytecode = True
import numpy as np
from PIL import Image
from import_enemy import convert, require
import spear

HERE = Path(__file__).resolve().parent
LOCAL = HERE.parents[1] / '.graft-local'
OUT = LOCAL / 'lancer-v01'
SOURCE = LOCAL / 'concepts/Lancer/v01'
PACKAGE = HERE / 'lancer-v01'
ZIP_SHA = 'b13241c8a707f3cd2bc07a0a34207cbc48703c319d60ba4fb8d751859e725432'
COLLISION = [[0,-38,28],[-19,18,11],[19,18,11],[-19,55,11],[19,55,11],[-19,80,11],[19,80,11]]


def load_source():
    archive = SOURCE.parents[1] / 'Lancer-v01.zip'
    require(spear.sha(archive.read_bytes()) == ZIP_SHA, 'Approved archive')
    hashes = {}
    with zipfile.ZipFile(archive) as z:
        for line in (SOURCE / 'SHA256SUMS').read_text().splitlines():
            digest, name = line.split('  ', 1)
            path = (SOURCE / name).resolve()
            require(path.is_relative_to(SOURCE.resolve()) and name not in hashes, name)
            entry, = [n for n in z.namelist() if n == name or n.endswith('/' + name)]
            require(spear.sha(path.read_bytes()) == digest == spear.sha(z.read(entry)), name)
            hashes[name] = digest
    reg = json.loads((SOURCE / 'registration.json').read_text())
    require(len(hashes) == 11 and set(hashes) == set(reg['layersBackToFront'] + [reg['chargeMask'],
        'approved.png', 'reference.png', 'source.png', 'registration.json', 'notes.txt']), 'Inventory')
    require(reg['canvas'] == [752,1672] and reg['gameFrame'] == [94,209] and reg['pivotPx'] == [376,836]
            and reg['portsPx'] == {'leftBeam':[224,1512], 'rightBeam':[520,1512], 'auxiliary':[376,528]}, 'Registration')
    return reg, hashes


def generate(dest):
    reg, hashes = load_source()
    size = tuple(reg['canvas'])
    neutral = Image.new('RGBA', size)
    for name in reg['layersBackToFront']:
        layer = Image.open(SOURCE / name).convert('RGBA')
        require(layer.size == size, name)
        neutral.alpha_composite(layer)
    require(neutral.tobytes() == Image.open(SOURCE/'reference.png').convert('RGBA').tobytes(), 'Exact neutral reconstruction')
    mask = Image.open(SOURCE / reg['chargeMask']).convert('RGBA')
    mask_array = np.asarray(mask)
    visible = mask_array[:,:,3] > 0
    require(mask.size == size and np.all(mask_array[:,:,:3][visible] == 255), 'White charge mask')
    y,x = np.where(visible)
    require(np.all(np.minimum((x-224)**2+(y-1516)**2, (x-520)**2+(y-1516)**2) < 26**2), 'Aperture mask bounds')
    reference_alpha = np.asarray(neutral)[:,:,3]
    frames = []
    poses = []
    for bank in range(-3, 4):
        # Whole registered assembly projects together; both lower prongs and apertures stay fixed.
        image = neutral if bank == 0 else spear.bank_upper(neutral,bank,700,1320,7,.027)
        alpha = np.asarray(image)[:,:,3]
        require(not alpha[[0,-1],:].any(), f'Vertical clipping {bank}')
        require(np.all(alpha[:,[0,-1]] <= reference_alpha[:,[0,-1]]), f'New side clipping {bank}')
        require(np.array_equal(alpha[1400:,:],reference_alpha[1400:,:]), f'Lower prong drift {bank}')
        require(alpha[850:1500,355:397].max() <= 4, f'Central lane blocked {bank}')
        for name,(x,y) in reg['portsPx'].items():
            require(alpha[y-2:y+3,x-2:x+3].min() >= 200, f'Port {name} bank {bank}')
        for x,y in reg['suggestedProngPivotsPx']:
            require(alpha[y-5:y+6,x-5:x+6].min() >= 220, f'Prong root {bank}')
        frame = image.resize((94,209), Image.Resampling.LANCZOS)
        for x,y in [(28,189),(65,189),(47,66)]:
            require(frame.getpixel((x,y))[3] >= 150, f'Resampled port {bank}')
        frames.append(frame)
        poses.append({'bank':bank,'upperShiftPx':bank*7,'upperCompression':abs(bank)*.027})
    for mode,key in enumerate(spear.MODES,1):
        sheet = Image.new('RGBA',(7*94,209))
        for i,frame in enumerate(frames):
            sheet.paste(frame,(i*94,0))
        (dest/f'{key}.png').write_bytes(base64.b64decode(convert(sheet,mode).split(',')[1]))
    mask = mask.resize((94,209), Image.Resampling.LANCZOS)
    require(all(mask.getpixel((x,189))[3]>100 for x in [28,65]), 'Resampled charge ports')
    mask.save(dest/'charge.png')
    rig = dict(registration=reg,sourceSHA256=hashes,approvedArchiveSHA256=ZIP_SHA,revision=spear.REV,
               poses=poses,columns=7,frame=[94,209],bankIndexOffset=3,collision=COLLISION)
    (dest/'Lancer.rig.json').write_text(json.dumps(rig,indent=2)+'\n')
    print('PASS archive + 11 hashes, exact neutral, seven banks, paired fixed apertures, ports and charge mask')


def build(out=OUT, with_audit=None):
    project = spear.build(out, with_audit=False)
    dest = project/'lancer'
    dest.mkdir(exist_ok=True)
    for filename in [*(f'{mode}.png' for mode in spear.MODES),'charge.png','Lancer.rig.json']:
        shutil.copy(PACKAGE/filename,dest)
    game = project/'scripts/game.gd'
    code = game.read_text(encoding='utf8')
    code = spear.patch(code,'\tspear_init()','\tspear_init()\n\tlancer_init()')
    code = spear.patch(code,'| Spear v06 + Pod v04 |','| Lancer + Spear + Pod |')
    code = spear.patch(code,'\t\telif f.key == "bio_r4_k":',
                       '\t\telif f.key == "bio_lc_k": lancer_draw(f,c3)\n\t\telif f.key == "bio_r4_k":')
    game.write_text(code+'\n'+(HERE/'lancer.gd').read_text(),encoding='utf8')
    if with_audit is None:
        with_audit = '--audit' in sys.argv
    if with_audit:
        dst = out/'audit'
        shutil.copytree(project,dst,dirs_exist_ok=True,ignore=shutil.ignore_patterns('.godot'))
        game = dst/'scripts/game.gd'
        code = game.read_text(encoding='utf8').replace('func _process(delta:', 'func original_process(delta:').replace('func _draw() -> void:', 'func audit_draw() -> void:')
        game.write_text(code+'\n'+(HERE/'lancer_audit.gd').read_text(),encoding='utf8')
    return project


if __name__ == '__main__':
    if '--generate' in sys.argv:
        PACKAGE.mkdir(exist_ok=True)
        generate(PACKAGE)
    else:
        build()
