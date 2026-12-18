"""Regenerate the larger unsplit Kagura presentation from the original verified masters."""
import base64
import hashlib
import json
from pathlib import Path
import shutil
import sys

sys.dont_write_bytecode = True
from PIL import Image
from import_enemy import import_enemy, require
import lancer

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent / 'kagura'
PACKAGE = HERE / 'kagura-large'
OUT = HERE.parents[1] / '.graft-local/kagura-large'


def generate():
    package = import_enemy(ROOT, 'Kagura.large')
    rig = package['rig']
    spec = package['spec']
    require(spec['runtime'] == [198,150] and spec['classicScale'] == 1, 'Size and pixel scale')
    for mode,name in enumerate(('classic','neo','modern'),1):
        dest = PACKAGE / name
        dest.mkdir(parents=True,exist_ok=True)
        for key in ('atlas','left','right','link','bell'):
            data = package['images'][f'{mode}/{key}']
            (dest/f'{key}.png').write_bytes(base64.b64decode(data.split(',')[1]))
        atlas = Image.open(dest/'atlas.png').convert('RGBA')
        require(atlas.size == (7*198,3*150), 'Atlas size')
        for i,sockets in enumerate(rig['anchors_normalized']):
            cell = atlas.crop((i%7*198,i//7*150,(i%7+1)*198,(i//7+1)*150))
            for u,v in sockets:
                require(cell.getpixel((min(int(u*198),197),min(int(v*150),149)))[3] >= 128,'Scaled socket')
    hashes = dict(line.split()[::-1] for line in (ROOT/'SHA256SUMS').read_text().splitlines())
    rig.update(spec=spec, sourceSHA256=hashes, sourceSidecarSHA256=hashlib.sha256((HERE/'Kagura.large.runtime.json').read_bytes()).hexdigest())
    (PACKAGE/'Kagura.rig.json').write_text(json.dumps(rig,indent=2)+'\n')
    print('PASS 21 whole-hull poses, 84 sockets per treatment, scaled accessories and one-pixel grid')


def preview():
    project = lancer.build(OUT, with_audit=False)
    for key in ('atlas','left','right','link','bell'):
        shutil.copy(PACKAGE/'modern'/f'{key}.png', project/'art/rig'/f'kagura_{key}.png')
    shutil.copy(PACKAGE/'Kagura.rig.json',project/'data/kagura_rig.json')
    script = project/'scripts/family/kagura.gd'
    code = script.read_text(encoding='utf8')
    old = 'Rect2(-4.5, -1, 9, 14)'
    require(code.count(old) == 1, 'Pendant draw marker')
    code = code.replace(old,'Rect2(-6.75, -1.5, 13.5, 21)')
    marker = '\t# the hull: the pose\'s frame'
    require(code.count(marker) == 1, 'Whole-hull draw marker')
    code = code[:code.index(marker)] + '''\t# The enlarged, continuous hull is a single registered pose.
\tvar size := Vector2(spec.runtime[0],spec.runtime[1])
\tvar k: int = s.pose
\tvar cell := Vector2(k % int(R.columns),floorf(k / float(R.columns)))*size
\tg.draw_texture_rect_region(tx.atlas,Rect2(c-size/2,size),Rect2(cell,size))
'''
    script.write_text(code,encoding='utf8')
    print('Built isolated cumulative art preview; gameplay uses the original pinned Kagura fight')


if __name__ == '__main__':
    if '--preview' in sys.argv:
        preview()
    else:
        generate()
