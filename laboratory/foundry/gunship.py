"""Prepare the approved Gunship v02 presentation without altering the legacy combat data."""
import base64
import json
from pathlib import Path
import shutil
import subprocess
import sys
import zipfile

sys.dont_write_bytecode = True
import numpy as np
from PIL import Image
from import_enemy import convert, require
import lancer
import spear

HERE = Path(__file__).resolve().parent
LOCAL = HERE.parents[1] / '.graft-local'
SOURCE = LOCAL / 'concepts/Gunship/v02'
OUT = LOCAL / 'gunship-v02-large'
PACKAGE = HERE / 'gunship-v02'
ZIP_SHA = '2e2e12d202975110b1dd533db9800c456cacbf9ab711c3466d86264e9d9e1e0e'
SIZE = (912,1280)
LEGACY_FRAME = (114,160)
FRAME = (144,200)
SCALE = 8
TARGET_SIZE = tuple(v*SCALE for v in FRAME)
ART_SCALE = 1.25
PAD = (np.array(TARGET_SIZE)-np.array(SIZE))/2
THRESHOLDS = [7,13,19,25,31,37,43,49]


def gameplay_point(point):
    return np.asarray(point)*SCALE+PAD


def load_source():
    archive = SOURCE.parents[1]/'Gunship-v02.zip'
    require(spear.sha(archive.read_bytes()) == ZIP_SHA, 'Gunship archive')
    hashes = {}
    with zipfile.ZipFile(archive) as z:
        for line in (SOURCE/'SHA256SUMS').read_text().splitlines():
            digest,name = line.split('  ',1)
            path = (SOURCE/name).resolve()
            require(path.is_relative_to(SOURCE.resolve()) and name not in hashes,name)
            entry, = [n for n in z.namelist() if n == name or n.endswith('/'+name)]
            require(spear.sha(path.read_bytes()) == digest == spear.sha(z.read(entry)),name)
            hashes[name] = digest
    reg = json.loads((SOURCE/'registration.json').read_text())
    require(len(hashes)==28 and len(reg['layersBackToFront'])==19,'Inventory')
    require(reg['canvas']==list(SIZE) and reg['gameFrame']==list(LEGACY_FRAME) and reg['pivotPx']==[456,640]
            and reg['pixelsPerUnit']==SCALE,'Registration dimensions')
    mg = json.loads(subprocess.check_output(['git','show',spear.REV+':godot/data/gunship.json'],cwd=HERE.parents[1]))
    legacy = reg['legacyGameplay']
    for key,field in [('sockets','socketPivotsUnits'),('core','coreUnits'),('ports','irisPortsUnits'),('engines','enginesUnits')]:
        require(mg[key]==legacy[field],key)
    require(mg['muz']['s']==legacy['closedMuzzleOffsetsUnits'] and mg['muz']['o']==legacy['openMuzzleOffsetsUnits']
            and len(mg['plates'])==49,'Frozen muzzle and platelet table')
    layers = {name:Image.open(SOURCE/name).convert('RGBA') for name in reg['layersBackToFront']}
    require(all(im.size==SIZE for im in layers.values()),'Layer dimensions')
    neutral = Image.new('RGBA',SIZE)
    for im in layers.values():
        neutral.alpha_composite(im)
    require(neutral.tobytes()==Image.open(SOURCE/'reference.png').convert('RGBA').tobytes(),'Exact reconstruction')
    master = np.asarray(Image.open(SOURCE/reg['alignmentMaster']).convert('RGBA'))
    actual = np.asarray(neutral)
    visible = actual[:,:,3]>0
    require(np.array_equal(master[visible],actual[visible]),'Alignment master')
    return reg,mg,layers,hashes


