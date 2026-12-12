import numpy as np
from PIL import Image
from scipy import ndimage as nd
R='/mnt/project-files/graft-repo/bioarmour/'
def load(n): return np.asarray(Image.open(R+n).convert('RGB')).astype(float)
A=load('player_hunter_gemini_v3.png'); B=load('player_hunter_gemini_v3_focus.png')
bg=np.array([255,0,117])
def fg(a): return np.sqrt(((a-bg)**2).sum(-1))>120
H,W=A.shape[:2]; yy,xx=np.mgrid[:H,:W]
def wings(a, xl=330, xr=535):
    f=fg(a); br=a.mean(-1)
    dark=(br<115)
    cloth=nd.binary_opening(dark, np.ones((9,9)))
    cloth=nd.binary_dilation(cloth, np.ones((5,5)))
    reg=((xx<xl)|(xx>xr))&(yy>540)&(yy<900)
    m=f&reg&~cloth
    m=nd.binary_closing(m,np.ones((7,7)))&f&~cloth
    lab,n=nd.label(m); sz=nd.sum(m,lab,range(1,n+1))
    keep=np.isin(lab,[i+1 for i,s in enumerate(sz) if s>3000])
    return keep
wa=wings(A); wb=wings(B, 320, 545)
def show(a,m,name):
    o=a.copy(); o[m]=o[m]*0.4+np.array([0,255,0])*0.6
    Image.fromarray(o.astype(np.uint8)).resize((432,576)).save(name)
show(A,wa,'seg_a.png'); show(B,wb,'seg_b.png')
np.save('wa.npy',wa); np.save('wb.npy',wb)
# principal axis angle of left wing
for nm,m in (('open',wa),('fold',wb)):
    ys,xs=np.where(m&(xx<432)); c=np.cov(np.vstack([xs,ys])); ev,evec=np.linalg.eigh(c); v=evec[:,1]
    print(nm,'centroid',xs.mean().round(),ys.mean().round(),'angle',np.degrees(np.arctan2(v[1],v[0])).round(1), 'n',len(xs))
