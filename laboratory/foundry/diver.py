"""Build the approved Diver family for a private copy of High Orbit."""
from pathlib import Path
import base64, hashlib, json, subprocess, sys, tarfile
sys.dont_write_bytecode=True
from PIL import Image
import numpy as np
from import_enemy import convert

here=Path(__file__).resolve().parent
local=here.parents[1]/'.graft-local'
src=local/'concepts/Diver/v01'
out=local/'diver-v1'
rev='dab7d2a56dfd83932394e46f981231e094999437'

def check(ok,why):
    if not ok: raise ValueError(why)

def build():
    check(hashlib.sha256((src/'SHA256SUMS').read_bytes()).hexdigest()=='f56a6ac73db39aa55079a6152d6777aa923140499acbe9431050b076e3bd85c2','Unexpected source manifest')
    hashes={}
    for line in (src/'SHA256SUMS').read_text().splitlines():
        digest,name=line.split('  ')
        path=(src/name).resolve()
        check(path.is_relative_to(src.resolve()) and name not in hashes,name)
        check(hashlib.sha256(path.read_bytes()).hexdigest()==digest,name)
        hashes[name]=digest
    check(len(hashes)==12 and hashes['registration.json']=='0185b068a82533ce743127b495c6e8980a9e6b720246f8d3b450215aa1a38462','registration')
    reg=json.loads((src/'registration.json').read_text())
    names=reg['layersBackToFront']
    check(set(hashes)==set(names+['approved.png','source.png','reference.png','registration.json','notes.txt']),'inventory')
    check(reg['gunPx']==[492,924] and reg['hitCirclesGameUnits']==[[41,55,15],[19,35,8],[63,35,8]],'game geometry')
    dest=out/'godot/diver'
    dest.mkdir(exist_ok=True)
    pivots=reg['suggestedWingPivotsPx']
    poses=[]
    for bank in range(-3,4):
        cmd=['magick']
        angles=[]
        for i,side in enumerate(('left','right')):
            x,y=pivots[side]
            # Fold the near wing inward. Counter-rotate the far blade only slightly.
            sign=1 if i==0 else -1
            angle=bank*(3 if bank*sign>0 else .48)
            angles.append(angle)
            cmd+=['(',str(src/names[i])]
            if bank:
                cmd+=['-virtual-pixel','transparent','-distort','SRT',f'{x},{y} 1,{1-abs(angle)*.008} {angle}']
            cmd+=[')']
        path=out/f'bank{bank}.png'
        subprocess.run(cmd+[str(src/n) for n in names[2:]]+['-background','none','-flatten','PNG32:'+str(path)],check=True)
        im=Image.open(path).convert('RGBA')
        a=np.asarray(im,dtype=int)
        if bank==0:
            ref=np.asarray(Image.open(src/'reference.png').convert('RGBA'),dtype=int)
            check(np.array_equal(a[:,:,3],ref[:,:,3]) and np.abs(ref-a).max()<=1,'neutral drift')
        alpha=a[:,:,3]
        check(not np.any(alpha[[0,-1],:]) and not np.any(alpha[:,[0,-1]]),'clipped')
        for x,y in [*pivots.values(),reg['lensPx'],reg['gunPx']]:
            check(alpha[y-6:y+7,x-6:x+7].min()>=240,'root or muzzle gap')
        poses.append({'bank':bank,'wingDegrees':angles,'wingScaleY':[1-abs(a)*.008 for a in angles]})
    for mode,key in enumerate(['classic','neo','modern'],1):
        w,h=(41,43) if mode==1 else (82,86)
        sheet=Image.new('RGBA',(7*w,h))
        for i in range(7):
            im=Image.open(out/f'bank{i-3}.png').convert('RGBA')
            tile=im.resize((w,h),Image.Resampling.LANCZOS)
            sheet.paste(tile,(i*w,0))
        data=convert(sheet,mode).split(',')[1]
        (dest/(key+'.png')).write_bytes(base64.b64decode(data))
    (out/'Diver.rig.json').write_text(json.dumps(dict(registration=reg,poses=poses,sourceSHA256=hashes,
        target=rev,frames=['classic 41x43 @2','neo 82x86 @1','modern 82x86 @1']),indent=2))
    print('PASS 12 hashes, 7 poses, neutral registration, hinges, lens, muzzle and frame edges')



def install():
    # Read the original files from the pinned snapshot, never from a working tree.
    with tarfile.open(out/'base.tar') as archive:
        def original(name):
            return archive.extractfile('godot/scripts/'+name).read().decode().replace('\r\n','\n')
        stage=original('stage.gd')
        game=original('game.gd')
    def once(text,old,new):
        check(text.count(old)==1,old)
        return text.replace(old,new)
    stage=once(stage,'f.d = {"shot": false, "vx": 0.0, "vy": 0.0}', 'f.set_meta("diver_v1","diver")\n\tf.d = {"shot": false, "vx": 0.0, "vy": 0.0}')
    for marker,key in [('flier(path, D, 0.9','sweep'),('flier(path, T1 + T2','loop')]:
        line,=[s for s in stage.splitlines() if marker in s]
        stage=once(stage,line,line+'.set_meta("diver_v1","'+key+'")')
    game=once(game,'\t_load_art()','\t_load_art()\n\tdiver_init()')
    hook='\t\telif f.banked:'
    game=once(game,hook,'\t\telif f.has_meta("diver_v1"): diver_draw(f,c3)\n'+hook)
    scripts=out/'godot/scripts'
    (scripts/'stage.gd').write_text(stage,encoding='utf8')
    (scripts/'game.gd').write_text(game+'\n'+(here/'diver.gd').read_text(),encoding='utf8')

def preview():
    out.mkdir(exist_ok=True)
    archive=out/'base.tar'
    repo=local/'high-orbit'
    subprocess.run(['git','-C',str(repo),'archive',rev,'godot','-o',str(archive)],check=True)
    with tarfile.open(archive) as tar:
        tar.extractall(out,filter='data')
    dest=out/'godot/diver'
    dest.mkdir(exist_ok=True)
    if '--source' in sys.argv:
        build()
    else:
        for key in ['classic','neo','modern']:
            (dest/(key+'.png')).write_bytes((here/'diver-v1'/(key+'.png')).read_bytes())
    install()
    if '--audit' in sys.argv:
        import shutil
        dst=out/'audit'
        shutil.copytree(out/'godot',dst,dirs_exist_ok=True,ignore=shutil.ignore_patterns('.godot'))
        game=dst/'scripts/game.gd'
        code=game.read_text().replace('func _process(delta:', 'func original_process(delta:').replace('func _draw() -> void:', 'func audit_draw() -> void:')
        game.write_text(code+'\n'+(here/'diver_audit.gd').read_text(),encoding='utf8')

if __name__=='__main__': preview()