def anchor_mesh(reg,mg):
    """Solve a smooth inverse thin-plate spline with fixed frame boundaries."""
    fixed = np.array([(x,y) for x in (0,912) for y in (0,320,640,960,1280)]+[(456,0),(456,1280)],float)
    source = np.vstack([reg['artTurretPivotsPx'],reg['artCorePx'],fixed])
    target = np.vstack([gameplay_point(mg['sockets']),gameplay_point(mg['core']),
                        fixed*ART_SCALE+(np.array(TARGET_SIZE)-np.array(SIZE)*ART_SCALE)/2])
    unit = np.array(TARGET_SIZE,float)
    x,y = target/unit,source/unit
    def kernel(a,b):
        r2 = np.square(a[:,None,:]-b[None,:,:]).sum(axis=2)
        return r2*np.log(np.maximum(r2,1e-20))
    p = np.column_stack([np.ones(len(x)),x])
    coeff = np.linalg.solve(np.block([[kernel(x,x),p],[p.T,np.zeros((3,3))]]),np.vstack([y,np.zeros((3,2))]))
    def inverse(q):
        q = np.asarray(q)/unit
        return (kernel(q,x)@coeff[:len(x)]+np.column_stack([np.ones(len(q)),q])@coeff[len(x):])*unit
    require(np.abs(inverse(target)-source).max()<1e-5,'Anchor solver')
    xs = sorted(set([*range(0,TARGET_SIZE[0],16),TARGET_SIZE[0],*np.rint(target[:3,0]).astype(int)]))
    ys = sorted(set([*range(0,TARGET_SIZE[1],16),TARGET_SIZE[1],*np.rint(target[:3,1]).astype(int)]))
    grid = inverse(np.array([(a,b) for b in ys for a in xs])).reshape(len(ys),len(xs),2)
    mesh = []
    min_det = float('inf')
    for j in range(len(ys)-1):
        for i in range(len(xs)-1):
            tl,tr,bl,br = grid[j,i],grid[j,i+1],grid[j+1,i],grid[j+1,i+1]
            det = np.linalg.det(np.column_stack([tr-tl,bl-tl]))/((xs[i+1]-xs[i])*(ys[j+1]-ys[j]))
            min_det = min(min_det,det)
            mesh.append(((xs[i],ys[j],xs[i+1],ys[j+1]),tuple(np.concatenate([tl,bl,br,tr]))))
    require(min_det>0,'Folded anchor mesh')
    return mesh,float(min_det),inverse


def forward_anchor(source,inverse):
    """Locate a registered source point in the target mesh for root checks."""
    target = np.array(source,float)*ART_SCALE+(np.array(TARGET_SIZE)-np.array(SIZE)*ART_SCALE)/2
    for _ in range(12):
        p = inverse([target])[0]
        delta = p-source
        if np.linalg.norm(delta)<.01: break
        jac = np.column_stack([inverse([target+e])[0]-p for e in ([1,0],[0,1])])
        target -= np.linalg.solve(jac,delta)
    require(np.linalg.norm(inverse([target])[0]-source)<.05,'Mapped root')
    return target


def affine(image,matrix,source,target):
    """Forward transform a registered source anchor into a fixed target anchor."""
    inverse = np.linalg.inv(matrix)
    offset = np.asarray(source)-inverse@np.asarray(target)
    return image.transform(TARGET_SIZE,Image.Transform.AFFINE,tuple(np.column_stack([inverse,offset]).flatten()),Image.Resampling.BICUBIC)


def warp(image,mesh,size=TARGET_SIZE):
    return image.transform(size,Image.Transform.MESH,mesh,Image.Resampling.BICUBIC)


def composite(images):
    result = Image.new('RGBA',TARGET_SIZE)
    for image in images:
        result.alpha_composite(image)
    return result


def barrel_crop(layer,muzzle,top):
    """Use only the existing Gunship's lower barrel texture for the small emitter fittings."""
    x,y = map(int,muzzle)
    box = (x-84,y-top,x+84,y+24)
    result = Image.new('RGBA',SIZE)
    result.paste(layer.crop(box),box[:2])
    return result


def local_emitters(reg,mg,layers):
    engines,face = [],[]
    for i,side in enumerate(('left','right')):
        muzzle = np.array(reg['artTurretMuzzlesPx'][i],float)
        layer = layers[f'parts/turret_{side}.png']
        # Upward engine barrel, mounted under the shoulder; the original bore is the true exhaust.
        engine = gameplay_point(mg['engines'][i])
        engines.append(affine(barrel_crop(layer,muzzle,140),np.diag([-.55,-1.30]),muzzle,engine))
        # The short paired face barrels emerge from behind the nose armor at the exact red dart origins.
        target = gameplay_point([51 if i==0 else 63,150])
        forward = np.array([-3 if i==0 else 3,8],float)*SCALE/80
        across = np.array([forward[1],-forward[0]])/np.linalg.norm(forward)*.40
        face.append(affine(barrel_crop(layer,muzzle,80),np.column_stack([across,forward]),muzzle,target))
    return engines,face


