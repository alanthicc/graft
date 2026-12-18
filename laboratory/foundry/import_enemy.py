from pathlib import Path
import hashlib, json, sys, base64, io
import numpy as np
from PIL import Image

sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'tools/art'))
from onramps import FAM, GOLD, oklab

def require(ok,message):
    if not ok:
        raise ValueError(message)

def reserved(rgb):
    # Exclude bright chromatic bands (pink/red, amber/gold and cyan) from bodies.
    r,g,b=rgb.astype(float).T
    return ((r>=155)&(r-g>=40)&(r>=b)) | ((g>=155)&(b>=155)&(r+30<g))

def palette(stride):
    colors=np.array([c for k in ('grey','bone','shell','rust','slate_dusk','flesh')
                     for c in FAM[k][::stride]],dtype=np.uint8)
    distance=np.linalg.norm(oklab(colors.astype(float))[:,None]-GOLD,axis=2)
    return colors[(distance.min(1)>=.07)&~reserved(colors)]

def convert(im,mode):
    a=np.array(im,dtype=np.uint8)
    rgb=a[:,:,:3]
    visible=a[:,:,3]>0
    colors=rgb[visible]
    pal=palette(2 if mode==1 else 1)
    lab=oklab(pal.astype(float))
    for start in range(0,len(colors),8192):
        chunk=colors[start:start+8192]
        x=oklab(chunk.astype(float))
        mask=reserved(chunk)|(np.linalg.norm(x[:,None]-GOLD,axis=2).min(1)<.07)
        if mode!=3:
            mask[:]=True
        d=(x[mask,None]-lab)*[1.3,1,1]
        chunk[mask]=pal[np.square(d).sum(2).argmin(1)]
    require(not reserved(colors).any(),'Reserved body tone')
    if mode!=3:
        require(set(map(tuple,np.unique(colors,axis=0)))<=set(map(tuple,pal)),'Ramp mismatch')
    rgb[visible]=colors
    rgb[~visible]=0
    buf=io.BytesIO()
    Image.fromarray(a).save(buf,format='PNG')
    return 'data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()

def import_enemy(root,name):
    spec=json.loads(Path(__file__).with_name(name+'.runtime.json').read_bytes())
    files={}
    for line in (root/'SHA256SUMS').read_text().splitlines():
        sha,path=line.split()
        file=(root/path).resolve()
        require(file.is_relative_to(root.resolve()) and path not in files,path)
        data=file.read_bytes()
        require(hashlib.sha256(data).hexdigest()==sha,'Hash mismatch '+path)
        files[path]=data
    require(set(files)=={spec['rig'],spec['atlas'],*spec['masters'],*(t[0] for t in spec['textures'].values())},'Manifest entries')
    def png(path):
        im=Image.open(io.BytesIO(files[path]))
        require(im.format=='PNG' and 'A' in im.getbands(),path)
        return im.convert('RGBA')
    for master in spec['masters']:
        png(master).load()
    rig=json.loads(files[spec['rig']])
    require(all(rig[k]==v for k,v in spec['contract'].items()),'Rig contract')
    w,h,c,r=[rig[k] for k in ('frame_width','frame_height','columns','rows')]
    atlas=png(spec['atlas'])
    require(atlas.size==(w*c,h*r),'Atlas size')
    angles=rig['angles']
    require(len(angles)==r*c and 0 in angles and np.all(np.diff(angles)>0),'Angles')
    order=rig['anchor_order']
    sockets=np.asarray(rig['anchors_normalized'],float)
    require(sockets.shape==(r*c,len(order),2) and len(set(order))==len(order),'Anchor layout')
    for points in (sockets,np.asarray(rig['pivot'])):
        require(np.all((points>=0)&(points<=1)),'Invalid coordinates')
    for material in spec['materials']:
        material['index']=order.index(material['socket'])
    frames=[]
    for i,frame in enumerate(sockets):
        y,x=divmod(i,c)
        cell=atlas.crop((x*w,y*h,(x+1)*w,(y+1)*h))
        require(cell.getchannel('A').getextrema()==(0,255),f'Alpha frame {i}')
        for key,(u,v) in zip(order,frame):
            require(cell.getpixel((min(int(u*w),w-1),min(int(v*h),h-1)))[3]>=128,f'Uncovered socket {key}')
        frames.append(cell)
    images={}
    for mode,scale in [(1,spec.get('classicScale',2)),(2,1),(3,1)]:
        W,H=spec['runtime']
        require(W%scale==H%scale==0,'Noninteger scale')
        W,H=W//scale,H//scale
        sheet=Image.new('RGBA',(c*W,r*H))
        for i,cell in enumerate(frames):
            sheet.paste(cell.resize((W,H),Image.Resampling.LANCZOS),(i%c*W,i//c*H))
        images[f'{mode}/atlas']=convert(sheet,mode)
        for key,(path,tw,th) in spec['textures'].items():
            im=png(path)
            im=im.crop(im.getchannel('A').point(lambda a:255 if a>=32 else 0).getbbox())
            images[f'{mode}/{key}']=convert(im.resize((tw,th),Image.Resampling.LANCZOS),mode)
    print(name,len(frames),'poses,',sockets.size//2,'sockets, 3 palettes checked')
    return dict(rig=rig,images=images,spec=spec)

if __name__=='__main__':
    root,name,out=sys.argv[1:]
    Path(out).write_text(json.dumps(import_enemy(Path(root),name)),encoding='utf8')
