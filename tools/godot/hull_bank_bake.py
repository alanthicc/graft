"""Bakes the banking poses of the two layered hulls (Pat, Dec 22 5:41 PM). Split Shell: 3 steps each way to 30 degrees, bio_r5n_b<P>_<layer>.
Gunship: 2 steps each way to 19 degrees, sheets bio_mg2_b<P>_<armor|rim|rear|core>, and its banners in every pose, bio_mg2_banner_<side>
(a row per pose, a column per sway frame). P is the pose without its sign: l3 l2 l1, r1 r2 r3. Level art is untouched.
Where the points the game lights or mounts things on go is written to godot/data/hull_bank.json.
usage: python3 tools/godot/gunship_banner.py --out /tmp/banner; python3 tools/godot/hull_bank_bake.py /tmp/banner; then make_looks.py and normal_maps.py --all"""
import os,sys,json,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hull_bank import body,roll,place,hang
from PIL import Image
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','godot','art'); I=lambda k:np.asarray(Image.open(os.path.join(A,k+'.png')).convert('RGBA')); BN=sys.argv[1]
mf=os.path.join(A,'manifest.json'); M=json.load(open(mf)); D={}
def save(k,a): Image.fromarray(a).save(os.path.join(A,k+'.png')); M[k]=dict(h=float(a.shape[0]),px=0.0,py=0.0,w=float(a.shape[1]))
def over(L):
    o=Image.fromarray(L[0].copy()); [o.alpha_composite(Image.fromarray(l)) for l in L[1:]]; return np.asarray(o)
name=lambda p:('l' if p<0 else 'r')+str(abs(p))
# ---- the Split Shell
P={'body':-7,'L':0,'R':0,'spine':2}; w=over([I('bio_r5n_'+k) for k in P]); z,cx,top=body(w,.62,15); D['shell']={}
for p in (-3,-2,-1,1,2,3):
    d=p*10
    for k,lift in P.items():
        save(f'bio_r5n_b{name(p)}_{k}',roll(I('bio_r5n_'+k),z,cx,top,d,lift,hung=None))
        if k in ('body','spine'):
            for q in range(8): save(f'bio_r5n_b{name(p)}_{k}_hot{q}_lit',roll(I(f'bio_r5n_{k}_hot{q}_lit'),z,cx,top,d,lift,shade=0,hung=None,soft=True))
    D['shell'][name(p)]=round(place(83,49,z,cx,top,d,2)[0]-83,1)
# ---- the Gunship
W,H=216,300; cell=lambda k,c,r=0:I(k)[r*H:(r+1)*H,c*W:(c+1)*W]; B={s:np.asarray(Image.open(f'{BN}/bio_mg2_cloth_{s}.png').convert('RGBA')) for s in ('left','right')}
w=over([B['left'][:,3*W:4*W],B['right'][:,3*W:4*W],cell('bio_mg2_rear',0),cell('bio_mg2_armor',0),cell('bio_mg2_turrets',3,0),cell('bio_mg2_turrets',3,2),cell('bio_mg2_rim',0)]); z,cx,top=body(w,.5,21,.5); D['gun']={}
MGS=1.5; pt=lambda u,v:(W/2+(u-57)*MGS,H/2+(v-80)*MGS)
for p in (-2,-1,1,2):
    d=p*9.5
    for k in ('armor','rim'):
        o=np.zeros((H,W*8,4),'u1')
        for c in range(8): o[:,c*W:(c+1)*W]=roll(cell('bio_mg2_'+k,c),z,cx,top,d)
        save(f'bio_mg2_b{name(p)}_{k}',o)
    save(f'bio_mg2_b{name(p)}_rear',roll(cell('bio_mg2_rear',0),z,cx,top,d,-10)); save(f'bio_mg2_b{name(p)}_core',roll(I('bio_mg2_core'),z,cx,top,d,0,shade=0,hung=None,soft=True))
    tur=[]
    for r in (0,2):
        l=cell('bio_mg2_turrets',3,r); ys,xs=np.nonzero(l[...,3]>100); tur.append(int(round(place(xs.mean(),ys.mean(),z,cx,top,d,-6)[0]-xs.mean())))
    MG=json.load(open(os.path.join(A,'..','data','gunship.json'))); at=lambda q:round(place(*pt(*q),z,cx,top,d,0)[0]-pt(*q)[0],1)
    D['gun'][name(p)]=dict(tur=tur,ports=[at(q) for q in MG['ports']],engines=[at((q[0],q[1])) for q in MG['engines']],nose=[at((51,150)),at((63,150))])
X0={'left':0,'right':W-50}; Y0,CH=118,82
for s in ('left','right'):
    o=np.zeros((CH*5,50*7,4),'u1')
    for r,p in enumerate((-2,-1,0,1,2)):
        for c in range(7): o[r*CH:(r+1)*CH,c*50:(c+1)*50]=hang(B[s][:,c*W:(c+1)*W],{'left':18,'right':198}[s],128,z,cx,top,p*9.5,sway=9,lift=-4)[Y0:Y0+CH,X0[s]:X0[s]+50]
    save('bio_mg2_banner_'+s,o)
json.dump(M,open(mf,'w'),separators=(',',':'),sort_keys=True); json.dump(D,open(os.path.join(A,'..','data','hull_bank.json'),'w'),separators=(',',':')); print(json.dumps(D)[:600])