def aperture_open(layer,pivot,muzzle):
    """Widen the lower sleeve progressively; the barrel centerline and both anchors stay fixed."""
    mesh = []
    for top in range(0,SIZE[1],16):
        bottom = min(top+16,SIZE[1])
        def edges(y):
            factor = 1+.24*min(1,max(0,(y-(muzzle[1]-92))/74))
            return (pivot[0]+(0-pivot[0])/factor,pivot[0]+(SIZE[0]-pivot[0])/factor)
        l0,r0 = edges(top)
        l1,r1 = edges(bottom)
        mesh.append(((0,top,SIZE[0],bottom),(l0,top,l1,bottom,r1,bottom,r0,top)))
    return warp(layer,mesh,SIZE)


def turret_pose(reg,mg,layers,side,state,k):
    name = ('left','right')[side]
    pivot = np.array(reg['artTurretPivotsPx'][side],float)
    muzzle = np.array(reg['artTurretMuzzlesPx'][side],float)
    layer = layers[f'parts/turret_{name}.png']
    if state == 'o':
        layer = aperture_open(layer,pivot,muzzle)
    target = gameplay_point(mg['sockets'][side])
    d = np.array(mg['muz'][state][k])*SCALE
    reach = muzzle[1]-pivot[1]
    a,b = d[1]/reach,-d[0]/reach
    image = affine(layer,np.array([[a,-b],[b,a]]),pivot,target)
    return image,target+d


def cloth_pose(layer,pivot,bank,mesh):
    """A precomputed anchored fabric bend with all rigid hardware composed separately."""
    strips = []
    for top in range(0,SIZE[1],16):
        bottom = min(top+16,SIZE[1])
        dx0 = bank*.075*max(0,top-pivot[1])
        dx1 = bank*.075*max(0,bottom-pivot[1])
        strips.append(((0,top,SIZE[0],bottom),(-dx0,top,-dx1,bottom,SIZE[0]-dx1,bottom,SIZE[0]-dx0,top)))
    return warp(warp(layer,strips,SIZE),mesh)


def cell(image):
    return image.resize(FRAME,Image.Resampling.LANCZOS)


