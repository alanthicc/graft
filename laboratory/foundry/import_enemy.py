from pathlib import Path
import hashlib, json, sys, base64
import numpy as np
from PIL import Image

def require(ok, message):
    if not ok:
        raise ValueError(message)

def import_enemy(root, name):
    images = {}
    for line in (root/'SHA256SUMS').read_text().splitlines():
        sha, path = line.split()
        file = (root/path).resolve()
        require(file.is_relative_to(root.resolve()), path)
        data = file.read_bytes()
        require(hashlib.sha256(data).hexdigest() == sha, 'Hash mismatch '+path)
        if file.suffix == '.png':
            with Image.open(file) as im:
                im.load()
                require(im.format == 'PNG' and 'A' in im.getbands(), path)
                if file.stem == name+'-Banking-Atlas':
                    alpha = np.asarray(im.getchannel('A'))
            images[path] = 'data:image/png;base64,'+base64.b64encode(data).decode()
        elif path == name+'-Rig.json':
            rig = json.loads(data)
    w,h,c,r = [rig[k] for k in ('frame_width','frame_height','columns','rows')]
    require(all(type(v) is int and v>0 for v in (w,h,c,r)), 'Invalid grid')
    require(alpha.shape == (r*h,c*w), 'Atlas size')
    angles = rig['angles']
    require(len(angles)==c*r and 0 in angles and np.all(np.diff(angles)>0), 'Angles')
    order = rig['anchor_order']
    sockets = np.array(rig['anchors_normalized'], dtype=float)
    require(sockets.shape==(r*c,len(order),2) and len(set(order))==len(order), 'Anchor layout')
    for points in (sockets,np.array(rig['pivot'])):
        require(np.all((points>=0)&(points<=1)), 'Coordinates outside [0,1]')
    require(len(rig['pivot'])==2, 'Pivot')
    if name=='Kagura':
        require((w,h,c,r)==(220,233,7,3) and angles==list(range(-30,31,3))
                and rig['pivot']==[.5,.5] and order=='cloth_left cloth_right chain_left chain_right'.split(), 'Contract')
        require(set(images)=={'Kagura-Banking-Atlas.png', *('source/'+x+'.png' for x in ['hull','link','bell','sash_left','sash_right'])}, 'Texture set')
    for i,frame in enumerate(sockets):
        y,x=divmod(i,c)
        cell=alpha[y*h:(y+1)*h,x*w:(x+1)*w]
        require(cell.max()==255 and cell.min()==0, f'Alpha frame {i}')
        for key,(u,v) in zip(order,frame):
            require(cell[min(int(v*h),h-1),min(int(u*w),w-1)]>=128, f'Uncovered socket {i} {key}')
    print(name, len(angles),'frames,', sockets.size//2,'covered sockets')
    return dict(rig=rig,images=images,atlas=name+'-Banking-Atlas.png')

if __name__=='__main__':
    root,name,out=sys.argv[1:]
    Path(out).write_text(json.dumps(import_enemy(Path(root),name)),encoding='utf8')
