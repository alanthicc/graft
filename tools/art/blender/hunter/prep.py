import sys, numpy as np
sys.path.insert(0,'/home/user/p3cut')
import os; os.chdir('/home/user/p3cut')
import anim
from PIL import Image
from scipy import ndimage as nd
BG=anim.BG
tm=np.load('/home/user/pship/tailmask.npy')
H,W=anim.H,anim.W; yy,xx=np.mgrid[:H,:W]
def tails_of(a):
    fg=np.sqrt(((a-BG)**2).sum(-1))>120; br=a.mean(-1)
    cl=nd.binary_opening((br<120)&fg,np.ones((3,3)))
    reg=(yy>728)&((xx<348)|(xx>516))
    lab,n=nd.label(nd.binary_dilation(cl&reg,np.ones((5,5)))); sz=nd.sum(cl&reg,lab,range(1,n+1))
    k=np.isin(lab,[i+1 for i,s in enumerate(sz) if s>2000])&fg&reg
    return nd.binary_closing(k,np.ones((5,5)))&fg&reg
for i,k in enumerate([0,1/3,2/3,1]):
    r=anim.frame_hi(k); a=(r[0] if isinstance(r,tuple) else r).copy()
    t=tails_of(a); a[nd.binary_dilation(t,np.ones((3,3)))&(yy>728)&((xx<350)|(xx>514))]=BG
    for cx in (365,504):   # Gemini's flames out (we draw stepped cyan ones)
        sl=(slice(966,None),slice(cx-30,cx+30)); blk=a[sl]; m=blk.sum(-1)>=250; blk[m]=BG; a[sl]=blk
    fg=np.sqrt(((a-BG)**2).sum(-1))>60
    lab,n=nd.label(nd.binary_opening(fg,np.ones((3,3)))); sz=nd.sum(fg,lab,range(1,n+1))
    keep=nd.binary_dilation(np.isin(lab,[j+1 for j,s in enumerate(sz) if s>1500]),np.ones((3,3)))
    a[~keep]=BG
    Image.fromarray(a.astype(np.uint8)).save(f'/home/user/pship/body_{i}.png')
# tails layer from the open picture, RGBA, full picture frame
A=anim.A; al=tm.astype(np.uint8)*255
idx=nd.distance_transform_edt(~tm,return_distances=False,return_indices=True)
Image.fromarray(np.dstack([A[idx[0],idx[1]],al]).astype(np.uint8),'RGBA').save('/home/user/pship/tails_hi.png')
print('ok')