def sheet(images,columns):
    rows = (len(images)+columns-1)//columns
    result = Image.new('RGBA',(columns*FRAME[0],rows*FRAME[1]))
    for i,image in enumerate(images):
        result.paste(cell(image),(i%columns*FRAME[0],i//columns*FRAME[1]))
    return result


def coverage(image,point,min_alpha=150):
    x,y = np.rint(np.asarray(point)/SCALE).astype(int)
    return image.getpixel((x,y))[3]>=min_alpha


def generate(dest):
    reg,mg,layers,hashes = load_source()
    mesh,min_det,inverse = anchor_mesh(reg,mg)
    warped = {n:warp(im,mesh) for n,im in layers.items() if 'turret_' not in n and 'bearing_' not in n}
    for i,side in enumerate(('left','right')):
        name = f'parts/bearing_{side}.png'
        warped[name] = affine(layers[name],np.eye(2),reg['artTurretPivotsPx'][i],gameplay_point(mg['sockets'][i]))
    engines,face = local_emitters(reg,mg,layers)
    base = composite([*engines,warped['parts/rear_hull.png'],warped['parts/socket_underpaint.png'],warped['hull.png']])
    order = reg['armorGroupsSuggestedPeelOrder']
    hardware = [warped[f'parts/hardware_{side}.png'] for side in ('left','right')]
    bearings = [warped[f'parts/bearing_{side}.png'] for side in ('left','right')]
    armor = []
    for removed in range(8):
        visible = [warped[n] for n in reg['layersBackToFront'] if n in order and n not in order[:removed]]
        armor.append(composite([*hardware,*visible,*bearings,*face]))
    turrets = []
    for i in range(2):
        for state in ('s','o'):
            for k in range(7):
                image,muzzle = turret_pose(reg,mg,layers,i,state,k)
                sampled = cell(image)
                require(coverage(sampled,muzzle,120),f'Turret muzzle coverage {i} {state} {k}')
                require(coverage(sampled,gameplay_point(mg['sockets'][i]),120),f'Turret root coverage {i} {state} {k}')
                turrets.append(image)
    cloth = {}
    cloth_roots = []
    for i,side in enumerate(('left','right')):
        pivot = np.array(reg['artClothPivotsPx'][i],float)
        root = forward_anchor(pivot,inverse)
        cloth_roots.append((root/SCALE).tolist())
        cloth[side] = [cloth_pose(layers[f'parts/cloth_{side}.png'],pivot,k,mesh) for k in range(-3,4)]
        require(all(coverage(cell(im),root,100) for im in cloth[side]),f'Cloth root coverage {side}')
    core = warp(Image.open(SOURCE/reg['coreLightMask']).convert('RGBA'),mesh)
    require(coverage(cell(core),gameplay_point(mg['core']),100),'Core mask alignment')
    for removed in range(8):
        frame = cell(composite([base,armor[removed]]))
        for point in [*mg['engines'],[51,150],[63,150],*mg['ports']]:
            require(coverage(frame,gameplay_point(point),128),f'Emitter coverage {point} damage {removed}')
    images = {'rear':cell(base),'armor':sheet(armor,8),'turrets':sheet(turrets,7),
              'cloth_left':sheet(cloth['left'],7),'cloth_right':sheet(cloth['right'],7),'falls':sheet([warped[n] for n in order],8)}
    for mode,key in enumerate(spear.MODES,1):
        folder = dest/key
        folder.mkdir(parents=True,exist_ok=True)
        for name,image in images.items():
            (folder/f'{name}.png').write_bytes(base64.b64decode(convert(image,mode).split(',')[1]))
    cell(core).save(dest/'core.png')
    rig = dict(registration=reg,sourceSHA256=hashes,approvedArchiveSHA256=ZIP_SHA,revision=spear.REV,
               frame=list(FRAME),legacyFrame=list(LEGACY_FRAME),artScale=ART_SCALE,paddingUnits=(PAD/SCALE).tolist(),
               turretRows=['left_closed','left_open','right_closed','right_open'],
               armorThresholds=THRESHOLDS,armorGroups=order,atlasColumns={'armor':8,'falls':8,'cloth':7,'turrets':7},
               minMeshJacobian=min_det,clothRootsUnits=cloth_roots,gameplay=mg)
    (dest/'Gunship.rig.json').write_text(json.dumps(rig,indent=2)+'\n')
    print('PASS 28 hashes, exact neutral, fixed sockets/core, 28 covered muzzle poses, 8 damage states and fixed emitter coverage')


def build():
    project = lancer.build(OUT,with_audit=False)
    shutil.copytree(PACKAGE,project/'gunship',dirs_exist_ok=True,ignore=shutil.ignore_patterns('README.md'))
    game = project/'scripts/game.gd'
    code = game.read_text(encoding='utf8')
    code = spear.patch(code,'\tlancer_init()','\tlancer_init()\n\tgunship_init()')
    code = spear.patch(code,'| Lancer + Spear + Pod |','| Gunship + Lancer + Spear + Pod |')
    code = spear.patch(code,'\t\telif f.drw.is_valid():',
                       '\t\telif f.key == "bio_mg" and diver_mode != 0: gunship_draw(f,c3)\n\t\telif f.drw.is_valid():')
    game.write_text(code+'\n'+(HERE/'gunship.gd').read_text(),encoding='utf8')
    if '--audit' in sys.argv:
        dst = OUT/'audit'
        shutil.copytree(project,dst,dirs_exist_ok=True,ignore=shutil.ignore_patterns('.godot'))
        game = dst/'scripts/game.gd'
        code = game.read_text(encoding='utf8').replace('func _process(delta:', 'func original_process(delta:').replace('func _draw() -> void:', 'func audit_draw() -> void:')
        game.write_text(code+'\n'+(HERE/'gunship_audit.gd').read_text(),encoding='utf8')
        stage = dst/'scripts/stage.gd'
        code = stage.read_text(encoding='utf8')
        # Observe the real shot object at the actual three calling sites, before advancement.
        for old,new in [
            ('g.fire(b.x, b.y + 3.0, PI / 2.0 + lean + j * 0.16, 84.0, false, 0)',
             'g.gunship_audit_shot(g.fire(b.x, b.y + 3.0, PI / 2.0 + lean + j * 0.16, 84.0, false, 0), "iris", b+Vector2(0,3), false)'),
            ('g.fire(bd.x + s * 6.0, bd.y, g.aim(bd.x, bd.y) + s * 0.05, 225.0, true, 3)',
             'g.gunship_audit_shot(g.fire(bd.x + s * 6.0, bd.y, g.aim(bd.x, bd.y) + s * 0.05, 225.0, true, 3), "face", bd+Vector2(s*6,0), true)'),
            ('g.fire(b.x, b.y, g.aim(b.x, b.y), 120.0, false, 1)',
             'g.gunship_audit_shot(g.fire(b.x, b.y, g.aim(b.x, b.y), 120.0, false, 1), "turret", b, false)')]:
            code = spear.patch(code,old,new)
        stage.write_text(code,encoding='utf8')


if __name__ == '__main__':
    if '--generate' in sys.argv:
        PACKAGE.mkdir(exist_ok=True)
        generate(PACKAGE)
    else:
        build()
