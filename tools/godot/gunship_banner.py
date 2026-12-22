"""The Gunship's two shoulder banners hang from the plate (Pat, Dec 22 5:31 PM: "they look disconnected or strange"). In the art each came to a
point in open air some ten pixels under the shoulder. Here the cloth carries on up behind the plate at its own width, folds and all, with a
dark hem bar where it goes under, in all seven sway frames. Idempotent: reads tools/godot/src/bio_mg2_cloth_*_v0.png (kept from the first run).
usage: python3 tools/godot/gunship_banner.py [--out DIR]     then make_looks.py"""
import os,sys,shutil,numpy as np
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); A=os.path.join(R,'godot','art'); SRC=os.path.join(R,'tools','godot','src'); out=sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else A
TOP,CUT=122,164          # the row it vanishes at behind the plate; the first row of the old cloth that is wide enough to keep
for side in ('left','right'):
    k='bio_mg2_cloth_'+side; s=os.path.join(SRC,k+'_v0.png')
    if not os.path.exists(s): shutil.copy(os.path.join(A,k+'.png'),s)
    a=np.asarray(Image.open(s).convert('RGBA')).copy(); W=216
    for f in range(a.shape[1]//W):
        c=a[:,f*W:(f+1)*W]; blue=(c[...,3]>100)&(c[...,2].astype(int)>=c[...,0]-2)      # cloth, not the brass tag that hangs in front of it
        tag=(c[...,3]>100)&~blue; keep=c.copy(); row=np.nonzero(blue[CUT])[0]; x0,x1=row.min(),row.max(); wide=x1-x0+1
        # its two top corners: under the plate, a little closer to the hull than its foot
        inn=1 if side=='left' else -1; new=np.zeros_like(c); new[CUT:]=c[CUT:]
        for y in range(TOP,CUT):
            u=(CUT-y)/(CUT-TOP); w=int(round(wide*(1-.10*u))); l=x0+(3*u if inn>0 else (wide-w)-3*u); l=int(round(l))
            sy=CUT+int((CUT-y)*.45)%14                                                    # the folds carry on: rows of its own cloth, mirrored
            q=np.nonzero(blue[sy])[0]; q0,q1=q.min(),q.max()
            for i in range(w):
                p=c[sy,int(round(q0+(q1-q0)*i/max(1,w-1)))].astype(float)
                if p[3]<100: continue
                sh=1-.30*max(0,u-.45)/.55; new[y,l+i]=[*np.clip(p[:3]*sh,0,255),255]
        new[tag]=c[tag]; a[:,f*W:(f+1)*W]=new
    Image.fromarray(a).save(os.path.join(out,k+'.png'))
