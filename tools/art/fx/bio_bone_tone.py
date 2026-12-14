# Bio enemy bone tone: moves the bone (pale, low-saturation, warm hue) pixels of the bio Stage 2 enemy sprites
# toward the background spire's ashy taupe. "Halfway" strength, Pat Dec 13 6:34 PM.
# Run ONCE on fresh exports from bio_export.py (it is not idempotent: a second run shifts the bone again).
# Lightness is kept; only hue (toward 29 deg) and saturation change. Glow sprites are skipped.
import sys, glob, os, re
import numpy as np
from PIL import Image
HT = 29/360
def rgb2hls(a):
    r,g,b = a[...,0],a[...,1],a[...,2]
    mx=np.max(a[...,:3],-1); mn=np.min(a[...,:3],-1); l=(mx+mn)/2; d=mx-mn
    s=np.where(d==0,0,np.where(l<=0.5,d/np.maximum(mx+mn,1e-9),d/np.maximum(2-mx-mn,1e-9)))
    h=np.zeros_like(l); dd=np.maximum(d,1e-9)
    h=np.where(mx==r,((g-b)/dd)%6,np.where(mx==g,(b-r)/dd+2,(r-g)/dd+4))/6
    h=np.where(d==0,0,h); return h,l,s
def hls2rgb(h,l,s):
    q=np.where(l<0.5,l*(1+s),l+s-l*s); p=2*l-q
    def f(t):
        t=t%1
        return np.where(t<1/6,p+(q-p)*6*t,np.where(t<0.5,q,np.where(t<2/3,p+(q-p)*(2/3-t)*6,p)))
    return np.stack([f(h+1/3),f(h),f(h-1/3)],-1)
def recol(path,out,ks,kh):
    im=Image.open(path).convert('RGBA'); a=np.array(im).astype(float)/255
    h,l,s=rgb2hls(a); hd=h*360
    m=(a[...,3]>=0.5)&(l>=0.14)&(s<=0.42)&(hd>=12)&(hd<=75)
    w=np.clip(np.where(s>0.32,(0.42-s)/0.10,1),0,1)*m
    nh=h+(HT-h)*kh*w; ns=s*(1-(1-ks)*w)
    rgb=hls2rgb(nh,l,ns); a[...,:3]=np.where(m[...,None],rgb,a[...,:3])
    Image.fromarray((np.clip(a,0,1)*255).round().astype('uint8'),'RGBA').save(out)
pat=re.compile(r'^bio_(r4|r1|pod|ff|lc|hc|mg|b4|os|r5)')
keys=[os.path.basename(p)[:-4] for p in glob.glob('art/pixel/bio_*.png')]
keys=[k for k in keys if pat.match(k) and 'glow' not in k]
KS, KH = 0.62, 0.6
for k in keys: recol("art/pixel/%s.png" % k, "art/pixel/%s.png" % k, KS, KH)
print(len(keys), "sprites toned")
