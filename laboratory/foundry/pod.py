"""Offline Foundry rig for the approved Pod v04 source and private Godot copy."""
import base64, hashlib, json, shutil, subprocess, sys, tarfile, zipfile
from pathlib import Path
import numpy as np
from PIL import Image
sys.dont_write_bytecode=True
import diver
from import_enemy import convert, require

here=Path(__file__).resolve().parent
local=here.parents[1]/'.graft-local'
out=local/'pod-v04'
src=local/'concepts/Pod/v04'
rev='932ac5e5d220bce21a0aecfe2caa8f5234e29dc4'
modes=['classic','neo','modern']

def sha(data):
    return hashlib.sha256(data).hexdigest()

def generate(dest):
    archive=src.parents[1]/'Pod-v04.zip'
    require(sha(archive.read_bytes())=='aae0cd99881e854de703477df3a2e29d50136edd9b978165560f8e15ce1630a5','ZIP')
    manifest=src/'SHA256SUMS'
    require(sha(manifest.read_bytes())=='63f39774f8c21a4666bcdad85b43be9fa10490ddbbcb6c411cb9de228228c4d6','v04 manifest')
    hashes={}
    with zipfile.ZipFile(archive) as z:
        for line in manifest.read_text().splitlines():
            digest,name=line.split('  ')
            entry,=[n for n in z.namelist() if n==name or n.endswith('/'+name)]
            require(sha((src/name).read_bytes())==digest==sha(z.read(entry)),name)
            hashes[name]=digest
    require(len(hashes)==12,'inventory')
    reg=json.loads((src/'registration.json').read_bytes())
    layers={k:Image.open(src/k).convert('RGBA') for k in reg['layersBackToFront']}
    size=tuple(reg['canvas'])
    require(all(im.size==size for im in layers.values()),'layer registration')
    def render(order,travel):
        im=Image.new('RGBA',size)
        for k in reg[order]:
            im.alpha_composite(layers[k],(round(reg['openOffsetXPx'].get(k,0)*travel),0))
        return im
    frames=[]
    for i in range(33):
        travel=i/32
        x=min(1,max(0,(travel-.625)/.375))
        blend=x*x*(3-2*x)
        closed=render('layersBackToFront',travel)
        im=closed
        if blend:
            opened=render('openLayersBackToFront',travel)
            require(closed.getchannel('A').tobytes()==opened.getchannel('A').tobytes(),'order alpha')
            im=Image.blend(closed,opened,blend)
        if i in (0,32):
            ref=Image.open(src/('open.png' if i else 'reference.png')).convert('RGBA')
            delta=np.abs(np.asarray(ref,dtype=int)-np.asarray(im,dtype=int))
            require(delta.max()<=1 and not delta[:,:,3].any(),'pose mismatch')
        for key in ['visualCorePx','blastPx']:
            require(im.getpixel(tuple(reg[key]))[3]>=240,key)
        frames.append(im)
    for mode,key in enumerate(modes,1):
        w,h=(45,39) if mode==1 else (90,78)
        sheet=Image.new('RGBA',(11*w,3*h))
        for i,im in enumerate(frames):
            sheet.paste(im.resize((w,h),Image.Resampling.LANCZOS),(i%11*w,i//11*h))
        (dest/(key+'.png')).write_bytes(base64.b64decode(convert(sheet,mode).split(',')[1]))
    (out/'Pod.rig.json').write_text(json.dumps(dict(registration=reg,sourceSHA256=hashes,revision=rev,
        sheet=[11,3],travelFrames=33,blendStart=.625,openSecondsBeforeBurst=.72,fullSpreadSecondsBeforeBurst=.16),indent=2))
    print('PASS ZIP and 12 files, closed and open registration, 33 spread positions')

def build():
    out.mkdir(exist_ok=True)
    repo=local/'high-orbit'
    archive=out/'base.tar'
    subprocess.run(['git','-C',str(repo),'archive',rev,'godot','-o',str(archive)],check=True)
    with tarfile.open(archive) as tar:
        tar.extractall(out,filter='data')
    project=out/'godot'
    dest=project/'pod'
    dest.mkdir(exist_ok=True)
    if '--source' in sys.argv:
        generate(dest)
    else:
        for key in modes:
            shutil.copy(here/'pod-v04'/(key+'.png'),dest)
    (project/'diver').mkdir(exist_ok=True)
    for key in modes:
        shutil.copy(here/'diver-v1'/(key+'.png'),project/'diver')
    diver.out=out
    diver.install()
    scripts=project/'scripts'
    def patch(name,edits,extra=''):
        f=scripts/name
        text=f.read_text(encoding='utf8')
        for old,new in edits:
            require(text.count(old)==1,old)
            text=text.replace(old,new)
        f.write_text(text+extra,encoding='utf8')
    hook='var f = g.new_foe("bio_pod_k", x0, -45.0, 3.0, 150)'
    patch('stage.gd',[(hook,hook+'\n\tf.set_meta("pod_v04", Vector2(burst_y,vy))')])
    patch('game.gd',[
        ('\tdiver_init()','\tdiver_init()\n\tpod_init()'),
        ('Diver v1   |','Diver + Pod v04   |'),
        ('\t\telif f.banked:', '\t\telif f.has_meta("pod_v04") and diver_mode != 0: pod_draw(f,c3)\n\t\telif f.banked:')],
        '\n'+(here/'pod.gd').read_text())
    if '--audit' in sys.argv:
        audit(project)


def audit(project):
    dst=out/'audit'
    shutil.copytree(project,dst,dirs_exist_ok=True,ignore=shutil.ignore_patterns('.godot'))
    stage=dst/'scripts/stage.gd'
    s=stage.read_text()
    marker='if e.y > burst_y:'
    require(s.count(marker)==1,'burst marker')
    s=s.replace(marker,marker+'\n\t\t\tvar before: int = g.shots.size()\n\t\t\tassert(e.y-vy*dt <= burst_y+0.0001)')
    end='g.fire(e.x, e.y, g.aim(e.x, e.y), 215.0, true, 3)'
    require(s.count(end)==1,'dart marker')
    stage.write_text(s.replace(end,end+"""
            assert(e.boxes == [Vector3(0,-4,22)])
            assert(g.shots.size()==before+11)
            for j in 11:
                var shot = g.shots[before+j]
                assert(shot.x==e.x and shot.y==e.y and shot.red==(j==10))
            print("BURST ",g.t," ",e.x," ",e.y," threshold ",burst_y)
""".replace('    ','\t')),encoding='utf8')
    game=dst/'scripts/game.gd'
    s=game.read_text().replace('func _process(delta:', 'func original_process(delta:').replace('func _draw() -> void:', 'func audit_draw() -> void:')
    qa=(here/'diver_audit.gd').read_text().replace('audit_frame == 126','audit_frame == 497').replace('[124,126,244,505,678]','[360,456,480,495,497,501,504,510,530,678]')
    game.write_text(s+'\n'+qa,encoding='utf8')

if __name__=='__main__': build()
