import numpy as np
from PIL import Image
from scipy import ndimage as nd
R='/mnt/project-files/graft-repo/bioarmour/'
BG=np.array([255.,0.,117.])
def load(n): return np.asarray(Image.open(R+n).convert('RGB')).astype(float)
A=load('player_hunter_gemini_v3.png'); B=load('player_hunter_gemini_v3_focus.png')
wa=np.load('wa.npy'); wb=np.load('wb.npy')
H,W=A.shape[:2]; CX=431.5
PIV={'L':(300.,575.),'R':(2*CX-300.,575.)}
def frame_hi(k):
    if k<=0: return A.copy(), None
    if k>=1: return B.copy(), None
    out=A.copy(); out[wa]=BG
    # nose: slide the two tines together (rows above where they join)
    s=int(round(6*min(1,k*1.5)))
    if s:
        top=out[:236].copy(); n=out[:236].copy()
        L=top[:, :int(CX)+1]; Rr=top[:, int(CX)+1:]
        n[:]=BG
        n[:, s:int(CX)+1]=L[:, :int(CX)+1-s]
        n[:, int(CX)+1:W-s]=np.where((Rr[:, s:]==BG).all(-1,keepdims=True), n[:, int(CX)+1:W-s], Rr[:, s:])
        # left half over right where they meet
        lm=~(L==BG).all(-1)
        nn=n.copy(); nn[:, s:int(CX)+1][lm[:, :int(CX)+1-s]]=L[:, :int(CX)+1-s][lm[:, :int(CX)+1-s]]
        out[:236]=nn
    # wings: rotate the open wing toward the folded angle about the shoulder
    idx=nd.distance_transform_edt(~wa,return_distances=False,return_indices=True)
    Af=A[idx[0],idx[1]]
    rgba=np.dstack([Af, wa*255.]).astype(np.uint8)
    im=Image.fromarray(rgba,'RGBA')
    import math
    for side,sg in (('L',1),('R',-1)):
        half=np.zeros_like(rgba)
        sl=(slice(None), slice(0,int(CX))) if side=='L' else (slice(None), slice(int(CX),W))
        half[sl]=rgba[sl]
        px,py=(320.,560.) if side=='L' else (2*CX-320.,560.)
        sx=1-0.47*k; sy=1+0.12*k; th=math.radians(-sg*12*k)
        c,s_=math.cos(th),math.sin(th)
        # forward: p' = P + R*S*(p-P); inverse for PIL: p = P + S^-1 R^-1 (p'-P)
        a=c/sx; b=s_/sx; d=-s_/sy; e=c/sy
        coef=(a,b,px-a*px-b*py, d,e,py-d*px-e*py)
        r=Image.fromarray(half,'RGBA').transform((W,H),Image.AFFINE,coef,resample=Image.BICUBIC)
        ra=np.asarray(r).astype(float); al=(ra[...,3:]>127).astype(float)
        out=out*(1-al)+ra[...,:3]*al
    hole=(out==BG).all(-1)
    return out, hole
def cut(src, bbox=(30,70,834,1102), Hh=112, hole=None):
    x0,y0,x1,y1=bbox
    d=np.sqrt(((src-BG)**2).sum(-1)); a=np.clip((d-40)/80,0,1)
    near=d<150; lab,n=nd.label(near)
    edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    outside=np.isin(lab,list(edge))
    if hole is not None:
        hl=set(np.unique(lab[hole]))-{0}; outside|=np.isin(lab,list(hl))
    a=np.where(outside,a,1.0)
    rgb=np.clip(np.where(a[...,None]>0.01,(src-BG*(1-a[...,None]))/np.maximum(a[...,None],0.01),0),0,255)
    for cx in (365,504):
        a[966:, cx-28:cx+28]*=(src[966:, cx-28:cx+28].sum(-1)<250)
    r,g,b=[rgb[...,i]/255 for i in range(3)]
    mx=np.maximum(np.maximum(r,g),b); mn=np.minimum(np.minimum(r,g),b); sat=(mx-mn)/np.maximum(mx,1e-3)
    hue=np.zeros_like(mx); dd=np.maximum(mx-mn,1e-6)
    m_=(mx==r); hue[m_]=((g-b)[m_]/dd[m_])%6
    m_=(mx==g)&~(mx==r); hue[m_]=(b-r)[m_]/dd[m_]+2
    m_=(mx==b)&~(mx==r)&~(mx==g); hue[m_]=(r-g)[m_]/dd[m_]+4
    hue*=60; a=np.where((hue>285)&(hue<342)&(sat>0.28)&outside,0,a)
    rgba=np.dstack([rgb*a[...,None],a*255])[y0:y1,x0:x1]
    Ww=round((x1-x0)*Hh/(y1-y0))
    im=Image.fromarray(rgba.astype(np.uint8),'RGBA').resize((Ww,Hh),Image.LANCZOS)
    ar=np.asarray(im).astype(float); al=ar[...,3:]/255
    col=np.where(al>0,ar[...,:3]/np.maximum(al,1e-3),0); m=ar[...,3]>110
    out=np.zeros((Hh+2,Ww+2,4),np.uint8); out[1:-1,1:-1,:3][m]=np.clip(col[m],0,255); out[1:-1,1:-1,3][m]=255
    mm=out[...,3]>0; ring=np.zeros_like(mm)
    for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)): ring|=np.roll(np.roll(mm,dy,0),dx,1)
    out[ring&~mm]=(12,14,18,255)
    return out
if __name__=='__main__':
    ks=[0,1/3,2/3,1]
    his=[frame_hi(k) for k in ks]
    cuts=[cut(h,hole=m) for h,m in his]; his=[h for h,m in his]
    # one shared palette for all frames
    big=np.concatenate([c for c in cuts],1)
    q=Image.fromarray(big,'RGBA').quantize(56,method=Image.FASTOCTREE,dither=Image.NONE).convert('RGBA')
    qa=np.asarray(q).copy(); qa[...,3]=big[...,3]
    w=cuts[0].shape[1]
    for i in range(4):
        Image.fromarray(qa[:, i*w:(i+1)*w],'RGBA').save(f'fo_{i}.png')
        Image.fromarray(his[i].astype(np.uint8)).resize((432,576)).save(f'hi_{i}.png')
    print('frames', cuts[0].shape, len(set(map(tuple,qa.reshape(-1,4)[qa.reshape(-1,4)[:,3]>0]))),'colours')
