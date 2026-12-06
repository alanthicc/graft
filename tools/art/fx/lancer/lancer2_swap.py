# Lancer rebuild shell (Dec 6, Pat): picture 2's body with picture 1's tail blades flipped up as the wings,
# full size, roots in the holsters, inner edge flush with the sheath, shoulders kept whole.
# Writes art/gen/ship_lancer2_swap.png.
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import os
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','..','art','gen')+os.sep

def load(f):
    a=np.array(Image.open(G+f).convert('RGB')).astype(int)
    r,g,b=a[...,0],a[...,1],a[...,2]
    op=~((r-g>60)&(b-g>60))
    op=nd.binary_opening(op,iterations=1)|(op&nd.binary_erosion(op,iterations=1))
    return a,op
A,Aop=load('ship_lancer2_a_gemini.jpg')
B,Bop=load('ship_lancer2_b_gemini.jpg')
H,W=B.shape[:2]; C=182.04
# --- blade from picture 1, full size
yy,xx=np.mgrid[:A.shape[0],:A.shape[1]]
bl=Aop&(yy>318)&(xx<102)
lab,n=nd.label(bl); sz=nd.sum(bl,lab,range(1,n+1)); bl=lab==(1+np.argmax(sz))
ys,xs=np.where(bl); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
blade=np.dstack([A[y0:y1,x0:x1],bl[y0:y1,x0:x1]*255]).astype(np.uint8)[::-1]  # flip top-bottom
bh,bw=blade.shape[:2]
# --- picture 2 minus its arm (arm polygon only, shoulders kept)
poly=[(10,175),(66,178),(104,238),(113,262),(129,268),(131,293),(96,303),(82,301),(10,215)]
m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon(poly,fill=1); m=np.array(m).astype(bool)
mR=m[:,::-1]; shift=int(round(2*C))-(W-1)
mR=np.roll(mR,shift,axis=1)
arm=Bop&(m|mR)
body=Bop&~arm
lab,n=nd.label(body); sz=nd.sum(body,lab,range(1,n+1)); body=lab==(1+np.argmax(sz))
def compose(rx,by,ext=0):
    pad=60
    cv=np.zeros((H+pad,W,4),np.uint8)
    yy2,xx2=np.mgrid[:H,:W]
    rec=(m|mR)&(np.abs(xx2-C)<=C-100)&(yy2>=236)&(yy2<=300)
    cv[pad:][rec]=(34,38,48,255)
    for side in (0,1):
        b=blade if side==0 else blade[:,::-1]
        x=rx-bw if side==0 else int(round(2*C))-rx
        y=by-bh+pad
        sub=cv[y:y+bh,x:x+bw]; al=b[...,3]>0
        sub[al]=b[al]
    bod=np.dstack([B,body*255]).astype(np.uint8)
    al=bod[...,3]>0
    cv[pad:][al]=bod[al]
    a=cv[...,3]>0
    edge=a&~nd.binary_erosion(a,iterations=2)
    cv[edge,:3]=(14,18,26)
    return cv
if __name__=='__main__':
    cv=compose(120,312)
    im=Image.fromarray(cv); bg=Image.new('RGBA',im.size,(255,0,255,255)); bg.alpha_composite(im)
    bg.convert('RGB').save(G+'ship_lancer2_swap.png')
