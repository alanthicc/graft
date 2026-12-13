# Dec 13: Pat's Gemini modular bio gunship parts sheet -> hull, turret shut, turret open at one art scale.
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
src=np.array(Image.open('src.png').convert('RGB')).astype(np.float32)/255
bg=np.median(np.concatenate([src[:20,:20].reshape(-1,3),src[:20,-20:].reshape(-1,3),src[-20:,:20].reshape(-1,3),src[-20:,-20:].reshape(-1,3)]),0)
d=np.linalg.norm(src-bg,axis=-1); ALPHA=np.clip((d-0.10)/0.22,0,1)
a3=np.maximum(ALPHA,1e-3)[...,None]; RGB=np.clip((src-(1-a3)*bg)/a3,0,1)
POD=float(__import__('sys').argv[2]) if len(__import__('sys').argv)>2 else 0.62
WA_HULL=int(__import__('sys').argv[1]) if len(__import__('sys').argv)>1 else 112
def box(x0,x1,y0,y1):
    al=ALPHA[y0:y1,x0:x1]; ys,xs=np.where(al>0.5); return x0+xs.min(),x0+xs.max()+1,y0+ys.min(),y0+ys.max()+1
hb=box(0,700,0,1024); s=WA_HULL/(hb[1]-hb[0])
def part(b,name):
    x0,x1,y0,y1=b; rgb=RGB[y0:y1,x0:x1]; alpha=ALPHA[y0:y1,x0:x1]; H,W=alpha.shape
    r,g,bb=rgb[...,0],rgb[...,1],rgb[...,2]
    amb=(((r-bb)>0.35)&(r>0.8)&(g>0.42)&(g<0.85)).astype(np.float32)*alpha
    wa=max(1,round(W*s)); ha=max(1,round(H*s))
    c=np.array(Image.fromarray((rgb*255).astype(np.uint8)).resize((wa,ha),Image.LANCZOS)).astype(np.float32)/255
    a=np.array(Image.fromarray((alpha*255).astype(np.uint8)).resize((wa,ha),Image.BOX)).astype(np.float32)/255
    am=np.array(Image.fromarray((amb*255).astype(np.uint8)).resize((wa,ha),Image.BOX)).astype(np.float32)/255
    c=np.array(Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(radius=1.2,percent=70,threshold=2))).astype(np.float32)/255
    k=np.clip(am*1.6,0,1)[...,None]; c=c*(1-k)+np.array([1.0,0.72,0.25])*k
    if (am>0.3).any(): c[am>np.percentile(am[am>0.3],80)]=[1.0,0.93,0.7]
    # engine glow: pale cool white, never pink
    pk=(c[...,2]>c[...,1]+0.05)&(c[...,0]>0.55)&(np.arange(ha)[:,None]<ha*0.15); c[pk]=np.array([0.88,0.94,1.0])*c[pk].max(-1,keepdims=True)
    # magenta fringe left by the key (pink is enemy bullets only): pull to a dark neutral
    mg=(c[...,2]-c[...,1]>0.12)&(c[...,0]-c[...,1]>0.25)&(c[...,2]>0.3); c[mg]=c[mg].mean(-1,keepdims=True)*0.6
    solid=a>0.5
    e=solid&~(np.roll(solid,1,0)&np.roll(solid,-1,0)&np.roll(solid,1,1)&np.roll(solid,-1,1))
    gr=e&(c[...,1]>np.maximum(c[...,0],c[...,2])+0.03); c[gr]=c[gr].mean(-1,keepdims=True)*0.5
    s2=np.pad(solid,1); c2=np.pad(c,((1,1),(1,1),(0,0)))
    p=np.pad(s2,1); ring=(p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:])&~s2
    o=np.zeros(s2.shape+(4,),np.uint8); o[s2,:3]=np.clip(c2[s2]*255+0.5,0,255); o[s2,3]=255; o[ring]=[12,14,18,255]
    Image.fromarray(o,'RGBA').save(name); print(name,o.shape[1],'x',o.shape[0],'colours',len(np.unique(o[s2].reshape(-1,4)[:,:3],axis=0)))
    return o
hull=part(hb,'hull.png'); S0=s; s=S0*POD; ps=part(box(700,1024,0,500),'pod_shut.png'); po=part(box(700,1024,500,1024),'pod_open.png')
# socket centres: darkest round holes in the hull's shoulders
cs=[]
for xa,xb in ((80,260),(500,680)):
    dk=np.zeros(src.shape[:2],bool); dk[330:500,xa:xb]=(src[330:500,xa:xb].mean(-1)<0.25)
    lab,n=ndimage.label(dk); sz=ndimage.sum(dk,lab,range(1,n+1)); i=np.argmax(sz)+1; cs.append(ndimage.center_of_mass(dk,lab,i))
sock=[((cx-hb[0])*S0+1,(cy-hb[2])*S0+1) for cy,cx in cs]; print('sockets',sock)
# where the orb sits in the pod (pivot): the amber blob
def orb(b):
    x0,x1,y0,y1=b; r,g,bb=src[y0:y1,x0:x1].transpose(2,0,1); m=((r-bb)>0.35)&(r>0.8)&(g>0.4)
    cy,cx=ndimage.center_of_mass(m); return (cx*s+1,cy*s+1)
pv=[orb(box(700,1024,0,500)),orb(box(700,1024,500,1024))]; print('pod pivots',pv)
import json; json.dump({'scale':s,'sockets':sock,'pivots':pv},open('layout.json','w'))
def comp(pod,piv,name):
    H=Image.fromarray(hull); out=Image.new('RGBA',(H.width+40,H.height+20),(0,0,0,0)); out.alpha_composite(H,(20,0))
    P=Image.fromarray(pod)
    for sx,sy in sock: out.alpha_composite(P,(round(20+sx-piv[0]),round(sy-piv[1])))
    out.save(name)
comp(ps,pv[0],'ship_shut.png'); comp(po,pv[1],'ship_open.png')
