"""Verify and generate the approved Ossuary native art handoff from private source."""
import argparse
import hashlib
import json
import math
import shutil
import zipfile
from pathlib import Path

from PIL import Image, ImageDraw
import numpy as np

SHA = 'ee31584d0194da931ab91bc51b98b28d132b04501b736bded7174f9edeced7b0'
SIZE = (242, 331)


def read(path):
    return Image.open(path).convert('RGBA')


def hard(image):
    image.putalpha(image.getchannel('A').point(lambda a: 255 if a >= 128 else 0))
    return image


def composite(images):
    out = Image.new('RGBA', SIZE)
    for image in images:
        out.alpha_composite(image)
    return out


def exact(a, b):
    av, bv = np.asarray(a), np.asarray(b)
    visible = av[:, :, 3] != 0
    assert np.array_equal(av[:, :, 3], bv[:, :, 3])
    assert np.array_equal(av[visible], bv[visible])


def rotate(image, degrees, pivot):
    return hard(image.rotate(-degrees, Image.Resampling.BICUBIC, center=tuple(pivot)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    source, out = args.source, args.output
    archive = source.parents[1] / 'Ossuary-restart-v01.zip'
    assert hashlib.sha256(archive.read_bytes()).hexdigest() == SHA
    entries = (source/'SHA256SUMS').read_text().splitlines()
    with zipfile.ZipFile(archive) as z:
        for line in entries:
            digest, name = line.split(maxsplit=1)
            path = source/name
            member, = [p for p in z.namelist() if p == name or p.endswith('/'+name)]
            assert hashlib.sha256(path.read_bytes()).hexdigest() == digest == hashlib.sha256(z.read(member)).hexdigest(), name
    assert len(entries) == 95
    reg = json.loads((source/'registration.json').read_text())
    assert reg['canvas'] == list(SIZE)
    native = out/'native'; parts = out/'parts'; poses = out/'poses'
    for folder in (native, parts, poses): folder.mkdir(parents=True, exist_ok=True)
    for folder in (native, parts):
        for image in (source/folder.name).glob('*.png'):
            shutil.copyfile(image, folder/image.name)
    for name, keys in reg['phases'].items():
        exact(composite(read(native/(k+'.png')) for k in keys), read(source/'review'/(name+'.png')))
    for bare, full in [('hull_intact_bare','bio_b4'),('hull_p3_bare','bio_os_B'),('hull_p3_damaged_bare','bio_osd_B')]:
        exact(composite([read(parts/(bare+'.png'))]+[read(parts/(k+'.png')) for k in reg['accessoryLayerOrder']]), read(native/(full+'.png')))
    rig = {'registration':reg, 'archiveSHA256':SHA, 'tumble':{}, 'yaw':{}, 'accessory':{}}
    for key, weapon in reg['weapons'].items():
        r0 = read(source/weapon['tumbleR0']); edge = r0.width
        assert r0.size == tuple(weapon['tumbleCanvas'])
        pivot = edge/2
        pad = edge
        large = Image.new('RGBA',(edge+2*pad,edge+2*pad)); large.paste(r0,(pad,pad))
        for k in range(1,8):
            rotated = rotate(large,k*45,(pivot+pad,pivot+pad))
            box = rotated.getbbox()
            assert box and box[0]>=pad and box[1]>=pad and box[2]<=pad+edge and box[3]<=pad+edge, (key,k,box,edge)
            rotated.crop((pad,pad,pad+edge,pad+edge)).save(native/f'bio_os_{key}_r{k}.png')
        rig['tumble'][key] = {'size':[edge,edge],'center':[pivot,pivot],'clockwiseDegrees':[k*45 for k in range(8)]}
        if key in ('AL','AR'): continue
        mount = read(source/weapon['pivotSprite']); p = weapon['pivotSpritePivotPx']
        rig['yaw'][key] = []
        for angle in range(-45,46,15):
            image = mount if angle == 0 else rotate(mount,angle,p)
            box=image.getbbox(); assert box and min(box[0],box[1],image.width-box[2],image.height-box[3])>=1
            tag=f'{key}_{angle:+03d}'; image.save(poses/f'aim_{tag}.png')
            x,y=np.asarray(weapon['muzzleHullPx'])-weapon['pivotHullPx']; theta=math.radians(angle)
            muzzle=(np.asarray(weapon['pivotHullPx'])+[x*math.cos(theta)-y*math.sin(theta),x*math.sin(theta)+y*math.cos(theta)]).round(3).tolist()
            rig['yaw'][key].append({'degrees':angle,'file':f'poses/aim_{tag}.png','pivotPx':p,'muzzleHullPx':muzzle})
    for key, ornament in reg['ornaments'].items():
        image=read(source/ornament['native']); root=ornament['rootHullPx']
        rig['accessory'][key]=[]
        for angle in (-6,-3,0,3,6):
            frame=image if angle==0 else rotate(image,angle,root)
            path=f'poses/{key}_{angle:+03d}.png'; frame.save(out/path)
            rig['accessory'][key].append({'degrees':angle,'rootHullPx':root,'file':path})
    # Compare approved neutral, actual partial states and new animation frames at native scale.
    sheet=Image.new('RGB',(SIZE[0]*4,(SIZE[1]+20)*3),(17,22,28)); draw=ImageDraw.Draw(sheet)
    for i,(name,keys) in enumerate(reg['phases'].items()):
        frame=composite(read(native/(k+'.png')) for k in keys); x=(i%4)*SIZE[0]; y=(i//4)*(SIZE[1]+20)
        sheet.paste(frame,(x,y),frame); draw.text((x+4,y+SIZE[1]),name,fill='white')
    for i,angle in enumerate((-45,-15,15,45)):
        frame=read(parts/'hull_intact_bare.png')
        for key in reg['accessoryLayerOrder']:
            p=round(angle/45*6); p=3*round(p/3)
            frame.alpha_composite(read(poses/f'{key}_{p:+03d}.png'))
        for key,w in reg['weapons'].items():
            if key in ('AL','AR'): frame.alpha_composite(read(source/w['overlay'])); continue
            aim=read(poses/f'aim_{key}_{angle:+03d}.png'); offset=tuple(round(a-b) for a,b in zip(w['pivotHullPx'],w['pivotSpritePivotPx']))
            frame.alpha_composite(aim,offset)
        x=i*SIZE[0]; y=2*(SIZE[1]+20); sheet.paste(frame,(x,y),frame); draw.text((x+4,y+SIZE[1]),f'yaw {angle:+d}, accessory sway',fill='white')
    sheet.save(out/'proof.png')
    (out/'rig.json').write_text(json.dumps(rig,indent=2)+'\n')
    print('PASS',len(entries),'archive/folder hashes; 8 phase/3 accessory composites; 48 tumble, 28 yaw, 30 accessory frames')


if __name__=='__main__': main()
